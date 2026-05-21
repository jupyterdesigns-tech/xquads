// src/autoResponder.js
// Módulo de respostas automáticas (chatbot por palavras-chave)

import { readFileSync, writeFileSync, existsSync } from 'fs'

const RULES_PATH = './data/rules.json'

// Regras padrão de exemplo
const DEFAULT_RULES = [
  {
    id: '1',
    name: 'Saudação',
    keywords: ['oi', 'olá', 'ola', 'bom dia', 'boa tarde', 'boa noite', 'hello', 'opa'],
    response: 'Olá, {{nome}}! 👋 Seja bem-vindo(a)! Como posso te ajudar hoje?',
    active: true
  },
  {
    id: '2',
    name: 'Horário de funcionamento',
    keywords: ['horário', 'horario', 'funciona', 'expediente', 'atendimento'],
    response: '🕐 *Horário de Atendimento*\n\nSegunda a Sexta: 08h às 18h\nSábado: 08h às 12h\nDomingo: Fechado',
    active: true
  },
  {
    id: '3',
    name: 'Preço / Valor',
    keywords: ['preço', 'preco', 'valor', 'quanto', 'custa', 'tabela'],
    response: '💰 Para informações sobre valores, acesse nosso site ou aguarde um atendente. Em breve retornaremos!',
    active: true
  },
  {
    id: '4',
    name: 'Falar com humano',
    keywords: ['atendente', 'humano', 'pessoa', 'falar com alguém', 'suporte'],
    response: '👤 Estou transferindo você para um atendente humano. Por favor, aguarde um momento...',
    active: true,
    transferToHuman: true
  }
]

class AutoResponder {
  constructor() {
    this.rules = this._loadRules()
    // Mapa de sessões por número { jid -> { step, data } }
    this.sessions = new Map()
    // Cooldown: impede múltiplas respostas rápidas { jid -> timestamp }
    this.cooldowns = new Map()
    this.COOLDOWN_MS = 2000
  }

  _loadRules() {
    try {
      if (existsSync(RULES_PATH)) {
        return JSON.parse(readFileSync(RULES_PATH, 'utf-8'))
      }
    } catch (_) {}
    this._saveRules(DEFAULT_RULES)
    return DEFAULT_RULES
  }

  _saveRules(rules) {
    try {
      writeFileSync(RULES_PATH, JSON.stringify(rules, null, 2))
    } catch (_) {}
  }

  // ── Processa mensagem recebida ─────────────────────────
  async handle(client, { from, text }) {
    if (!text) return

    // Ignora grupos (JID de grupos terminam com @g.us)
    if (from.endsWith('@g.us')) return

    // Verifica cooldown (evita loop de respostas)
    const lastResponse = this.cooldowns.get(from) || 0
    if (Date.now() - lastResponse < this.COOLDOWN_MS) return
    this.cooldowns.set(from, Date.now())

    const normalized = text.toLowerCase().trim()

    // Procura regra que corresponda às palavras-chave
    const matchedRule = this.rules.find((rule) => {
      if (!rule.active) return false
      return rule.keywords.some((kw) => normalized.includes(kw.toLowerCase()))
    })

    if (!matchedRule) return // nenhuma regra encontrada, não responde

    // Personaliza a resposta com o nome (extraído do JID, se disponível)
    const phone = from.replace('@s.whatsapp.net', '')
    const response = matchedRule.response.replace(/\{\{nome\}\}/gi, phone)

    try {
      await client.sendText(phone, response)
      console.log(`🤖 AutoResponder: "${matchedRule.name}" disparado para ${from}`)

      if (matchedRule.transferToHuman) {
        // Emite evento para sistemas externos saberem que precisa de humano
        client.emit('human_transfer_requested', { from, rule: matchedRule })
      }
    } catch (err) {
      console.error(`❌ AutoResponder erro ao responder ${from}: ${err.message}`)
    }
  }

  // ── CRUD de regras ─────────────────────────────────────

  getRules() {
    return this.rules
  }

  addRule({ name, keywords, response, active = true, transferToHuman = false }) {
    if (!name || !keywords?.length || !response) {
      throw new Error('Campos obrigatórios: name, keywords (array), response')
    }
    const rule = {
      id: Date.now().toString(),
      name,
      keywords,
      response,
      active,
      transferToHuman
    }
    this.rules.push(rule)
    this._saveRules(this.rules)
    return rule
  }

  updateRule(id, updates) {
    const idx = this.rules.findIndex((r) => r.id === id)
    if (idx === -1) throw new Error('Regra não encontrada')
    this.rules[idx] = { ...this.rules[idx], ...updates }
    this._saveRules(this.rules)
    return this.rules[idx]
  }

  deleteRule(id) {
    const idx = this.rules.findIndex((r) => r.id === id)
    if (idx === -1) throw new Error('Regra não encontrada')
    const deleted = this.rules.splice(idx, 1)[0]
    this._saveRules(this.rules)
    return deleted
  }

  toggleRule(id) {
    const rule = this.rules.find((r) => r.id === id)
    if (!rule) throw new Error('Regra não encontrada')
    rule.active = !rule.active
    this._saveRules(this.rules)
    return rule
  }
}

export const autoResponder = new AutoResponder()
