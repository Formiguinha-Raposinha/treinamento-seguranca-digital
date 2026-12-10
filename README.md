# 🛡️ Plataforma Interativa de Treinamento e Assistência em Segurança Digital

> **Missão do Projeto:** Promover autonomia e segurança digital por meio de experiências práticas, acessíveis e inclusivas (online e offline), ensinando cidadãos — especialmente pessoas idosas — a reconhecer sinais de risco, verificar informações por canais oficiais e tomar decisões mais seguras no ambiente digital.

🌐 **Aplicação em Produção:** [treinamento-seguranca-digital.vercel.app](https://treinamento-seguranca-digital.vercel.app)

---

## 🎯 Lógica Pedagógica Central

> *"Não queremos ensinar as pessoas a decorar golpes. Queremos ensiná-las a saber quando parar, desconfiar e verificar."*
>
> **RECEBI → PAREI → DESCONFIEI → VERIFIQUEI → CONFIRMEI → AJA**

---

## 💡 O que é a Plataforma?

A plataforma é um **PWA (Progressive Web App)** interativo desenvolvido como projeto de extensão universitária no **IFMT — Campus Cuiabá (DCOM)**, projetado com foco prioritário em **pessoas idosas** e aberto de forma inclusiva a **participantes de todas as idades**, **familiares/cuidadores** e à **coordenação do projeto**.

Ao invés de cartilhas passivas:
1. **Simulador Multimodal (6 Cenários Nacionais):** O usuário vivencia abordagens realistas de **WhatsApp, SMS, Ligação Telefônica (0800) e Navegador Web Falso** em ambiente 100% isolado e sem risco real.
2. **Metodologia do "Susto Seguro":** Ao cometer um erro simulado, o sistema interrompe no momento crítico, acolhe o participante, desconstrói os sinais e gatilhos psicológicos (Raio-X) e ensina a rota oficial de verificação, premiando a superação na segunda tentativa.
3. **Assistente de Segurança Preventivo:** Ajuda em dúvidas reais do cotidiano, com **analisador determinístico de links suspeitos** (sem abrir o site) e **envio de prints/fotos, PDFs e arquivos de texto**.
4. **Acessibilidade Multimodal Global:** Leitura em áudio `pt-BR` ajustável (`0.8x` / `1.0x` / `1.2x` e seleção de voz), entrada contínua por microfone no chat, na ligação e no assistente, modo Alto Contraste e ampliação global de fonte em todas as telas (incluindo login).
5. **Perfis Isolados e Privacidade (LGPD):** Autenticação no **Supabase com Row Level Security (RLS)** separando *Participante* (celular + PIN), *Familiar / Cuidador* (vínculo por código `FAM-XXXX-XXXX` e feedback em texto/áudio) e *Coordenação (Admin)* (métricas agregadas anônimas e dicionário de expressões, sem acesso nominal).
6. **Funcionamento Offline-First:** Motor heurístico local em `pt-BR`, cache em `IndexedDB` e Service Worker (`sw.js`) com sincronização automática ao reconectar.

---

## 🛠️ Stack Tecnológica

* **Front-end:** React 18, TypeScript, Vite 6, Tailwind CSS 3, Lucide React
* **Acessibilidade & Mídia:** Web Speech API (`SpeechSynthesis` & `SpeechRecognition`), MediaRecorder API
* **Offline & PWA:** Web App Manifest, Service Worker (`public/sw.js`), IndexedDB (`SegurancaDigitalIdososDB` v2)
* **Backend & Nuvem:** Supabase (Auth, PostgreSQL, Row Level Security, RPCs e Storage privado `feedback-audio`)
* **IA Opcional:** Google Gemini API (`gemini-3.5-flash-lite`) com *guardrails* e fallback transparente para o motor offline
* **Hospedagem:** Vercel (CI/CD conectado ao GitHub)

---

## 🚀 Instalação e Execução Local

### Pré-requisitos
* **Node.js** 18+ e **npm**
* Conta gratuita no **Supabase** (opcional — sem variáveis configuradas, o app roda em modo demonstração local no navegador)

### Passo a passo
```bash
# 1. Clonar o repositório
git clone https://github.com/Formiguinha-Raposinha/treinamento-seguranca-digital.git
cd treinamento-seguranca-digital

# 2. Instalar dependências
npm install

# 3. Configurar variáveis de ambiente (.env na raiz a partir do .env.example)
# VITE_SUPABASE_URL=https://seu-projeto.supabase.co
# VITE_SUPABASE_ANON_KEY=sua_chave_publica_anon_ou_publishable
# VITE_GEMINI_API_KEY=sua_chave_gemini_opcional

# 4. Criar tabelas, políticas RLS, funções RPC e bucket no Supabase
# Execute o conteúdo de supabase/schema.sql no SQL Editor do seu projeto Supabase.

# 5. Iniciar em desenvolvimento
npm run dev:only   # inicia o Vite (ou npm run dev para rodar com monitor de backup local)

# 6. Verificar tipagem e gerar build de produção
npx tsc --noEmit
npm run build
```

### 📱 Instalação no Celular (PWA)
* **Android (Chrome):** abra a URL publicada, toque em **Instalar App** no banner superior (ou no menu `⋮ → Instalar aplicativo`).
* **iPhone / iPad (Safari):** toque em **Compartilhar → Adicionar à Tela de Início**.
* Para usar os treinamentos offline em outro momento, mantenha o login ativo no aparelho após instalar.

---

## 📚 Índice da Documentação Técnica

Toda a documentação estruturada do sistema está organizada na pasta [`docs/`](./docs/) e no esquema SQL [`supabase/schema.sql`](./supabase/schema.sql):

* 📄 [**01. Visão e Conceito Pedagógico**](./docs/01_VISAO_E_CONCEITO.md): Problema, público inclusivo, acessibilidade multimodal, diretrizes éticas e metodologia do erro seguro.
* 🏗️ [**02. Arquitetura, Módulos e MER**](./docs/02_ARQUITETURA_E_MODULOS.md): Arquitetura PWA + Supabase, detalhamento dos módulos, Modelo Entidade-Relacionamento (MER), políticas RLS e segurança LGPD.
* 📋 [**03. Product Backlog Completo**](./docs/03_PRODUCT_BACKLOG.md): Épicos 1 a 10, histórias de usuário e rastreabilidade por arquivo/componente.
* 🗄️ [**Esquema do Banco de Dados (Supabase)**](./supabase/schema.sql): Tabelas, triggers, funções RPC, RLS e Storage privado.

---

## 🧭 Pilares Fundamentais

```mermaid
flowchart LR
    A["📱 Simulação Imersiva"] --> B["🚨 Erro Seguro (Sem Risco)"]
    B --> C["🔍 Desconstrução do Golpe"]
    C --> D["🏛️ Busca do Canal Oficial"]
    D --> E["🔁 Autonomia e Rede Familiar"]
```
