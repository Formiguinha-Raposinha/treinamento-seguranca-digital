export type NivelRiscoLink = 'alto_risco' | 'suspeito' | 'baixo_risco';

export interface AnaliseLink {
  urlOriginal: string;
  dominio: string;
  protocolo: 'https' | 'http' | 'desconhecido';
  nivel: NivelRiscoLink;
  rotulo: string;
  resumo: string;
  motivos: string[];
  dica: string;
  cenarioRecomendadoId?: string;
}

const DOMINIOS_OFICIAIS: readonly string[] = [
  // Bancos e instituições financeiras
  'bb.com.br',
  'caixa.gov.br',
  'itau.com.br',
  'bradesco.com.br',
  'santander.com.br',
  'nubank.com.br',
  'inter.co',
  'bancointer.com.br',
  'sicoob.com.br',
  'sicredi.com.br',
  'c6bank.com.br',
  'btgpactual.com',
  'pagbank.com.br',
  'pagseguro.uol.com.br',
  'mercadopago.com.br',
  'picpay.com',
  // Governo e serviços públicos
  'gov.br',
  'bcb.gov.br',
  'correios.com.br',
  'ifmt.edu.br',
  'tse.jus.br',
  'stf.jus.br',
  // Grandes plataformas
  'whatsapp.com',
  'google.com',
  'google.com.br',
  'youtube.com',
  'microsoft.com',
  'apple.com',
  'mercadolivre.com.br',
  'amazon.com.br',
  'magazineluiza.com.br'
];

const TLDS_ALTO_RISCO: readonly string[] = [
  '.xyz',
  '.top',
  '.click',
  '.site',
  '.online',
  '.shop',
  '.buzz',
  '.club',
  '.icu',
  '.vip',
  '.work',
  '.live',
  '.tk',
  '.ml',
  '.ga',
  '.cf',
  '.gq',
  '.pw',
  '.loan',
  '.win',
  '.bid',
  '.cfd',
  '.sbs'
];

const ENCURTADORES: readonly string[] = [
  'bit.ly',
  'tinyurl.com',
  't.co',
  'cutt.ly',
  'is.gd',
  'rb.gy',
  'shorturl.at',
  'encurtador.com.br',
  'rebrand.ly',
  'ow.ly',
  'goo.gl'
];

const MARCAS_VISADAS: readonly { termos: string[]; nome: string; tipo: 'inss' | 'banco' | 'outro' }[] = [
  { termos: ['inss', 'meu-inss', 'meuinss'], nome: 'INSS', tipo: 'inss' },
  { termos: ['govbr', 'gov-br', 'gov.br'], nome: 'Gov.br', tipo: 'inss' },
  { termos: ['receita', 'receitafederal'], nome: 'Receita Federal', tipo: 'inss' },
  { termos: ['itau'], nome: 'Itaú', tipo: 'banco' },
  { termos: ['bradesco'], nome: 'Bradesco', tipo: 'banco' },
  { termos: ['santander'], nome: 'Santander', tipo: 'banco' },
  { termos: ['caixa', 'caixatem'], nome: 'Caixa', tipo: 'banco' },
  { termos: ['nubank'], nome: 'Nubank', tipo: 'banco' },
  { termos: ['bancodobrasil', 'banco-do-brasil', 'bb-', '-bb'], nome: 'Banco do Brasil', tipo: 'banco' },
  { termos: ['sicoob'], nome: 'Sicoob', tipo: 'banco' },
  { termos: ['sicredi'], nome: 'Sicredi', tipo: 'banco' },
  { termos: ['mercadopago'], nome: 'Mercado Pago', tipo: 'banco' },
  { termos: ['picpay'], nome: 'PicPay', tipo: 'banco' },
  { termos: ['pix'], nome: 'Pix', tipo: 'banco' },
  { termos: ['correios'], nome: 'Correios', tipo: 'outro' },
  { termos: ['serasa'], nome: 'Serasa', tipo: 'outro' },
  { termos: ['detran'], nome: 'Detran', tipo: 'outro' },
  { termos: ['whatsapp'], nome: 'WhatsApp', tipo: 'outro' },
  { termos: ['mercadolivre'], nome: 'Mercado Livre', tipo: 'outro' },
  { termos: ['amazon'], nome: 'Amazon', tipo: 'outro' },
  { termos: ['magalu', 'magazineluiza'], nome: 'Magazine Luiza', tipo: 'outro' }
];

const TERMOS_URGENCIA_PHISHING: readonly string[] = [
  'bloqueio',
  'desbloqueio',
  'cancelar-compra',
  'estorno',
  'prova-de-vida',
  'prova_de_vida',
  'atualizar-cadastro',
  'recadastramento',
  'resgate',
  'premio',
  'pix-premiado',
  'indenizacao',
  'taxa-entrega',
  'liberacao',
  'validar-senha',
  'conta-bloqueada',
  'alerta-fraude',
  'meu-inss',
  'govbr'
];

const EXTENSOES_ARQUIVO_PERIGOSO: readonly string[] = [
  '.apk',
  '.exe',
  '.bat',
  '.scr',
  '.msi',
  '.zip',
  '.rar'
];

const TLDS_EXTRAIR_PATTERN =
  'com\\.br|gov\\.br|edu\\.br|jus\\.br|org\\.br|net\\.br|com|org|net|xyz|top|site|online|click|shop|info|io|me|ly|co|app|live|vip|club|icu|buzz|tk|ml|ga|cf|gq|cfd|sbs';

const LINK_REGEX = new RegExp(
  `((?:https?:\\/\\/|www\\.)[^\\s<>"'\`]+|\\b[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\\.[a-z0-9-]+)*\\.(?:${TLDS_EXTRAIR_PATTERN})(?:\\/[^\\s<>"'\`]*)?)`,
  'gi'
);

const IPV4_REGEX = /^(?:\d{1,3}\.){3}\d{1,3}$/;

export function extrairLinks(texto: string): string[] {
  if (!texto) return [];
  const encontrados = new Set<string>();
  const matches = texto.match(LINK_REGEX) || [];

  for (const bruto of matches) {
    const limpo = bruto.replace(/[.,;:!?)"'\]]+$/g, '').trim();
    if (limpo && limpo.includes('.')) {
      encontrados.add(limpo);
    }
  }

  return Array.from(encontrados);
}

function ehDominioOficial(host: string, urlBruta: string): boolean {
  if (!host) return false;
  if (urlBruta.includes('@')) return false;
  if (host.includes('xn--')) return false;
  if (IPV4_REGEX.test(host)) return false;

  return DOMINIOS_OFICIAIS.some(
    oficial => host === oficial || host.endsWith(`.${oficial}`)
  );
}

export function analisarLink(urlBruta: string): AnaliseLink {
  const urlLimpa = urlBruta.trim();
  const temHttpExplicito = /^http:\/\//i.test(urlLimpa);
  const temHttpsExplicito = /^https:\/\//i.test(urlLimpa);
  const protocolo: AnaliseLink['protocolo'] = temHttpsExplicito
    ? 'https'
    : temHttpExplicito
      ? 'http'
      : 'desconhecido';

  const urlParaParse = /^https?:\/\//i.test(urlLimpa) ? urlLimpa : `https://${urlLimpa}`;

  let parsed: URL | null = null;
  try {
    parsed = new URL(urlParaParse);
  } catch {
    parsed = null;
  }

  const host = (parsed?.hostname || urlLimpa.split('/')[0] || '').toLowerCase();
  const pathname = (parsed?.pathname || '').toLowerCase();
  const fullLower = `${host}${pathname}${parsed?.search || ''}`.toLowerCase();
  const oficial = ehDominioOficial(host, urlLimpa);

  let score = 0;
  const motivos: string[] = [];
  let cenarioRecomendadoId: string | undefined;

  // 1. Extensão perigosa de arquivo executável/compactado no caminho
  const extPerigosa = EXTENSOES_ARQUIVO_PERIGOSO.find(ext => pathname.endsWith(ext));
  if (extPerigosa) {
    score += 70;
    motivos.push(`O link aponta para um arquivo "${extPerigosa}", que pode instalar vírus ou aplicativos espiões no celular.`);
  }

  // 2. Truque do "@" na URL para disfarçar o verdadeiro destino
  if (urlLimpa.includes('@')) {
    score += 70;
    motivos.push('Contém "@" no endereço, uma técnica usada por golpistas para esconder o site verdadeiro.');
  }

  // 3. Endereço IP numérico direto em vez de domínio oficial
  if (IPV4_REGEX.test(host)) {
    score += 65;
    motivos.push('Usa um endereço numérico (IP) em vez do nome oficial de uma empresa ou órgão público.');
  }

  // 4. Domínio punycode (caracteres parecidos para imitar letras normais)
  if (host.includes('xn--')) {
    score += 60;
    motivos.push('O domínio usa caracteres especiais ocultos ("xn--") para tentar imitar visualmente um site verdadeiro.');
  }

  // 5. Imitação de marca / banco / governo fora do domínio oficial
  if (!oficial) {
    const marcaImitada = MARCAS_VISADAS.find(m =>
      m.termos.some(t => fullLower.includes(t))
    );
    if (marcaImitada) {
      score += 60;
      motivos.push(
        `Cita "${marcaImitada.nome}", mas o endereço "${host}" não pertence ao site oficial dessa instituição.`
      );
      if (marcaImitada.tipo === 'inss') {
        cenarioRecomendadoId = 'falsa-prova-vida-inss';
      } else if (marcaImitada.tipo === 'banco') {
        cenarioRecomendadoId = 'falso-aviso-banco-link';
      }
    }
  }

  // 6. Terminação (TLD) muito associada a golpes
  const tldRisco = TLDS_ALTO_RISCO.find(tld => host.endsWith(tld));
  if (tldRisco) {
    score += 50;
    motivos.push(`Termina em "${tldRisco}", uma terminação barata muito usada em páginas falsas e mensagens de golpe.`);
  }

  // 7. Palavras de urgência/phishing em domínio não oficial
  if (!oficial) {
    const termoUrgencia = TERMOS_URGENCIA_PHISHING.find(termo => fullLower.includes(termo));
    if (termoUrgencia) {
      score += 45;
      motivos.push(`Usa palavras de pressão ou isca ("${termoUrgencia}") em um site não oficial.`);
      if (!cenarioRecomendadoId) {
        if (termoUrgencia.includes('inss') || termoUrgencia.includes('prova') || termoUrgencia.includes('gov')) {
          cenarioRecomendadoId = 'falsa-prova-vida-inss';
        } else {
          cenarioRecomendadoId = 'falso-aviso-banco-link';
        }
      }
    }
  }

  // 8. Encurtador de link que esconde o destino final
  if (ENCURTADORES.some(enc => host === enc || host.endsWith(`.${enc}`))) {
    score += 35;
    motivos.push('É um link encurtado — ele esconde para qual site você será levado antes de clicar.');
  }

  // 9. Protocolo HTTP inseguro explícito
  if (protocolo === 'http') {
    score += 25;
    motivos.push('Usa "http://" sem cadeado de segurança (HTTPS), deixando dados vulneráveis.');
  }

  // 10. Muitos hifens ou subdomínios em endereço não oficial
  if (!oficial && host) {
    const hifens = (host.match(/-/g) || []).length;
    const labels = host.split('.').filter(Boolean).length;
    if (hifens >= 3 || labels >= 4) {
      score += 25;
      motivos.push('O endereço tem muitos subdomínios ou traços, comum em páginas criadas para confundir.');
    }
  }

  if (score >= 50) {
    return {
      urlOriginal: urlLimpa,
      dominio: host || urlLimpa,
      protocolo,
      nivel: 'alto_risco',
      rotulo: 'Alto risco — provável golpe',
      resumo: 'Não clique neste link! Ele apresenta sinais claros de página falsa ou tentativa de golpe.',
      motivos,
      dica: 'Apague a mensagem sem clicar. Para conferir qualquer aviso de banco, benefício ou compra, abra você mesmo o aplicativo oficial ou ligue no telefone atrás do cartão.',
      cenarioRecomendadoId: cenarioRecomendadoId || 'falso-aviso-banco-link'
    };
  }

  if (oficial && score === 0) {
    return {
      urlOriginal: urlLimpa,
      dominio: host,
      protocolo,
      nivel: 'baixo_risco',
      rotulo: 'Domínio oficial conhecido',
      resumo: `O endereço principal (${host}) corresponde a um domínio oficial conhecido.`,
      motivos: [
        `O domínio "${host}" faz parte da lista de endereços oficiais conhecidos.`,
        'Mesmo assim, nunca digite senhas, códigos ou faça Pix a partir de mensagens inesperadas — prefira abrir o aplicativo oficial por conta própria.'
      ],
      dica: 'Se a mensagem veio com muita pressa ou ameaça de bloqueio, desconfie mesmo assim e entre direto pelo aplicativo instalado no seu celular.'
    };
  }

  if (motivos.length === 0) {
    motivos.push(
      `O domínio "${host || urlLimpa}" não está na lista de bancos, órgãos públicos ou plataformas oficiais verificadas.`
    );
  }

  return {
    urlOriginal: urlLimpa,
    dominio: host || urlLimpa,
    protocolo,
    nivel: 'suspeito',
    rotulo: 'Atenção — link suspeito ou não verificado',
    resumo: 'Tenha cautela: não foi possível confirmar que este endereço seja oficial.',
    motivos,
    dica: 'Evite clicar ou digitar dados pessoais, CPF, senha ou código SMS nessa página. Confirme antes pelo canal oficial da empresa ou com um familiar.',
    cenarioRecomendadoId
  };
}

export function analisarLinksNoTexto(texto: string): AnaliseLink | null {
  const links = extrairLinks(texto);
  if (links.length === 0) return null;

  const prioridades: Record<NivelRiscoLink, number> = {
    alto_risco: 3,
    suspeito: 2,
    baixo_risco: 1
  };

  let piorAnalise: AnaliseLink | null = null;
  for (const link of links.slice(0, 3)) {
    const analise = analisarLink(link);
    if (!piorAnalise || prioridades[analise.nivel] > prioridades[piorAnalise.nivel]) {
      piorAnalise = analise;
    }
  }

  return piorAnalise;
}
