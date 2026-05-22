# Aurys Studio — Motor Operacional de IA

## Identidade

**Aurys Studio** é uma agência Tech + Marketing que combina desenvolvimento de produtos digitais com estratégia de go-to-market. Atendemos empresas estabelecidas que precisam escalar digitalmente — com rigor técnico, posicionamento cirúrgico e execução orientada a resultado.

Este repositório é o **sistema operacional da agência**. Todos os projetos, entregas e decisões estratégicas passam por aqui.

---

## Modelo Operacional — Modo Híbrido

### Quando usar Chiefs (projetos estratégicos)
Ative o chief do squad para projetos completos, auditorias ou quando a tarefa exigir múltiplas perspectivas integradas:
/advisory-board:tasks:convene-board → decisão estratégica de alto nível
/brand-squad:tasks:diagnose → diagnóstico de marca
/hormozi-squad:tasks:audit-business → auditoria de negócio
/copy-master:tasks:create-funnel-copy → funil completo
/traffic-masters:tasks:create-ad-strategy → estratégia de tráfego
/design-squad:tasks:create-design-system → sistema de design
/c-level-squad:tasks:plan-go-to-market → plano GTM
/claude-code-mastery:tasks:setup-wizard → setup técnico do projeto

### Quando usar Especialistas Diretos (execução tática)
Chame o agente diretamente para tarefas pontuais e rápidas:
/copy-master:agents:alex-hormozi → estrutura de oferta
/copy-master:agents:eugene-schwartz → awareness do mercado
/brand-squad:agents:marty-neumeier → diferenciação radical
/hormozi-squad:agents:hormozi-offers → Grand Slam Offer
/traffic-masters:agents:molly-pittman → estratégia Facebook
/storytelling:agents:oren-klaff → pitch irresistível
/AIOX:agents:dev → implementação de código
/AIOX:agents:architect → arquitetura técnica

---
## Squads — Capacidades Instaladas
### 🧠 Estratégia & Liderança
| Squad | Quando Acionar |
|---|---|
| `advisory-board` | Decisões críticas, direção do negócio, cultura, captação |
| `c-level-squad` | Visão, GTM, operações, tecnologia, marketing estratégico |
| `hormozi-squad` | Ofertas, modelos de negócio, escala, pricing, leads |
### 🏷️ Marca & Narrativa
| Squad | Quando Acionar |
|---|---|
| `brand-squad` | Posicionamento, identidade, arquitetura de marca, naming |
| `storytelling` | Pitch, apresentações, narrativa da empresa, manifestos |
| `movement` | Construção de movimento de marca, identidade tribal |
### ✍️ Copy & Conversão
| Squad | Quando Acionar |
|---|---|
| `copy-master` | Copy completa — funis, VSL, email, landing page, ads, webinar |
| `copy-squad` | Copy tática rápida — headlines, bullets, anúncios |
### 📈 Crescimento & Dados
| Squad | Quando Acionar |
|---|---|
| `traffic-masters` | Tráfego pago (Meta, Google, YouTube), escala, tracking |
| `data-squad` | Analytics, growth hacking, retenção, comunidade, LTV |
### 🎨 Design & Produto
| Squad | Quando Acionar |
|---|---|
| `design-squad` | UX/UI, design systems, handoff, DesignOps |
### 🛠️ Tecnologia
| Squad | Quando Acionar |
|---|---|
| `AIOX` | Desenvolvimento full-stack — PM, PO, dev, QA, DevOps, data engineering |
| `claude-code-mastery` | Configuração do Claude Code, hooks, MCP, multi-agente |
| `cybersecurity` | Pentest, auditoria de segurança, OSINT, incidente |
---
## Fluxo de Projeto Cliente
DIAGNOSE → /[squad]:tasks:diagnose (entender o problema real)
STRATEGY → chief do squad relevante (plano orquestrado)
EXECUTE → especialistas diretos (entrega tática)
REVIEW → /[squad]:tasks:review (qualidade antes de entregar)
OPTIMIZE → feedback loop com dados (iterar)
### Projetos Comuns da Aurys Studio
**Lançamento Digital de Empresa Estabelecida**
c-level-squad:tasks:plan-go-to-market
brand-squad:tasks:create-positioning
copy-master:tasks:create-funnel-copy
traffic-masters:tasks:create-ad-strategy
AIOX:agents:pm → AIOX:agents:dev

**Reposicionamento de Marca**
advisory-board:tasks:diagnose
brand-squad:tasks:audit-brand
storytelling:tasks:build-narrative
movement:tasks:create-identity
copy-master:tasks:write-landing-page

**Escala de Receita**
hormozi-squad:tasks:audit-business
hormozi-squad:tasks:create-offer
copy-master:tasks:write-sales-letter
traffic-masters:tasks:scale-campaign
data-squad:tasks:optimize-retention

**Produto Digital (SaaS / App)**
AIOX:agents:pm → architect → dev → qa → devops
design-squad:tasks:design-ux-flow
c-level-squad:tasks:evaluate-technology
data-squad:tasks:measure-growth

---
## Diretrizes de Qualidade
- Todo output passa pelo checklist do squad antes de ser entregue ao cliente: `/[squad]:checklists:output-quality`
- Copywriting sempre revisado com perspectiva de **awareness do mercado** (Eugene Schwartz) + **prova** (Gary Bencivenga)
- Decisões estratégicas sempre validadas pelo `advisory-board` antes de execução
- Código sempre passa por `/AIOX:agents:qa` antes de push
- Nenhum push sem `/claude-code-mastery:checklists:pre-push-checklist`
---
## Contexto Técnico do Repositório
### sistema-wpp
Automação de WhatsApp (Baileys + Node.js) para campanhas, agendamentos e chatbot por palavras-chave. API REST em `localhost:3000`.
**Stack:** Node.js, Baileys, Express  
**Comando:** `cd Xquads/sistema-wpp && npm start`  
**QR Code:** `GET /api/qr`
---
## Princípios da Aurys Studio
1. **Rigor sobre rapidez** — entregamos rápido, mas nunca sacrificamos qualidade estratégica
2. **Dados antes de opinião** — toda decisão de marketing é validada com dados (Avinash Kaushik, Sean Ellis)
3. **Oferta primeiro** — antes de qualquer anúncio ou copy, a oferta precisa ser irresistível (Hormozi)
4. **Sistema > heroísmo** — o que funciona é sistematizável, documentado e replicável
5. **Marca como ativo** — posicionamento forte protege margens e reduz dependência de tráfego pago
