// src/scheduler.js
// Agendamento de mensagens com node-cron

import cron from 'node-cron'
import { whatsapp } from './whatsapp.js'
import { v4 as uuidv4 } from 'uuid'

class Scheduler {
  constructor() {
    // { id -> { task, config } }
    this.jobs = new Map()
  }

  // ── Agenda uma mensagem pontual (data/hora específica) ─
  scheduleOnce({ phone, message, imageUrl, sendAt }) {
    const targetDate = new Date(sendAt)
    if (targetDate <= new Date()) {
      throw new Error('A data/hora de envio deve ser no futuro')
    }

    const id = uuidv4()
    const delay = targetDate.getTime() - Date.now()

    const timer = setTimeout(async () => {
      try {
        if (imageUrl) {
          await whatsapp.sendImage(phone, imageUrl, message)
        } else {
          await whatsapp.sendText(phone, message)
        }
        console.log(`⏰ Agendado enviado para ${phone}`)
        this.jobs.get(id).config.status = 'sent'
        this.jobs.get(id).config.sentAt = new Date().toISOString()
      } catch (err) {
        console.error(`❌ Erro no agendamento ${id}: ${err.message}`)
        this.jobs.get(id).config.status = 'error'
        this.jobs.get(id).config.error = err.message
      }
    }, delay)

    const config = {
      id,
      type: 'once',
      phone,
      message,
      imageUrl: imageUrl || null,
      sendAt: targetDate.toISOString(),
      status: 'scheduled',
      createdAt: new Date().toISOString()
    }

    this.jobs.set(id, { task: timer, config })
    console.log(`📅 Mensagem agendada para ${phone} em ${targetDate.toLocaleString('pt-BR')}`)
    return config
  }

  // ── Agenda mensagem recorrente com expressão cron ──────
  // Exemplos de cronExpression:
  //   '0 9 * * 1'   → toda segunda às 9h
  //   '0 8 * * 1-5' → seg a sex às 8h
  //   '*/30 * * * *' → a cada 30 minutos
  scheduleRecurring({ name, phone, message, imageUrl, cronExpression }) {
    if (!cron.validate(cronExpression)) {
      throw new Error(`Expressão cron inválida: "${cronExpression}"`)
    }

    const id = uuidv4()
    let sendCount = 0

    const task = cron.schedule(cronExpression, async () => {
      sendCount++
      console.log(`🔁 Recorrente "${name}" disparando (envio #${sendCount})`)
      try {
        if (imageUrl) {
          await whatsapp.sendImage(phone, imageUrl, message)
        } else {
          await whatsapp.sendText(phone, message)
        }
      } catch (err) {
        console.error(`❌ Erro no recorrente ${id}: ${err.message}`)
      }
    })

    const config = {
      id,
      type: 'recurring',
      name,
      phone,
      message,
      imageUrl: imageUrl || null,
      cronExpression,
      status: 'active',
      sendCount: 0,
      createdAt: new Date().toISOString()
    }

    this.jobs.set(id, { task, config })
    console.log(`🔁 Recorrente "${name}" criado: ${cronExpression}`)
    return config
  }

  // ── Cancela um agendamento ─────────────────────────────
  cancel(id) {
    const job = this.jobs.get(id)
    if (!job) throw new Error('Agendamento não encontrado')

    if (job.config.type === 'once') {
      clearTimeout(job.task)
    } else {
      job.task.stop()
    }

    job.config.status = 'cancelled'
    return job.config
  }

  // ── Lista todos os agendamentos ────────────────────────
  list() {
    return Array.from(this.jobs.values()).map((j) => j.config)
  }

  // ── Retorna um agendamento específico ──────────────────
  get(id) {
    const job = this.jobs.get(id)
    if (!job) throw new Error('Agendamento não encontrado')
    return job.config
  }
}

export const scheduler = new Scheduler()
