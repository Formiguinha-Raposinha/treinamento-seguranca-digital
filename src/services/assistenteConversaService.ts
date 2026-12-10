import { Scenario } from '../types/cenario';
import { aiScammerService } from './iaGolpistaService';
import { AnaliseLink, analisarLinksNoTexto } from './analisadorLinkService';

export interface AnexoAssistente {
  nome: string;
  tipoMime: string;
  tamanhoBytes: number;
  tamanhoTexto: string;
  categoria: 'imagem' | 'pdf' | 'texto' | 'suspeito' | 'outro';
  previewUrl?: string;
  base64Data?: string;
  conteudoTexto?: string;
}

export interface MensagemAssistente {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  cenarioRecomendadoId?: string;
  sugestoes?: string[];
  analiseLink?: AnaliseLink;
  anexo?: Pick<AnexoAssistente, 'nome' | 'categoria' | 'previewUrl' | 'tamanhoTexto'>;
}

export interface RespostaAssistente {
  text: string;
  cenarioRecomendadoId?: string;
  sugestoes: string[];
  origem: 'offline' | 'ia';
  ehFallback?: boolean;
  analiseLink?: AnaliseLink;
}

const SUGESTOES_PADRAO = [
  'Recebi uma mensagem suspeita',
  'Quero verificar um link',
  'Acho que caí em um golpe',
  'Como usar este aplicativo?'
];

class AssistenteConversaService {
  private normalize(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\s]/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private has(normText: string, ...keywords: string[]): boolean {
    return keywords.some(k => normText.includes(this.normalize(k)));
  }

  public gerarBoasVindas(cenarioAtual?: Scenario | null): MensagemAssistente {
    const hora = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (cenarioAtual) {
      return {
        id: `ast_welcome_${Date.now()}`,
        sender: 'assistant',
        timestamp: hora,
        text: `Olá! Estou aqui com você no treino "${cenarioAtual.title}". Se estiver em dúvida sobre o que responder ou quiser identificar os sinais de perigo desta situação, pode me perguntar!`,
        sugestoes: [
          'Me dá uma dica para este treino',
          'Isso parece golpe mesmo?',
          'O que eu faço agora?'
        ]
      };
    }

    return {
      id: `ast_welcome_${Date.now()}`,
      sender: 'assistant',
      timestamp: hora,
      text: 'Olá! Eu sou seu Assistente de Segurança Digital. Você pode conversar por texto ou áudio, colar um link suspeito para eu analisar ou anexar um print/arquivo para tirarmos dúvidas juntos.',
      sugestoes: SUGESTOES_PADRAO
    };
  }

  private responderOffline(
    userRawText: string,
    cenarioAtual?: Scenario | null,
    anexo?: AnexoAssistente | null
  ): RespostaAssistente {
    const textoCombinado = `${userRawText}\n${anexo?.conteudoTexto || ''}`.trim();
    const text = this.normalize(textoCombinado);

    // 0A. Arquivo perigoso (.apk, .exe, .bat, etc.)
    if (anexo?.categoria === 'suspeito') {
      return {
        origem: 'offline',
        text:
          `⚠️ CUIDADO! O arquivo "${anexo.nome}" tem formato executável/instalador.\n` +
          'Nunca abra nem instale arquivos enviados por WhatsApp, SMS ou e-mail desconhecido — golpistas usam isso para invadir o celular e roubar senhas.\n' +
          'Apague esse arquivo do seu aparelho imediatamente e não clique em nenhum pedido de permissão.',
        sugestoes: [
          'Acho que caí em um golpe',
          'Como proteger meu WhatsApp?',
          'Como usar este aplicativo?'
        ]
      };
    }

    // 0B. Detecção e análise determinística de links suspeitos (não abre o link)
    const analiseLink = analisarLinksNoTexto(textoCombinado);
    if (analiseLink) {
      const motivosTexto = analiseLink.motivos.map(m => `• ${m}`).join('\n');
      return {
        origem: 'offline',
        analiseLink,
        cenarioRecomendadoId: analiseLink.cenarioRecomendadoId,
        text:
          `${analiseLink.resumo}\n\n` +
          `O que observei:\n${motivosTexto}\n\n` +
          `Orientação: ${analiseLink.dica}`,
        sugestoes: [
          'Acho que caí em um golpe',
          'Como verificar pelo canal oficial?',
          'Como usar este aplicativo?'
        ]
      };
    }

    // 0C. Pedido explícito para verificar link sem ter colado o endereço ainda
    if (
      this.has(
        text,
        'verificar um link',
        'analisar link',
        'analisar um link',
        'link e seguro',
        'checar link',
        'testar link',
        'quero verificar link'
      )
    ) {
      return {
        origem: 'offline',
        text:
          'Pode mandar o link aqui! Sem clicar para abrir no seu navegador, copie o endereço que recebeu e cole aqui na caixa de texto (ex.: https://... ou site.xyz) e toque em Enviar.\n' +
          'Eu vou analisar o endereço e te avisar se há sinais de golpe.',
        sugestoes: [
          'Recebi uma mensagem suspeita',
          'Como saber se é golpe?',
          'Acho que caí em um golpe'
        ]
      };
    }

    // 1. Emergência: pessoa acha que caiu em um golpe real agora
    if (
      this.has(
        text,
        'acho que cai',
        'cai em um golpe',
        'cai num golpe',
        'mandei dinheiro',
        'ja fiz o pix',
        'ja paguei',
        'transferi',
        'passei minha senha',
        'passei meu cartao',
        'entreguei o cartao',
        'me roubaram',
        'roubaram meu dinheiro',
        'cliquei no link',
        'socorro',
        'fui vitima'
      )
    ) {
      return {
        origem: 'offline',
        text:
          'Mantenha a calma — agir rápido ajuda muito! Siga estes 4 passos agora:\n' +
          '1) Ligue imediatamente para o banco pelo telefone impresso atrás do seu cartão físico (nunca por links) e peça o bloqueio do cartão/conta. Se foi Pix, peça para acionar o MED (Mecanismo Especial de Devolução).\n' +
          '2) Troque suas senhas usando outro celular ou aparelho seguro.\n' +
          '3) Avise um familiar de confiança para ajudar você.\n' +
          '4) Registre um Boletim de Ocorrência (presencial ou pela Delegacia Virtual do seu estado).',
        sugestoes: [
          'Como funciona o MED do Pix?',
          'Como proteger meu WhatsApp?',
          'Recebi outra mensagem suspeita'
        ]
      };
    }

    // 2. Pedido de dica ou dúvida dentro de um treino ativo
    if (
      cenarioAtual &&
      this.has(
        text,
        'dica',
        'ajuda neste treino',
        'o que eu faco',
        'oq eu faco',
        'como responder',
        'estou em duvida',
        'to em duvida',
        'parece golpe',
        'e golpe',
        'sera golpe',
        'verdade ou golpe',
        'sinal',
        'perigo'
      )
    ) {
      const sinaisUnicos = Array.from(
        new Map(
          Object.values(cenarioAtual.nodes)
            .flatMap(n => n.riskSignals || [])
            .map(s => [s.id, s] as const)
        ).values()
      );
      const sinais = sinaisUnicos
        .slice(0, 2)
        .map(s => `• ${s.title}`)
        .join('\n');
      return {
        origem: 'offline',
        text:
          `Fique atento aos sinais deste cenário (${cenarioAtual.title}):\n` +
          (sinais ? `${sinais}\n\n` : '') +
          `Dica de ouro: ${cenarioAtual.summary.goldenRule}`,
        sugestoes: [
          'Quais são os outros sinais de golpe?',
          'Acho que caí em um golpe',
          'Como verificar pelo canal oficial?'
        ]
      };
    }

    // 3. Falso familiar / novo número / Pix urgente
    if (
      this.has(
        text,
        'novo numero',
        'trocou de numero',
        'meu filho pedindo',
        'minha filha pedindo',
        'meu neto pedindo',
        'parente pedindo dinheiro',
        'falso familiar',
        'pix urgente',
        'celular quebrou',
        'pediu dinheiro no whatsapp',
        'mecanico',
        'guincho'
      )
    ) {
      return {
        origem: 'offline',
        cenarioRecomendadoId: 'falso-familiar-novo-numero',
        text:
          'Desconfie sempre! Esse é o golpe do Falso Familiar. Nunca faça Pix para um número novo só por mensagem.\n' +
          'Antes de transferir qualquer valor, ligue para o número antigo gravado na sua agenda ou peça uma chamada de vídeo.',
        sugestoes: [
          'Como funciona o Pix seguro?',
          'Como proteger meu WhatsApp?',
          'Acho que caí em um golpe'
        ]
      };
    }

    // 4. SMS ou link de banco / compra não reconhecida
    if (
      this.has(
        text,
        'link',
        'sms',
        'compra que nao fiz',
        'nao comprei',
        'aviso do banco',
        'fatura',
        'smart tv',
        'boleto',
        'xyz',
        'site falso',
        'mensagem do banco'
      )
    ) {
      return {
        origem: 'offline',
        cenarioRecomendadoId: 'falso-aviso-banco-link',
        text:
          'Bancos de verdade não mandam links por SMS para cancelar compras. Sites terminados em ".xyz" ou endereços parecidos com o do banco são armadilhas.\n' +
          'Apague a mensagem sem clicar e confira tudo direto no aplicativo oficial do banco ou indo até a agência.',
        sugestoes: [
          'Recebi ligação de um 0800',
          'Acho que caí em um golpe',
          'Como verificar pelo canal oficial?'
        ]
      };
    }

    // 5. Falsa Central 0800 / Pix de blindagem / conta cofre
    if (
      this.has(
        text,
        '0800',
        'central de seguranca',
        'ligacao do banco',
        'ligaram do banco',
        'atendente do banco',
        'pix de blindagem',
        'conta cofre',
        'conta segura',
        'pediu senha por telefone',
        'pediram minha senha',
        'pediu codigo'
      )
    ) {
      return {
        origem: 'offline',
        cenarioRecomendadoId: 'falsa-central-0800',
        text:
          'Cuidado! Golpistas compram números 0800 falsos e inventam termos como "Pix de blindagem" ou "conta cofre".\n' +
          'Nenhum banco pede sua senha, token ou transferência de teste por telefone. Desligue na hora e ligue apenas no telefone que está impresso atrás do seu cartão físico.',
        sugestoes: [
          'E se falarem de motoboy buscar cartão?',
          'Como funciona o Pix seguro?',
          'Acho que caí em um golpe'
        ]
      };
    }

    // 6. INSS / Prova de vida / Gov.br
    if (
      this.has(
        text,
        'inss',
        'prova de vida',
        'aposentadoria',
        'beneficio',
        'gov br',
        'gov.br',
        'biometria',
        'selfie pro inss'
      )
    ) {
      return {
        origem: 'offline',
        cenarioRecomendadoId: 'falsa-prova-vida-inss',
        text:
          'O INSS não suspende aposentadoria por SMS nem envia links para tirar foto do rosto.\n' +
          'Se quiser conferir sua situação com segurança, ligue gratuitamente para o telefone 135 ou abra o aplicativo oficial Meu INSS.',
        sugestoes: [
          'Recebi uma mensagem suspeita',
          'Como usar este aplicativo?',
          'Acho que caí em um golpe'
        ]
      };
    }

    // 7. Falso Motoboy / cartão cortado ao meio
    if (
      this.has(
        text,
        'motoboy',
        'entregador buscar cartao',
        'cortar o cartao',
        'cartao cortado',
        'envelope',
        'pericia'
      )
    ) {
      return {
        origem: 'offline',
        cenarioRecomendadoId: 'golpe-falso-motoboy',
        text:
          'Banco nenhum manda motoboy buscar cartão na sua casa — nem cortado ao meio!\n' +
          'Mesmo cortando o plástico, o chip continua funcionando e o golpista usa junto com a senha. Desligue e não abra o portão.',
        sugestoes: [
          'Recebi entrega surpresa com taxa',
          'Acho que caí em um golpe',
          'Como verificar pelo canal oficial?'
        ]
      };
    }

    // 8. Presente surpresa / taxa na maquininha / selfie no portão
    if (
      this.has(
        text,
        'presente',
        'cesta',
        'flores',
        'taxa de entrega',
        'maquininha',
        'frete',
        'selfie',
        'foto do rosto'
      )
    ) {
      return {
        origem: 'offline',
        cenarioRecomendadoId: 'golpe-presente-taxa-entrega',
        text:
          'Presente de verdade não cobra taxa de entrega na maquininha nem exige foto do seu rosto segurando documento.\n' +
          'Golpistas trocam o valor no visor da maquininha ou usam sua foto para abrir contas no seu nome. Recuse a entrega e mande voltar.',
        sugestoes: [
          'Como funciona o Pix seguro?',
          'Como usar este aplicativo?',
          'Acho que caí em um golpe'
        ]
      };
    }

    // 9. Pix seguro / MED
    if (this.has(text, 'pix seguro', 'med', 'mecanismo especial', 'como funciona o pix', 'pix')) {
      return {
        origem: 'offline',
        text:
          'Para usar o Pix com tranquilidade:\n' +
          '• Antes de enviar, confira sempre o nome completo de quem vai receber.\n' +
          '• Se um familiar pedir urgente por número novo, ligue no número antigo antes.\n' +
          '• Reduza o limite diário e noturno do Pix dentro do aplicativo do seu banco.\n' +
          '• Em caso de golpe, peça ao seu banco o MED (Mecanismo Especial de Devolução) o quanto antes.',
        sugestoes: [
          'Recebi pedido de Pix de familiar',
          'Como proteger meu WhatsApp?',
          'Como usar este aplicativo?'
        ]
      };
    }

    // 10. WhatsApp clonado / duas etapas / senhas
    if (
      this.has(
        text,
        'whatsapp',
        'clonado',
        'duas etapas',
        'confirmacao em duas etapas',
        'codigo de 6 digitos',
        'senha segura',
        'senhas',
        'criar senha',
        'senha forte',
        'dicas de senha',
        'trocar senha'
      )
    ) {
      return {
        origem: 'offline',
        text:
          'Para blindar seu WhatsApp e suas contas:\n' +
          '• Nunca passe códigos de 6 dígitos que chegam por SMS para ninguém.\n' +
          '• No WhatsApp, vá em Configurações → Conta → Confirmação em duas etapas e crie um PIN de 6 números.\n' +
          '• Não use a mesma senha de banco em sites desconhecidos nem datas de nascimento.',
        sugestoes: [
          'Como funciona o Pix seguro?',
          'Recebi uma mensagem suspeita',
          'Como usar este aplicativo?'
        ]
      };
    }

    // 11. Dúvidas sobre como usar o app (código familiar, voz, instalar offline)
    if (
      this.has(
        text,
        'como usar',
        'usar este aplicativo',
        'usar o aplicativo',
        'usar o app',
        'como mexer',
        'como funciona o app',
        'como funciona este aplicativo',
        'como funciona',
        'codigo da familia',
        'codigo familiar',
        'familiar',
        'velocidade',
        'voz',
        'audio',
        'instalar',
        'offline',
        'sem internet',
        'certificado'
      )
    ) {
      return {
        origem: 'offline',
        text:
          'É bem simples usar o aplicativo:\n' +
          '• Treinar sem risco: na tela inicial, toque em qualquer cenário (WhatsApp, SMS, site ou ligação) e responda tocando nas opções, digitando ou falando no microfone — nada cobra dinheiro real.\n' +
          '• Texto e voz: na barra escura no topo, use "Texto" (aumentar letra), "Contraste", "Voz" (velocidade e tipo de voz) e toque em "Ouvir" sempre que quiser escutar uma mensagem.\n' +
          '• Acompanhamento: veja seu progresso e certificado na tela inicial, e passe o código FAM-XXXX-XXXX para um familiar acompanhar seus treinos.\n' +
          '• Verificar links e arquivos: cole qualquer link suspeito aqui no assistente ou toque no clipe (📎) para enviar um print ou PDF e eu ajudar a analisar.\n' +
          '• Usar offline: toque em "Instalar App" na faixa verde do topo para salvar na tela inicial do celular.',
        sugestoes: [
          'Recebi uma mensagem suspeita',
          'Como funciona o Pix seguro?',
          'Como proteger meu WhatsApp?'
        ]
      };
    }

    // 12. Verificar pelo canal oficial / mensagem suspeita genérica
    if (
      this.has(
        text,
        'mensagem suspeita',
        'recebi uma mensagem',
        'como saber se e golpe',
        'saber se e golpe',
        'sinais de golpe',
        'identificar golpe',
        'canal oficial',
        'como verificar',
        'o que fazer',
        'desconfiar'
      )
    ) {
      return {
        origem: 'offline',
        text:
          'Sempre que receber algo estranho ou com muita pressa, use a regra dos 4 passos:\n' +
          '1) PARE: não clique nem transfira no susto.\n' +
          '2) DESCONFIE: golpistas usam medo, pressa e prêmios.\n' +
          '3) VERIFIQUE PELO CANAL OFICIAL: ligue no número antigo do parente, no telefone atrás do cartão do banco ou no 135 (INSS).\n' +
          'Me conte o que dizia a mensagem para eu ajudar você a analisar!',
        sugestoes: [
          'Falso familiar pedindo Pix',
          'Link ou SMS de compra no banco',
          'Ligação de 0800 ou motoboy',
          'Mensagem sobre Prova de Vida do INSS'
        ]
      };
    }

    // 13. Saudações e agradecimentos
    if (this.has(text, 'oi', 'ola', 'bom dia', 'boa tarde', 'boa noite', 'tudo bem')) {
      return {
        origem: 'offline',
        text: 'Olá! Tudo bem com você? Me conte sua dúvida: recebeu alguma mensagem suspeita, precisa de ajuda com um treino ou quer saber como usar o aplicativo?',
        sugestoes: SUGESTOES_PADRAO
      };
    }

    if (this.has(text, 'obrigado', 'obrigada', 'valeu', 'ajudou', 'entendi')) {
      return {
        origem: 'offline',
        text: 'De nada! Fico muito feliz em ajudar. Sempre que pintar qualquer dúvida ou mensagem estranha, é só me chamar aqui.',
        sugestoes: [
          'Recebi uma mensagem suspeita',
          'Como funciona o Pix seguro?',
          'Como proteger meu WhatsApp?'
        ]
      };
    }

    // 13B. Anexo de imagem/PDF/outro sem IA online ou sem texto reconhecido
    if (anexo && (anexo.categoria === 'imagem' || anexo.categoria === 'pdf' || anexo.categoria === 'outro')) {
      return {
        origem: 'offline',
        ehFallback: true,
        text:
          `Recebi o arquivo "${anexo.nome}". No momento, sem conexão com a internet, não consigo ler o que está dentro de imagens ou PDFs.\n` +
          'Para eu te ajudar agora mesmo: copie ou digite o texto/link que aparece nesse arquivo, ou confira estes 3 sinais de alerta:\n' +
          '• Tem pedido de dinheiro/Pix urgente ou ameaça de bloqueio?\n' +
          '• O remetente ou site parece estranho/diferente do oficial?\n' +
          '• Estão pedindo senha, código de SMS ou foto do documento?',
        sugestoes: [
          'Quero verificar um link',
          'Como saber se é golpe?',
          'Acho que caí em um golpe'
        ]
      };
    }

    // 14. Fallback acolhedor offline
    return {
      origem: 'offline',
      ehFallback: true,
      text:
        'Entendi! Para eu te orientar direitinho: essa dúvida é sobre uma mensagem no WhatsApp, um link por SMS, uma ligação de banco/INSS, alguém no portão ou sobre como usar o aplicativo?\n' +
        'Na dúvida, lembre sempre: PARE, DESCONFIE e confirme pelo canal oficial (app do banco, número atrás do cartão ou número antigo do familiar).',
      sugestoes: [
        'Mensagem suspeita no WhatsApp/SMS',
        'Ligação de banco ou motoboy',
        'Acho que caí em um golpe',
        'Como usar este aplicativo?'
      ]
    };
  }

  public async responder(
    userMessage: string,
    historico: MensagemAssistente[],
    cenarioAtual?: Scenario | null,
    anexo?: AnexoAssistente | null
  ): Promise<RespostaAssistente> {
    const offline = this.responderOffline(userMessage, cenarioAtual, anexo);

    const apiKey = aiScammerService.getApiKey();
    const online = typeof navigator === 'undefined' ? true : navigator.onLine;

    // Se a IA estiver habilitada, configurada e online, usa como reforço conversacional
    if (aiScammerService.isAiEnabled() && apiKey && online) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;
        const hist = historico
          .slice(-6)
          .map(m => `${m.sender === 'user' ? 'Participante' : 'Assistente'}: ${m.text}`)
          .join('\n');

        let referenciaVerificada = '';
        if (offline.analiseLink) {
          const a = offline.analiseLink;
          referenciaVerificada =
            `\nANÁLISE DETERMINÍSTICA DO LINK (NÃO contrarie este veredito de risco):\n` +
            `- URL analisada: ${a.urlOriginal}\n` +
            `- Domínio: ${a.dominio}\n` +
            `- Classificação: ${a.rotulo} (${a.nivel})\n` +
            `- Motivos detectados:\n${a.motivos.map(m => `  • ${m}`).join('\n')}\n` +
            `- Explique isso de forma clara, simples e acolhedora para o usuário.\n`;
        } else if (!offline.ehFallback) {
          referenciaVerificada = `\nREFERÊNCIA VERIFICADA (use estes fatos reais na resposta, adaptando de forma acolhedora e direta):\n${offline.text}\n`;
        }

        const contextoAnexo = anexo
          ? anexo.base64Data
            ? `\nANEXO ENVIADO PELO USUÁRIO: "${anexo.nome}" (${anexo.categoria}). Analise o conteúdo visual/documento anexado procurando sinais de golpe (remetente falso, link suspeito, urgência, cobrança falsa, boleto/Pix adulterado, erros de escrita) e oriente com clareza, sem pedir dados pessoais reais.\n`
            : anexo.conteudoTexto
              ? `\nCONTEÚDO DO ARQUIVO ENVIADO ("${anexo.nome}"):\n"""\n${anexo.conteudoTexto.slice(0, 2000)}\n"""\n`
              : `\nO usuário anexou o arquivo "${anexo.nome}" (${anexo.tamanhoTexto}).\n`
          : '';

        const prompt = `
Você é o Assistente de Conversação acolhedor de uma plataforma educativa de Segurança Digital (IFMT).
Ajude a pessoa com linguagem simples, clara, paciente e sem jargões técnicos.

COMO ESTE APLICATIVO FUNCIONA (fatos reais):
- Tela inicial com 6 cenários práticos simulados (WhatsApp, SMS, site e ligação falsa) para treinar sem nenhum risco real.
- Durante o treino, a pessoa responde tocando nas opções prontas, digitando ou falando no microfone.
- Barra superior de acessibilidade com os botões "Texto" (tamanho da letra), "Contraste" (alto contraste) e "Voz" (leitura automática, velocidade 0.8x/1x/1.2x e escolha da voz), além do botão "Ouvir" nas mensagens.
- Painel de Evolução e Certificado, além do Código da Família (FAM-XXXX-XXXX) na tela inicial para vincular um familiar/cuidador.
- Aqui no Assistente, a pessoa também pode colar links suspeitos para verificação de segurança ou anexar prints, PDFs e arquivos pelo botão de clipe (📎).
- Faixa superior "Instalar App" para instalar no celular (PWA) e treinar mesmo offline.

REGRAS:
- Responda diretamente e de forma prática à pergunta exata do usuário (nunca dê uma saudação genérica quando a pessoa fizer uma pergunta objetiva como "Como usar este aplicativo?").
- Escreva 2 a 5 frases curtas ou tópicos curtos com "•" em Português do Brasil.
- NUNCA peça CPF, senhas, códigos SMS ou dados bancários reais.
- Se a pessoa estiver em dúvida sobre golpe, oriente a parar, desconfiar e confirmar pelo canal oficial.
- Se a pessoa já caiu em um golpe real, oriente ligar atrás do cartão físico, pedir o MED no banco, trocar senhas e fazer B.O.
${cenarioAtual ? `- O usuário está dentro do cenário: "${cenarioAtual.title}". Regra de ouro: "${cenarioAtual.summary.goldenRule}". Dê dicas educativas sem jogar no lugar dele.` : ''}
${referenciaVerificada}${contextoAnexo}
HISTÓRICO:
${hist}

PERGUNTA ATUAL DO USUÁRIO:
"${userMessage}"

Responda APENAS em JSON válido:
{
  "text": "sua resposta clara e acolhedora",
  "sugestoes": ["sugestão curta 1", "sugestão curta 2", "sugestão curta 3"]
}
`;

        const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
          { text: prompt }
        ];
        if (anexo?.base64Data && (anexo.categoria === 'imagem' || anexo.categoria === 'pdf')) {
          parts.push({
            inlineData: {
              mimeType: anexo.tipoMime,
              data: anexo.base64Data
            }
          });
        }

        const controller = new AbortController();
        const timeoutMs = anexo?.base64Data ? 15000 : 8000;
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: { temperature: 0.4, responseMimeType: 'application/json' }
          }),
          signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.text) {
              return {
                origem: 'ia',
                text: String(parsed.text).trim(),
                analiseLink: offline.analiseLink,
                cenarioRecomendadoId: offline.cenarioRecomendadoId,
                sugestoes: Array.isArray(parsed.sugestoes) && parsed.sugestoes.length > 0
                  ? parsed.sugestoes.slice(0, 3).map((s: any) => String(s))
                  : offline.sugestoes
              };
            }
          }
        }
      } catch {
        // Fallback transparente para o motor offline
      }
    }

    return offline;
  }
}

export const assistenteConversaService = new AssistenteConversaService();
