// src/whatsapp.js
// Módulo de conexão com WhatsApp via Baileys

import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  makeInMemoryStore,
  proto,
  getContentType
} from '@whiskeysockets/baileys'
import { Boom } from '@hapi/boom'
import pino from 'pino'
import qrcode from 'qrcode'
import EventEmitter from 'events'
import { autoResponder } from './autoResponder.js'

const logger = pino({ level: 'silent' }) // silencia logs internos do Baileys

class WhatsAppClient extends EventEmitter {
  constructor() {
    super()
    this.sock = null
    this.qrCode = null
    this.status = 'disconnected' // disconnected | connecting | qr_ready | connected
    this.store = makeInMemoryStore({ logger })
    this.messageCount = { hour: 0, resetAt: Date.now() + 3600000 }
  }

  async connect() {
    const { state, saveCreds } = await useMultiFileAuthState(
      process.env.SESSION_PATH || './session'
    )
    const { version } = await fetchLatestBaileysVersion()

    this.status = 'connecting'
    this.emit('status', this.status)

    this.sock = makeWASocket({
      version,
      logger,
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, logger)
      },
      printQRInTerminal: false, // gerenciamos o QR manualmente
      generateHighQualityLinkPreview: true,
      browser: ['SistemaWPP', 'Chrome', '120.0.0']
    })

    // Armazena mensagens na memória
    this.store.bind(this.sock.ev)

    // ── Eventos de conexão ──────────────────────────────
    this.sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update

      if (qr) {
        // Gera QR Code em base64 para exibir via API
        this.qrCode = await qrcode.toDataURL(qr)
        this.status = 'qr_ready'
        this.emit('qr', this.qrCode)
        this.emit('status', this.status)
        console.log('📱 QR Code gerado. Acesse GET /api/qr para escanear.')
      }

      if (connection === 'close') {
        const reason = new Boom(lastDisconnect?.error)?.output?.statusCode
        const shouldReconnect = reason !== DisconnectReason.loggedOut

        this.status = 'disconnected'
        this.qrCode = null
        this.emit('status', this.status)
        console.log(`❌ Conexão encerrada. Motivo: ${reason}`)

        if (shouldReconnect) {
          console.log('🔄 Reconectando em 5 segundos...')
          setTimeout(() => this.connect(), 5000)
        } else {
          console.log('🚪 Sessão encerrada (logout). Reconecte com novo QR.')
        }
      }

      if (connection === 'open') {
        this.status = 'connected'
        this.qrCode = null
        this.emit('connected', this.sock.user)
        this.emit('status', this.status)
        console.log(`✅ WhatsApp conectado como: ${this.sock.user?.id}`)
      }
    })

    // ── Salva credenciais quando atualizam ──────────────
    this.sock.ev.on('creds.update', saveCreds)

    // ── Processa mensagens recebidas ────────────────────
    this.sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return

      for (const msg of messages) {
        if (msg.key.fromMe) continue // ignora mensagens próprias
        if (!msg.message) continue

        const from = msg.key.remoteJid
        const contentType = getContentType(msg.message)
        const text =
          msg.message?.conversation ||
          msg.message?.[contentType]?.text ||
          msg.message?.[contentType]?.caption ||
          ''

        console.log(`📩 Mensagem de ${from}: "${text}"`)
        this.emit('message', { from, text, msg })

        // Dispara resposta automática se configurado
        await autoResponder.handle(this, { from, text, msg })
      }
    })
  }

  // ── Verifica limite anti-ban ────────────────────────────
  _checkRateLimit() {
    const now = Date.now()
    if (now > this.messageCount.resetAt) {
      this.messageCount = { hour: 0, resetAt: now + 3600000 }
    }
    const limit = parseInt(process.env.MAX_MESSAGES_PER_HOUR || '100')
    if (this.messageCount.hour >= limit) {
      throw new Error(`Limite de ${limit} mensagens/hora atingido. Aguarde antes de continuar.`)
    }
    this.messageCount.hour++
  }

  // ── Delay aleatório anti-ban ────────────────────────────
  _randomDelay() {
    const min = parseInt(process.env.MIN_DELAY_MS || '3000')
    const max = parseInt(process.env.MAX_DELAY_MS || '8000')
    return new Promise((r) => setTimeout(r, Math.random() * (max - min) + min))
  }

  // ── Formata número para JID do WhatsApp ─────────────────
  _formatJID(phone) {
    // Remove tudo que não é dígito
    const digits = phone.replace(/\D/g, '')
    // Adiciona código do Brasil se não tiver DDI
    const withDDI = digits.startsWith('55') ? digits : `55${digits}`
    return `${withDDI}@s.whatsapp.net`
  }

  // ── Envia mensagem de texto simples ─────────────────────
  async sendText(phone, text) {
    if (this.status !== 'connected') throw new Error('WhatsApp não conectado')
    this._checkRateLimit()
    const jid = this._formatJID(phone)
    await this.sock.sendMessage(jid, { text })
    return { success: true, to: jid }
  }

  // ── Envia mensagem com imagem ────────────────────────────
  async sendImage(phone, imageUrl, caption = '') {
    if (this.status !== 'connected') throw new Error('WhatsApp não conectado')
    this._checkRateLimit()
    const jid = this._formatJID(phone)
    await this.sock.sendMessage(jid, {
      image: { url: imageUrl },
      caption
    })
    return { success: true, to: jid }
  }

  // ── Envia mensagem de botões ─────────────────────────────
  async sendButtons(phone, text, buttons) {
    if (this.status !== 'connected') throw new Error('WhatsApp não conectado')
    this._checkRateLimit()
    const jid = this._formatJID(phone)
    const buttonList = buttons.map((b, i) => ({
      buttonId: `btn_${i}`,
      buttonText: { displayText: b },
      type: 1
    }))
    await this.sock.sendMessage(jid, {
      text,
      buttons: buttonList,
      headerType: 1
    })
    return { success: true, to: jid }
  }

  // ── Marca mensagem como lida ─────────────────────────────
  async markAsRead(jid, msgKey) {
    if (this.status !== 'connected') return
    await this.sock.readMessages([msgKey])
  }

  // ── Logout / desconecta ──────────────────────────────────
  async logout() {
    if (this.sock) await this.sock.logout()
    this.status = 'disconnected'
    this.emit('status', this.status)
  }

  getStatus() {
    return {
      status: this.status,
      user: this.sock?.user || null,
      messagesThisHour: this.messageCount.hour
    }
  }
}

// Singleton — uma única conexão compartilhada
export const whatsapp = new WhatsAppClient()
