# 02. Arquitetura, Módulos e Modelo de Dados

## 1. Visão Arquitetural Geral

A plataforma adota uma arquitetura **Cliente PWA Offline-First integrada a BaaS (Supabase)**, garantindo funcionamento em dispositivos móveis e computadores mesmo sem internet, com sincronização automática ao recuperar conexão.

```mermaid
flowchart TB
    subgraph CLIENT["Cliente Web / PWA Instalável (React 18 + TypeScript + Tailwind CSS)"]
        AUTH["Autenticação por Papéis<br/>(TelaLogin.tsx + CardCodigoFamilia.tsx)"]
        SIM["Simuladores Multimodais<br/>(SimuladorWhatsapp, SimuladorLigacao, SimuladorNavegador)"]
        PED["Ciclo Susto Seguro & Evolução<br/>(ModalAlertaGolpe, ModalSucessoSeguro, PainelEvolucaoIdoso, ModalCertificado)"]
        ASSIST["Assistente Preventivo<br/>(AssistenteConversacao + analisadorLinkService)"]
        FAM["Portal da Família & Feedback<br/>(PortalVulnerabilidadeFamilia + FeedbackModal)"]
        ADM["Coordenação Anonimizada<br/>(PainelAdmin + DicionarioExpressoes)"]
        ACC["Acessibilidade Global<br/>(BarraAcessibilidade, audioService TTS, SpeechRecognition STT)"]
    end

    subgraph LOCAL["Camada Local & Offline"]
        NLP["Motor Heurístico pt-BR<br/>(interpretadorDialogoService.ts + vocabularioService.ts)"]
        IDB["IndexedDB v2<br/>(bancoDadosService.ts)"]
        SW["Service Worker + Manifest<br/>(public/sw.js + BannerInstalarApp)"]
    end

    subgraph CLOUD["Serviços em Nuvem (Supabase + Gemini Opcional)"]
        SB_AUTH["Supabase Auth + PostgreSQL + RLS + RPCs"]
        SB_ST["Storage Privado (feedback-audio)"]
        GEMINI["Google Gemini API (gemini-3.5-flash-lite)"]
    end

    SIM --> NLP
    SIM --> GEMINI
    ASSIST --> GEMINI
    SIM --> IDB
    FAM --> IDB
    AUTH --> SB_AUTH
    IDB <-->|"Sincronização automática online"| SB_AUTH
    FAM --> SB_ST
    ADM --> SB_AUTH
```

---

## 2. Detalhamento dos Módulos Implementados

### 📱 Módulo 1 — Simulador Multimodal de Golpes
* Interfaces fiéis por canal em `src/components/simulador/` e roteiros em `src/data/scenarios/`:
  - **WhatsApp (`SimuladorWhatsapp.tsx`, `BalaoMensagem.tsx`, `CabecalhoChat.tsx`):** balões realistas, indicação de número não salvo na agenda e áudio individual por mensagem.
  - **SMS & Navegador Web Falso (`SimuladorNavegador.tsx`, `ModalInspecaoLink.tsx`):** barra de endereço suspeita (`.xyz`), explicação sobre o "Mito do Cadeado", formulário interceptado localmente e lupa comparadora de domínio oficial.
  - **Ligação Telefônica Simulada (`SimuladorLigacao.tsx`):** interface de chamada 0800 com narração, opções rápidas, microfone contínuo (`Falar` / `Parar` + `Enviar`) e botão vermelho de desligamento seguro.
* **6 Cenários Nacionais (`src/data/scenarios/`):**
  1. `golpeFalsoFamiliar.ts` — Falso Familiar (Novo Número / Pix Urgente)
  2. `golpeLinkBanco.ts` — Falso Alerta de Banco (SMS + Site Clonado)
  3. `golpeFalsaCentral0800.ts` — Falsa Central 0800 (SMS + Ligação Telefônica)
  4. `golpeProvaVidaInss.ts` — Falsa Prova de Vida do INSS (SMS + Biometria Falsa)
  5. `golpeFalsoMotoboy.ts` — Golpe do Falso Motoboy (Cartão Cortado com Chip Intacto)
  6. `golpePresenteTaxa.ts` — Golpe do Presente Surpresa (Taxa na Maquininha & Selfie)

### 🎓 Módulo 2 — Metodologia do "Susto Seguro"
* `ModalAlertaGolpe.tsx`: layout responsivo com 4 abas pedagógicas (*1. O Seu Erro*, *2. Raio-X dos Sinais*, *3. Gatilhos Mentais*, *4. O Que Fazer*), narração em áudio e botões de Segunda Chance e Desafio Correlato.
* `ModalSucessoSeguro.tsx`: exibição do desfecho do golpista, Regra de Ouro consolidada, selo de superação (`fallen -> safe`), comparação estatística adaptativa (`scenario_stats`) e emissão de certificado.

### 🛡️ Módulo 3 — Painel de Evolução, Certificado & Feedback
* `PainelEvolucaoIdoso.tsx` e `progressoUsuarioService.ts`: níveis de proteção progressivos, matriz de competências e reconstrução de histórico a partir das sessões sincronizadas.
* `ModalCertificado.tsx`: certificado oficial imprimível de conclusão dos módulos.
* `FeedbackModal.tsx`: coleta de avaliação por carinhas/categorias e relato por texto ou áudio (`MediaRecorder`) ao fim de cada treino ou pelo Portal da Família.

### 👨‍👩‍👧 Módulo 4 — Portal da Família & Vínculo Seguro
* `PortalVulnerabilidadeFamilia.tsx` e `CardCodigoFamilia.tsx`: vínculo seguro via código `FAM-XXXX-XXXX` gerado no banco (`gen_invite_code()`), revogação individual de vínculos, cálculo do Índice de Vulnerabilidade Familiar (0–100%), quebra por categoria, checklist preventivo doméstico e impressão de laudo.

### 🔬 Módulo 5 — Inteligência Offline, Extensão IFMT & Painel Admin
* **Motor Heurístico Offline (`interpretadorDialogoService.ts`):** mais de 1.600 linhas em `pt-BR` com isolamento estrito por cenário, detecção de contradições físicas e regra anti-insistência.
* **Captura de Vocabulário (`vocabularioService.ts`):** tokenização com remoção de *stopwords* e gravação de expressões não mapeadas — inclusive sondando o motor offline nos bastidores quando a IA online está ativa — com sincronização para `unrecognized_expressions`.
* **Painel Administrativo Anonimizado (`PainelAdmin.tsx` + `DicionarioExpressoes.tsx`):** acesso exclusivo à coordenação com métricas agregadas anônimas (`admin_metrics`), taxa de acerto na primeira tentativa, moderação de feedbacks (com URLs assinadas de áudio) e exportação CSV/JSON.

### 🆘 Módulo 6 — Assistente de Segurança Preventivo & Analisador de Links
* `AssistenteConversacao.tsx` + `assistenteConversaService.ts`: chat acessível com microfone contínuo e resposta híbrida (offline + reforço multimodal Gemini quando online).
* `analisadorLinkService.ts`: extrai URLs coladas sem nunca acessá-las e classifica em `alto_risco`, `suspeito` ou `baixo_risco` verificando domínios oficiais brasileiros, TLDs abusados (`.xyz`, `.top`, `.click`...), encurtadores, truque de `@`, IPs numéricos, punycode (`xn--`), termos de urgência e extensões perigosas (`.apk`, `.exe`).
* **Upload de Anexos:** aceita prints/imagens (redimensionados via canvas no navegador), PDFs e arquivos de texto (`.txt`, `.eml`, `.csv`), alertando offline sobre extensões executáveis perigosas.

### 📲 Módulo 7 — PWA Offline-First & Acessibilidade Global
* `public/manifest.webmanifest`, `public/sw.js` (`Network-First` para navegação com fallback offline e `Cache-First` para assets estáticos), `src/lib/pwa.ts` e `BannerInstalarApp.tsx`.
* `BarraAcessibilidade.tsx` + `src/index.css`: escala global de fonte em `rem` (`html[data-font-level]`), modo Alto Contraste (`.high-contrast-mode`) e painel de ajustes de voz.

---

## 3. Modelo de Dados (MER) e Segurança (Supabase + LGPD)

O banco relacional em `supabase/schema.sql` utiliza PostgreSQL com **Row Level Security (RLS)** habilitada em todas as tabelas:

```mermaid
erDiagram
    PROFILES ||--o{ FAMILY_LINKS : "senior_id / family_id"
    PROFILES ||--o{ SESSIONS : "senior_id"
    PROFILES ||--o{ FEEDBACK : "senior_id / author_id"
    PROFILES {
        uuid id PK
        text role "senior | family | admin"
        text name
        text phone
        text age_group
        text invite_code UK "FAM-XXXX-XXXX"
        timestamptz created_at
    }
    FAMILY_LINKS {
        uuid family_id PK,FK
        uuid senior_id PK,FK
        text relationship
        timestamptz created_at
    }
    INVITE_CODE_ATTEMPTS {
        bigint id PK
        uuid user_id FK
        timestamptz attempted_at
    }
    SESSIONS {
        text id PK
        uuid senior_id FK
        text scenario_id
        text scenario_title
        text category
        text outcome "safe | fallen | abandoned"
        timestamptz completed_at
        jsonb data
        timestamptz created_at
    }
    FEEDBACK {
        bigint id PK
        uuid senior_id FK
        uuid author_id FK
        text author_role "senior | family"
        text scenario_id
        text category
        int rating "1..5"
        text comment
        text audio_path
        text status "novo | em_analise | resolvido"
        timestamptz created_at
    }
    UNRECOGNIZED_EXPRESSIONS {
        text id PK
        text scenario_id
        text scenario_title
        text raw_text
        text normalized_text
        text input_type
        text stage
        text status "pending | mapped | ignored"
        timestamptz created_at
    }
```

### Diretrizes de Segurança e Privacidade (LGPD)
1. **Isolamento Total das Simulações:** nenhuma conexão financeira real e nenhum acesso à agenda de contatos do aparelho.
2. **Separação Estrita de Papéis (RLS + Validação no Login):** participantes veem apenas seus dados; familiares acessam apenas idosos vinculados pelo código `FAM-XXXX-XXXX` (com *rate limit* de 5 tentativas/hora em `link_family_by_code`); administradores são promovidos apenas diretamente no banco e acessam somente métricas agregadas anônimas (`admin_metrics()`), feedbacks e expressões anônimas.
3. **Armazenamento Privado de Áudios:** bucket `feedback-audio` configurado com `public = false`, acessível apenas via URLs assinadas temporárias geradas sob demanda.
4. **Limpeza no Logout:** encerrar a sessão remove imediatamente caches locais de perfil, progresso e histórico do usuário no aparelho (`limparCacheLocal()`).
