// src/campaigns.js
// Módulo de disparos em massa com controle anti-ban

import { whatsapp } from './whatsapp.js'
import { v4 as uuidv4 } from 'uuid'

class CampaignManager {
  constructor() {
    // Mapa de campanhas em memória { id -> Campaign }
    this.campaigns = new Map()
  }

  // ── Cria e inicia uma campanha de disparo ──────────────
  async create({ name, contacts, message, imageUrl }) {
    const id = uuidv4()
    const campaign = {
      id,
      name,
      message,
      imageUrl: imageUrl || null,
      contacts,       // [{ phone, name }]
      total: contacts.length,
      sent: 0,
      failed: 0,
      status: 'running', // running | paused | completed | cancelled
      log: [],
      createdAt: new Date().toISOString(),
      finishedAt: null
    }

    this.campaigns.set(id, campaign)
    console.log(`🚀 Campanha "${name}" iniciada | ${contacts.length} contatos`)

    // Executa em background (não bloqueia a resposta da API)
    this._run(campaign).catch((err) => {
      campaign.status = 'error'
      campaign.log.push({ error: err.message, at: new Date().toISOString() })
    })

    return campaign
  }

  // ── Loop de envio com delay anti-ban ──────────────────
  async _run(campaign) {
    for (const contact of campaign.contacts) {
      // Verifica se foi pausada ou cancelada
      if (campaign.status === 'paused') {
        await this._waitWhilePaused(campaign)
      }
      if (campaign.status === 'cancelled') break

      const phone = contact.phone || contact
      const name  = contact.name  || ''

      try {
        // Personaliza a mensagem com o nome do contato
        const personalizedMsg = campaign.message.replace(/\{\{nome\}\}/gi, name)

        if (campaign.imageUrl) {
          await whatsapp.sendImage(phone, campaign.imageUrl, personalizedMsg)
        } else {
          await whatsapp.sendText(phone, personalizedMsg)
        }

        campaign.sent++
        campaign.log.push({
          phone, name, status: 'sent', at: new Date().toISOString()
        })
        console.log(`  ✅ [${campaign.sent}/${campaign.total}] ${phone}`)
      } catch (err) {
        campaign.failed++
        campaign.log.push({
          phone, name, status: 'failed',
          error: err.message, at: new Date().toISOString()
        })
        console.log(`  ❌ [ERRO] ${phone}: ${err.message}`)

        // Se for limite de hora, pausa automaticamente
        if (err.message.includes('Limite')) {
          campaign.status = 'paused'
          console.log('⏸️  Campanha pausada por limite de mensagens/hora.')
          await this._waitWhilePaused(campaign)
        }
      }

      // Delay aleatório entre envios (anti-ban)
      await whatsapp._randomDelay()
    }

    if (campaign.status !== 'cancelled') {
      campaign.status = 'completed'
      campaign.finishedAt = new Date().toISOString()
      console.log(`🏁 Campanha "${campaign.name}" finalizada | ✅ ${campaign.sent} enviadas | ❌ ${campaign.failed} falhas`)
    }
  }

  // ── Aguarda enquanto pausada ───────────────────────────
  _waitWhilePaused(campaign) {
    return new Promise((resolve) => {
      const check = setInterval(() => {
        if (campaign.status !== 'paused') {
          clearInterval(check)
          resolve()
        }
      }, 2000)
    })
  }

  // ── Pausa uma campanha em andamento ───────────────────
  pause(id) {
    const c = this.campaigns.get(id)
    if (!c) throw new Error('Campanha não encontrada')
    if (c.status !== 'running') throw new Error(`Campanha não está em execução (status: ${c.status})`)
    c.status = 'paused'
    return c
  }

  // ── Retoma uma campanha pausada ────────────────────────
  resume(id) {
    const c = this.campaigns.get(id)
    if (!c) throw new Error('Campanha não encontrada')
    if (c.status !== 'paused') throw new Error(`Campanha não está pausada (status: ${c.status})`)
    c.status = 'running'
    return c
  }

  // ── Cancela uma campanha ───────────────────────────────
  cancel(id) {
    const c = this.campaigns.get(id)
    if (!c) throw new Error('Campanha não encontrada')
    c.status = 'cancelled'
    c.finishedAt = new Date().toISOString()
    return c
  }

  // ── Lista todas as campanhas ───────────────────────────
  list() {
    return Array.from(this.campaigns.values()).map((c) => ({
      id: c.id,
      name: c.name,
      status: c.status,
      total: c.total,
      sent: c.sent,
      failed: c.failed,
      createdAt: c.createdAt,
      finishedAt: c.finishedAt
    }))
  }

  // ── Retorna uma campanha com log completo ──────────────
  get(id) {
    const c = this.campaigns.get(id)
    if (!c) throw new Error('Campanha não encontrada')
    return c
  }
}

export const campaigns = new CampaignManager()
