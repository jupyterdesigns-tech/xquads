# 🟢 Sistema WPP — Mensagens em Massa & Automáticas

Sistema completo de automação de mensagens no WhatsApp via **Baileys** + **Node.js**.

---

## 📦 Instalação

```bash
# 1. Clone ou copie o projeto
cd sistema-wpp

# 2. Instale as dependências
npm install

# 3. Configure o .env (opcional, tem padrões sensatos)
# Edite o arquivo .env se quiser mudar delays ou porta

# 4. Inicie o servidor
npm start
```

---

## 🔌 Conectando o WhatsApp

1. Inicie o servidor → `npm start`
2. Abra no navegador: `http://localhost:3000/api/qr`
3. No WhatsApp do celular: **⋮ → Aparelhos conectados → Conectar aparelho**
4. Escaneie o QR Code
5. Pronto! ✅

---

## 📡 Endpoints da API

### Status
```
GET  /api/status     → status da conexão
GET  /api/qr         → QR Code (abrir no navegador)
POST /api/logout     → desconectar
```

### Mensagem direta
```
POST /api/send
{
  "phone": "11999999999",
  "message": "Olá! Tudo bem?",
  "imageUrl": "https://..." // opcional
}
```

### Campanhas (disparo em massa)
```
POST /api/campaigns
{
  "name": "Promoção Julho",
  "message": "Oi {{nome}}! Temos ofertas especiais pra você 🔥",
  "contacts": [
    { "phone": "11999990001", "name": "João" },
    { "phone": "11999990002", "name": "Maria" }
  ],
  "imageUrl": "https://..." // opcional
}

GET  /api/campaigns              → listar todas
GET  /api/campaigns/:id          → detalhes + log
POST /api/campaigns/:id/pause    → pausar
POST /api/campaigns/:id/resume   → retomar
POST /api/campaigns/:id/cancel   → cancelar
```

> 💡 Use `{{nome}}` na mensagem para personalizar com o nome do contato.

### Agendamentos
```
# Mensagem única em data/hora específica
POST /api/schedule/once
{
  "phone": "11999999999",
  "message": "Feliz Aniversário! 🎉",
  "sendAt": "2025-06-15T09:00:00"
}

# Mensagem recorrente (cron)
POST /api/schedule/recurring
{
  "name": "Lembrete diário",
  "phone": "11999999999",
  "message": "Bom dia! Aqui está seu relatório 📊",
  "cronExpression": "0 8 * * 1-5"
}

GET    /api/schedule     → listar agendamentos
DELETE /api/schedule/:id → cancelar agendamento
```

#### Exemplos de cron:
| Expressão       | Significado                |
|-----------------|----------------------------|
| `0 9 * * 1-5`   | Seg a Sex às 9h            |
| `0 8 * * 1`     | Toda segunda às 8h         |
| `0 12 * * *`    | Todo dia ao meio-dia       |
| `*/30 * * * *`  | A cada 30 minutos          |
| `0 9 1 * *`     | Todo dia 1 do mês às 9h    |

### Respostas automáticas (chatbot)
```
GET    /api/rules          → listar regras
POST   /api/rules          → criar regra
PUT    /api/rules/:id      → atualizar regra
POST   /api/rules/:id/toggle → ativar/desativar
DELETE /api/rules/:id      → remover regra

# Exemplo de regra:
{
  "name": "Horário",
  "keywords": ["horário", "funciona", "expediente"],
  "response": "🕐 Atendemos de Seg a Sex, das 8h às 18h",
  "active": true
}
```

---

## ⚙️ Configuração (.env)

```env
PORT=3000
MIN_DELAY_MS=3000        # delay mínimo entre mensagens em massa
MAX_DELAY_MS=8000        # delay máximo entre mensagens em massa
MAX_MESSAGES_PER_HOUR=100  # limite anti-ban por hora
SESSION_PATH=./session   # onde salvar a sessão
```

---

## 🛡️ Anti-ban

O sistema aplica automaticamente:
- ✅ Delay aleatório entre envios (3–8 segundos por padrão)
- ✅ Limite de mensagens por hora (100/h por padrão)
- ✅ Pausa automática ao atingir o limite
- ✅ Sessão persistente (não precisa escanear QR toda vez)

> ⚠️ **Importante**: Mesmo com essas proteções, disparos em massa em grande volume
> podem levar ao ban do número. Use com moderação e respeite os
> [Termos de Serviço do WhatsApp](https://www.whatsapp.com/legal/terms-of-service).

---

## 🗂️ Estrutura do projeto

```
sistema-wpp/
├── src/
│   ├── server.js        # API REST + inicialização
│   ├── whatsapp.js      # Conexão Baileys
│   ├── campaigns.js     # Disparos em massa
│   ├── scheduler.js     # Agendamentos
│   └── autoResponder.js # Chatbot por palavras-chave
├── data/
│   ├── contacts.json    # Contatos de exemplo
│   └── rules.json       # Regras do chatbot (gerado automaticamente)
├── session/             # Sessão do WhatsApp (gerado automaticamente)
├── .env                 # Configurações
├── package.json
└── README.md
```
