# 01. Visão Geral e Conceito Pedagógico

## 1. Problema Central

O problema que a plataforma resolve vai além de decorar fraudes isoladas:

> **Muitas pessoas não possuem prática, experiência ou confiança suficientes para identificar sinais de risco no ambiente digital e, principalmente, não dominam um método simples de verificação independente antes de tomar uma decisão prejudicial.**

### Por que cartilhas e avisos tradicionais falham?
- **Golpes mudam constantemente:** decorar que "a mensagem X do WhatsApp é falsa" não prepara o usuário para a variação da semana seguinte.
- **Engenharia Social ataca emoções, não a razão:** golpistas usam urgência, medo, autoridade, afeto familiar, falsa oportunidade e isolamento para forçar uma ação impulsiva.
- **Falta de método prático de verificação:** sem saber checar por fora, a pessoa frequentemente clica no link ou transfere por medo de perder um benefício ou prejudicar um familiar.

---

## 2. A Solução e a Lógica Central

A plataforma ensina uma competência duradoura e transferível: **saber parar, desconfiar e verificar por fontes autônomas e independentes**.

$$\text{RECEBI} \longrightarrow \text{PAREI} \longrightarrow \text{DESCONFIEI} \longrightarrow \text{VERIFIQUEI} \longrightarrow \text{CONFIRMEI} \longrightarrow \text{AJA}$$

### Regra de Ouro Pedagógica
> **"Não preciso ter certeza de que é golpe para parar."**
> Dúvida $=$ Pausa $+$ Verificação pelo canal oficial.

---

## 3. Público-Alvo Inclusivo e Acessibilidade Multimodal

Embora o foco prioritário seja a **população idosa**, a plataforma é **aberta a participantes de qualquer faixa etária** (faixas inclusivas de menos de 40 anos até 80+ anos), atendendo ainda **familiares/cuidadores** e a **coordenação do projeto de extensão**.

### Princípio Fundamental de Design Inclusivo
> **A leitura não pode ser um requisito obrigatório para aprender e se proteger.**

O sistema conta com acessibilidade nativa multimodal persistida no aparelho (`BarraAcessibilidade.tsx` + `audioService.ts`):
- **Escala Global de Texto:** alternância entre *Texto Normal (100%)*, *Texto Grande (114%)* e *Texto Extra (128%)* aplicável em **todas as telas** da plataforma, incluindo a tela de login, formulários, chats e painéis.
- **Alto Contraste WCAG:** modo escuro em preto e amarelo com regras globais de legibilidade para impedir textos escuros sobre fundos escuros.
- **Áudio Configurável (TTS `pt-BR`):** leitura automática desligada por padrão (respeitando a autonomia do usuário), narração sob demanda pelo botão **Ouvir**, ajuste de velocidade (`0.8x Lenta`, `1.0x Normal`, `1.2x Rápida`) e seleção das melhores vozes naturais em português disponíveis no dispositivo.
- **Voz Contínua (STT):** microfone contínuo que transcreve ao vivo no campo de texto sem interromper sozinho em pausas curtas, disponível no chat, na simulação de ligação telefônica e no Assistente de Segurança.
- **Linguagem Acolhedora e Limpa:** textos diretos, sem jargões técnicos internos expostos ao participante e sem infantilização.

---

## 4. Metodologia Pedagógica: O "Susto Seguro" e a Aprendizagem Ativa

```mermaid
graph TD
    A["1. Cenário Realista Simulado"] --> B["2. Tomada de Decisão Ativa"]
    B -->|Ação Insegura| C["3. Momento 'PARE!' (Susto Seguro)"]
    B -->|Ação Segura ou Resistência Firme| D["4. Reforço Positivo e Superação"]
    C --> E["5. Acolhimento: 'Nada aconteceu de verdade'"]
    E --> F["6. Raio-X dos Sinais e Gatilhos"]
    F --> G["7. Guia de 4 Passos e Rota Oficial"]
    G --> H["8. Segunda Chance / Transferência"]
```

### O Conceito do "Susto Seguro"
- O usuário vivencia o cenário até tentar realizar a ação crítica (ex.: pedir a chave Pix, digitar senha em página falsa `.xyz`, enviar selfie ou passar dados no telefone).
- O sistema interrompe imediatamente: **🚨 PARE! Você caiu na simulação de golpe.**
- Acolhe sem culpa: **"Fique tranquilo(a)! Nenhum centavo foi perdido e nenhum dado foi roubado."**
- Em seguida desconstrói os sinais em 4 abas pedagógicas (*1. O Seu Erro*, *2. Raio-X dos Sinais*, *3. Gatilhos Mentais*, *4. O Que Fazer*) e oferece a **Segunda Chance** com reconhecimento de superação de erro (`fallen -> safe`).

---

## 5. Diretrizes Éticas, Culturais e Comportamentais das Simulações

Para garantir realismo sem gerar ansiedade artificial ou desconforto aos participantes:
1. **Proibição Absoluta de *Gaslighting*:** se o participante apontar uma contradição física ou impossibilidade lógica (ex.: *"meu único filho tem 5 anos e está aqui comigo"* ou *"não tenho filho"*), tanto o motor offline quanto a IA **jamais** podem insinuar que a pessoa esqueceu o próprio familiar ou está confusa — o golpista simulado é desmascarado e encerra o contato imediatamente (`safe_exit`).
2. **Regra Anti-Insistência:** diante de recusa firme, verificação presencial (ex.: *"estou na porta do banco"*) ou após 4 turnos resistindo com segurança, o simulador não insiste de maneira exaustiva e conclui com vitória do participante.
3. **Coerência Cultural Brasileira:** regras específicas respeitam costumes populares (por exemplo, no cenário do Falso Familiar, quem pede a bênção é o mais novo ao mais velho, nunca o contrário).

---

## 6. Gatilhos de Manipulação e Busca da Fonte Oficial

Os 6 cenários trabalham os principais gatilhos da engenharia social (**Urgência**, **Medo**, **Falsa Autoridade**, **Laço Familiar/Afeto**, **Recompensa** e **Isolamento**) e treinam o reflexo de **buscar o canal independente**:
- **Bancos:** ignorar links por SMS e ligações 0800; abrir o aplicativo oficial instalado, ligar para o número impresso no verso do cartão físico ou ir à agência.
- **Órgãos Públicos (INSS):** não enviar documentos nem biometria por links; consultar o aplicativo oficial *Meu INSS* ou ligar no telefone oficial `135`.
- **Familiares:** ligar para o número antigo salvo na agenda, fazer chamada de vídeo ou confirmar presencialmente antes de qualquer Pix.
- **Entregas Domiciliares:** recusar cobranças de taxa em maquininha de presente surpresa e não entregar cartão cortado a motoboy.

---

## 7. Métricas Pedagógicas e Rede de Apoio

* **Participante:** Painel de Evolução individual, níveis progressivos de proteção e emissão de Certificado de Capacitação.
* **Familiar / Cuidador:** Portal vinculado por código `FAM-XXXX-XXXX` com Índice de Vulnerabilidade (0 a 100%), checklists práticos preventivos, laudo imprimível e canal próprio de feedback (texto ou áudio) para relatar dificuldades observadas.
* **Coordenação (Extensão IFMT):** Painel administrativo anônimo com taxa de acerto geral, acerto na primeira tentativa, média de tentativas até aprender, evolução semanal, moderação de feedbacks e coleta de expressões não reconhecidas para pesquisa acadêmica.
