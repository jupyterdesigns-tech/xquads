// src/server.js
// Servidor principal — API REST do Sistema WPP

import 'dotenv/config'
import express from 'express'
import { whatsapp } from './whatsapp.js'
import { campaigns } from './campaigns.js'
import { scheduler } from './scheduler.js'
import { autoResponder } from './autoResponder.js'

const app = express()
app.use(express.json())

// ── Middleware de log de requisições ───────────────────────
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString('pt-BR')}] ${req.method} ${req.path}`)
  next()
})

// ─────────────────────────────────────────────────────────────
//  STATUS & QR CODE
// ─────────────────────────────────────────────────────────────

// GET /api/status → status da conexão
app.get('/api/status', (req, res) => {
  res.json(whatsapp.getStatus())
})

// GET /api/qr → QR Code em base64 para escanear
app.get('/api/qr', (req, res) => {
  if (whatsapp.status !== 'qr_ready') {
    return res.status(400).json({
      error: `QR Code não disponível. Status atual: ${whatsapp.status}`,
      hint: whatsapp.status === 'connected' ? 'Já conectado!' : 'Aguarde o QR ser gerado.'
    })
  }
  // Retorna página HTML com QR Code para facilitar o scan
  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>QR Code WhatsApp</title>
        <meta http-equiv="refresh" content="10">
        <style>
          body { font-family: sans-serif; display: flex; flex-direction: column;
                 align-items: center; justify-content: center; height: 100vh;
                 background: #111; color: #fff; margin: 0; }
          img { width: 300px; border: 8px solid #fff; border-radius: 16px; }
          p { margin-top: 16px; opacity: 0.6; font-size: 14px; }
        </style>
      </head>
      <body>
        <h2>📱 Escaneie com o WhatsApp</h2>
        <img src="${whatsapp.qrCode}" alt="QR Code" />
        <p>Página atualiza automaticamente a cada 10s</p>
      </body>
    </html>
  `)
})

// POST /api/logout → desconecta
app.post('/api/logout', async (req, res) => {
  await whatsapp.logout()
  res.json({ message: 'Desconectado com sucesso' })
})

// ─────────────────────────────────────────────────────────────
//  MENSAGEM DIRETA
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/send
 * Body: { phone, message, imageUrl? }
 * Envia mensagem direta para um número
 */
app.post('/api/send', async (req, res) => {
  const { phone, message, imageUrl } = req.body

  if (!phone || !message) {
    return res.status(400).json({ error: 'Campos obrigatórios: phone, message' })
  }

  try {
    let result
    if (imageUrl) {
      result = await whatsapp.sendImage(phone, imageUrl, message)
    } else {
      result = await whatsapp.sendText(phone, message)
    }
    res.json({ success: true, ...result })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────────
//  CAMPANHAS (DISPAROS EM MASSA)
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/campaigns
 * Body: { name, message, contacts, imageUrl? }
 * contacts: [{ phone, name }] ou ["5511999999999"]
 *
 * Use {{nome}} na mensagem para personalizar com o nome do contato.
 *
 * Exemplo:
 * {
 *   "name": "Promoção Black Friday",
 *   "message": "Olá {{nome}}! Temos ofertas especiais pra você 🔥",
 *   "contacts": [
 *     { "phone": "11999999999", "name": "João" },
 *     { "phone": "11988888888", "name": "Maria" }
 *   ]
 * }
 */
app.post('/api/campaigns', async (req, res) => {
  const { name, message, contacts, imageUrl } = req.body

  if (!name || !message || !contacts?.length) {
    return res.status(400).json({
      error: 'Campos obrigatórios: name, message, contacts (array)'
    })
  }

  try {
    const campaign = await campaigns.create({ name, contacts, message, imageUrl })
    res.status(201).json({
      message: 'Campanha iniciada com sucesso!',
      campaign: {
        id: campaign.id,
        name: campaign.name,
        total: campaign.total,
        status: campaign.status
      }
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/campaigns → lista todas as campanhas
app.get('/api/campaigns', (req, res) => {
  res.json(campaigns.list())
})

// GET /api/campaigns/:id → detalhes + log de uma campanha
app.get('/api/campaigns/:id', (req, res) => {
  try {
    res.json(campaigns.get(req.params.id))
  } catch (err) {
    res.status(404).json({ error: err.message })
  }
})

// POST /api/campaigns/:id/pause → pausa campanha
app.post('/api/campaigns/:id/pause', (req, res) => {
  try {
    res.json(campaigns.pause(req.params.id))
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

// POST /api/campaigns/:id/resume → retoma campanha
app.post('/api/campaigns/:id/resume', (req, res) => {
  try {
    res.json(campaigns.resume(req.params.id))
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

// POST /api/campaigns/:id/cancel → cancela campanha
app.post('/api/campaigns/:id/cancel', (req, res) => {
  try {
    res.json(campaigns.cancel(req.params.id))
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────────
//  AGENDAMENTOS
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/schedule/once
 * Body: { phone, message, sendAt, imageUrl? }
 * sendAt: ISO 8601, ex: "2025-01-15T09:00:00"
 */
app.post('/api/schedule/once', (req, res) => {
  const { phone, message, sendAt, imageUrl } = req.body
  if (!phone || !message || !sendAt) {
    return res.status(400).json({ error: 'Campos obrigatórios: phone, message, sendAt' })
  }
  try {
    const job = scheduler.scheduleOnce({ phone, message, imageUrl, sendAt })
    res.status(201).json({ message: 'Agendado com sucesso!', job })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

/**
 * POST /api/schedule/recurring
 * Body: { name, phone, message, cronExpression, imageUrl? }
 * cronExpression: ex "0 9 * * 1-5" (seg-sex às 9h)
 */
app.post('/api/schedule/recurring', (req, res) => {
  const { name, phone, message, cronExpression, imageUrl } = req.body
  if (!name || !phone || !message || !cronExpression) {
    return res.status(400).json({
      error: 'Campos obrigatórios: name, phone, message, cronExpression'
    })
  }
  try {
    const job = scheduler.scheduleRecurring({ name, phone, message, imageUrl, cronExpression })
    res.status(201).json({ message: 'Recorrente criado com sucesso!', job })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

// GET /api/schedule → lista todos os agendamentos
app.get('/api/schedule', (req, res) => {
  res.json(scheduler.list())
})

// DELETE /api/schedule/:id → cancela agendamento
app.delete('/api/schedule/:id', (req, res) => {
  try {
    res.json(scheduler.cancel(req.params.id))
  } catch (err) {
    res.status(404).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────────
//  RESPOSTAS AUTOMÁTICAS (CHATBOT)
// ─────────────────────────────────────────────────────────────

// GET /api/rules → lista todas as regras
app.get('/api/rules', (req, res) => {
  res.json(autoResponder.getRules())
})

/**
 * POST /api/rules
 * Body: { name, keywords, response, active?, transferToHuman? }
 *
 * Exemplo:
 * {
 *   "name": "Localização",
 *   "keywords": ["endereço", "onde fica", "localização"],
 *   "response": "📍 Estamos na Rua Exemplo, 123 - São Paulo/SP"
 * }
 */
app.post('/api/rules', (req, res) => {
  try {
    const rule = autoResponder.addRule(req.body)
    res.status(201).json({ message: 'Regra criada!', rule })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

// PUT /api/rules/:id → atualiza regra
app.put('/api/rules/:id', (req, res) => {
  try {
    const rule = autoResponder.updateRule(req.params.id, req.body)
    res.json(rule)
  } catch (err) {
    res.status(404).json({ error: err.message })
  }
})

// POST /api/rules/:id/toggle → ativa/desativa regra
app.post('/api/rules/:id/toggle', (req, res) => {
  try {
    const rule = autoResponder.toggleRule(req.params.id)
    res.json({ message: `Regra ${rule.active ? 'ativada' : 'desativada'}`, rule })
  } catch (err) {
    res.status(404).json({ error: err.message })
  }
})

// DELETE /api/rules/:id → remove regra
app.delete('/api/rules/:id', (req, res) => {
  try {
    const rule = autoResponder.deleteRule(req.params.id)
    res.json({ message: 'Regra removida', rule })
  } catch (err) {
    res.status(404).json({ error: err.message })
  }
})

// ─────────────────────────────────────────────────────────────
//  PÁGINA INICIAL (documentação rápida)
// ─────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    name: '🟢 Sistema WPP — API de Mensagens',
    version: '1.0.0',
    status: whatsapp.getStatus().status,
    endpoints: {
      'GET  /api/status':              'Status da conexão WhatsApp',
      'GET  /api/qr':                  'QR Code para conectar (abrir no navegador)',
      'POST /api/logout':              'Desconectar',
      'POST /api/send':                'Enviar mensagem direta',
      'POST /api/campaigns':           'Criar campanha de disparo em massa',
      'GET  /api/campaigns':           'Listar campanhas',
      'GET  /api/campaigns/:id':       'Detalhes da campanha',
      'POST /api/campaigns/:id/pause': 'Pausar campanha',
      'POST /api/campaigns/:id/resume':'Retomar campanha',
      'POST /api/campaigns/:id/cancel':'Cancelar campanha',
      'POST /api/schedule/once':       'Agendar mensagem única',
      'POST /api/schedule/recurring':  'Agendar mensagem recorrente (cron)',
      'GET  /api/schedule':            'Listar agendamentos',
      'DEL  /api/schedule/:id':        'Cancelar agendamento',
      'GET  /api/rules':               'Listar regras de resposta automática',
      'POST /api/rules':               'Criar regra',
      'PUT  /api/rules/:id':           'Atualizar regra',
      'POST /api/rules/:id/toggle':    'Ativar/desativar regra',
      'DEL  /api/rules/:id':           'Remover regra'
    }
  })
})

// ─────────────────────────────────────────────────────────────
//  INICIALIZAÇÃO
// ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000

app.listen(PORT, async () => {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('  🟢 Sistema WPP iniciado!')
  console.log(`  📡 API rodando em: http://localhost:${PORT}`)
  console.log(`  📖 Documentação:   http://localhost:${PORT}/`)
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')

  // Conecta ao WhatsApp automaticamente
  await whatsapp.connect()
})
