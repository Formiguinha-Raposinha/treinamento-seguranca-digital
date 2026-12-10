# 03. Product Backlog Completo

> **Documento de Engenharia e Extensão:** Consolidação dos épicos, histórias de usuário (US) e artefatos técnicos do projeto.

## 🎯 Legenda de Status

* 🟢 **Concluído** — Desenvolvido, verificado (`tsc` + `vite build`) e integrado ao sistema.
* ⚪ **Planejado** — Previsto para os próximos ciclos de continuidade.

---

# 📦 ÉPICO 1 — AMBIENTE DE SIMULAÇÃO
* **Status:** 🟢 **Concluído**
* **US01 — Iniciar uma simulação:** Catálogo dinâmico dos cenários (`src/types/cenario.ts`, `src/data/scenarios/index.ts`, `src/App.tsx`).
* **US02 — Visualizar conversa simulada (WhatsApp / SMS):** `SimuladorWhatsapp.tsx`, `BalaoMensagem.tsx`, `CabecalhoChat.tsx` com diferenciação visual por canal.
* **US03 — Interagir por opções, texto ou voz contínua:** `BarraEntradaTexto.tsx` com sugestões rápidas e transcrição contínua via `SpeechRecognition`.
* **US04 — Vivenciar o Golpe do Falso Familiar:** `src/data/scenarios/golpeFalsoFamiliar.ts` com regras culturais e proteção contra contradições.

---

# 📦 ÉPICO 2 — LINKS, NAVEGADOR SIMULADO E TOMADA DE DECISÃO
* **Status:** 🟢 **Concluído**
* **US06 — Acessar link recebido no SMS:** Cards interativos com pré-visualização em `BalaoMensagem.tsx`.
* **US07 — Visualizar página web clonada:** `SimuladorNavegador.tsx` simulando barra de endereço, cadeado e formulários fictícios.
* **US08 / US15 — Inspeção segura de links:** `ModalInspecaoLink.tsx` comparando URL falsa (`.xyz`) versus domínio oficial e explicando o "Mito do Cadeado".
* **US09 — Ação de risco interceptada:** Submissão bloqueada localmente sem envio externo de rede.

---

# 📦 ÉPICO 3 — O SUSTO SEGURO E A APRENDIZAGEM ATIVA (MVP)
* **Status:** 🟢 **Concluído**
* **US10 — Alerta empático ("🚨 PARE! Você caiu na simulação de golpe"):** `ModalAlertaGolpe.tsx` (Aba 1).
* **US11 — Raio-X dos sinais de risco:** Decomposição didática dos alertas da mensagem (Aba 2).
* **US12 — Gatilhos psicológicos da engenharia social:** Urgência, Medo, Falsa Autoridade e Afeto (Aba 3).
* **US13 — Guia de 4 passos e Regra de Ouro:** Roteiro prático para confirmação oficial (Aba 4).
* **US14 — Superação de erro e decisão segura:** `ModalSucessoSeguro.tsx` com troféu `fallen -> safe`, desafio correlato e estatística comunitária adaptativa.

---

# 📦 ÉPICO 4 — EXPANSÃO DOS 6 GRANDES GOLPES NACIONAIS & LIGAÇÃO TELEFÔNICA
* **Status:** 🟢 **Concluído**
* **US44 — Falso Alerta de Banco (SMS + Site Falso):** `src/data/scenarios/golpeLinkBanco.ts`.
* **US45 — Falsa Central 0800 & Simulador Telefônico:** `SimuladorLigacao.tsx` e `golpeFalsaCentral0800.ts` com microfone contínuo (`Falar`) e desligamento rápido.
* **US46 — Falsa Prova de Vida do INSS:** `src/data/scenarios/golpeProvaVidaInss.ts`.
* **US47 — Falso Motoboy (Cartão Cortado com Chip Intacto):** `src/data/scenarios/golpeFalsoMotoboy.ts`.
* **US48 — Presente de Aniversário (Taxa na Maquininha & Selfie):** `src/data/scenarios/golpePresenteTaxa.ts`.

---

# 📦 ÉPICO 5 — MOTOR OFFLINE, BANCO LOCAL & DICIONÁRIO DO IDOSO (IFMT)
* **Status:** 🟢 **Concluído**
* **US49 — Banco de dados local IndexedDB v2:** `src/services/bancoDadosService.ts` (`SegurancaDigitalIdososDB`: clientes, sessões, expressões, palavras e feedbacks).
* **US50 — Motor heurístico offline em `pt-BR`:** `src/services/interpretadorDialogoService.ts` (1.600+ linhas com isolamento por golpe, respostas contextuais, regra anti-insistência e proibição de gaslighting).
* **US51 — Captura automática de expressões não mapeadas:** `src/services/vocabularioService.ts` (ativo inclusive em paralelo quando a IA online responde).
* **US52 — Painel de dicionário, nuvem de palavras e relatório:** `DicionarioExpressoes.tsx` e `ModalRelatorioExtensao.tsx` com exportação CSV/JSON.

---

# 📦 ÉPICO 6 — PORTAL DA FAMÍLIA & EVOLUÇÃO INDIVIDUAL
* **Status:** 🟢 **Concluído**
* **US29 / US30 — Painel de Evolução e Certificado:** `PainelEvolucaoIdoso.tsx`, `progressoUsuarioService.ts` e `ModalCertificado.tsx`.
* **US36 / US37 / US38 — Portal de Vulnerabilidade Familiar:** `PortalVulnerabilidadeFamilia.tsx` com Índice de Vulnerabilidade (0–100%) e quebra por categoria.
* **US39 — Checklist Preventivo & Laudo Imprimível:** Checklist prático familiar e impressão otimizada via `@media print`.

---

# 📦 ÉPICO 7 — AUTENTICAÇÃO MULTIUSUÁRIO, SUPABASE (RLS), FEEDBACK & LGPD
* **Status:** 🟢 **Concluído**
* **US57 — Autenticação por papéis isolados:** `TelaLogin.tsx` e `authService.ts` (Participante por celular + PIN sem sequências fracas; Familiar por e-mail + senha; Coordenação exclusiva via banco), com faixas etárias inclusivas (`src/constants/faixasEtarias.ts`).
* **US58 — Vínculo familiar seguro por código:** `CardCodigoFamilia.tsx` e `supabase/schema.sql` (código `FAM-XXXX-XXXX`, regeneração, revogação e limite de 5 tentativas/hora em `link_family_by_code`).
* **US59 — Feedback multimodal (texto e áudio):** `FeedbackModal.tsx` com gravação `MediaRecorder` e armazenamento privado no bucket `feedback-audio`.
* **US60 — Painel Administrativo Anonimizado:** `PainelAdmin.tsx` e `nuvemService.ts` exibindo apenas métricas agregadas (`admin_metrics`), moderação de feedbacks e expressões não reconhecidas anônimas.

---

# 📦 ÉPICO 8 — PWA OFFLINE, ACESSIBILIDADE GLOBAL & ASSISTENTE PREVENTIVO
* **Status:** 🟢 **Concluído**
* **US61 — Aplicativo instalável offline (PWA):** `public/manifest.webmanifest`, `public/sw.js`, `src/lib/pwa.ts` e `BannerInstalarApp.tsx` com guia para Android, iOS e Desktop e sincronização automática ao voltar online.
* **US62 — Acessibilidade multimodal refinada:** Escala global de fonte em todas as telas (incluindo login) em `App.tsx` e `index.css`, proteção global contra texto escuro em alto contraste e painel de voz (`BarraAcessibilidade.tsx` + `audioService.ts`).
* **US24 / US25 / US26 / US27 — Assistente de Segurança com Links e Arquivos:** `AssistenteConversacao.tsx`, `assistenteConversaService.ts` e `analisadorLinkService.ts` com verificação segura de URLs suspeitas e envio de prints, PDFs e arquivos de texto.

---

# 📦 ÉPICO 9 — PÍLULAS DE BOAS PRÁTICAS DA DONA MARIA *(Próximo Ciclo)*
* **Status:** ⚪ **Planejado**
* **US53–US56:** Mini tutoriais narrados em 3ª pessoa (até 5 minutos) nos quais o participante aconselha personagens em dilemas cotidianos.

---

# 📦 ÉPICO 10 — HIPERLOCALIZAÇÃO REGIONAL (MATO GROSSO / IFMT) *(Próximo Ciclo)*
* **Status:** ⚪ **Planejado**
* **US33–US35:** Cenários contextualizados com serviços locais de Cuiabá/MT e golpes regionais reportados por órgãos locais.
