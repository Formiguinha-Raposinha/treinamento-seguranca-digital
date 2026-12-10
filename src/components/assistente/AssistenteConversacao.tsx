import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  X,
  Send,
  Volume2,
  Mic,
  MicOff,
  ShieldCheck,
  RotateCcw,
  Play,
  Sparkles,
  Loader2,
  Paperclip,
  FileText,
  Image as ImageIcon,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Link2
} from 'lucide-react';
import { Scenario } from '../../types/cenario';
import { availableScenarios } from '../../data/scenarios';
import { audioService } from '../../services/audioService';
import {
  assistenteConversaService,
  AnexoAssistente,
  MensagemAssistente
} from '../../services/assistenteConversaService';

interface AssistenteConversacaoProps {
  isOpen: boolean;
  onClose: () => void;
  cenarioAtual?: Scenario | null;
  onStartScenario?: (scenario: Scenario) => void;
  highContrast: boolean;
  fontSizeLevel: number;
}

export const AssistenteConversacao: React.FC<AssistenteConversacaoProps> = ({
  isOpen,
  onClose,
  cenarioAtual = null,
  onStartScenario,
  highContrast,
  fontSizeLevel
}) => {
  const [mensagens, setMensagens] = useState<MensagemAssistente[]>(() => [
    assistenteConversaService.gerarBoasVindas(cenarioAtual)
  ]);
  const [inputText, setInputText] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [pensando, setPensando] = useState(false);
  const [micAviso, setMicAviso] = useState<string | null>(null);
  const [anexoPendente, setAnexoPendente] = useState<AnexoAssistente | null>(null);

  const fimRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const interimTextRef = useRef('');
  const shouldKeepListeningRef = useRef(false);
  const ignoreResultsRef = useRef(false);
  const ultimoCenarioIdRef = useRef<string | null>(cenarioAtual?.id ?? null);

  const fontSizeClasses = [
    'text-sm sm:text-base',
    'text-base sm:text-lg',
    'text-lg sm:text-xl'
  ][fontSizeLevel] || 'text-sm sm:text-base';

  // Atualiza mensagem de boas-vindas se mudar o cenário aberto
  useEffect(() => {
    const novoId = cenarioAtual?.id ?? null;
    if (novoId !== ultimoCenarioIdRef.current) {
      ultimoCenarioIdRef.current = novoId;
      setMensagens([assistenteConversaService.gerarBoasVindas(cenarioAtual)]);
    }
  }, [cenarioAtual]);

  useEffect(() => {
    if (isOpen) {
      fimRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [mensagens, pensando, isOpen]);

  // Limpa microfone ao fechar ou desmontar
  useEffect(() => {
    if (!isOpen) {
      stopListening(false);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      shouldKeepListeningRef.current = false;
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignora
      }
    };
  }, []);

  const commitInterimText = () => {
    const t = interimTextRef.current.trim();
    if (t) {
      setInputText(prev => (prev ? `${prev} ${t}` : t));
    }
    interimTextRef.current = '';
    setInterimText('');
  };

  const stopListening = (preserveInterim = true) => {
    shouldKeepListeningRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }

    if (preserveInterim) {
      commitInterimText();
    } else {
      ignoreResultsRef.current = true;
      interimTextRef.current = '';
      setInterimText('');
    }

    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      try {
        if (preserveInterim) rec.stop();
        else rec.abort();
      } catch {
        // Ignora
      }
    }
    setIsListening(false);
  };

  const startRecognitionSession = () => {
    const SpeechRecognitionClass =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionClass) {
      shouldKeepListeningRef.current = false;
      setIsListening(false);
      setMicAviso('Seu navegador não suporta voz aqui. Use Google Chrome ou digite sua pergunta.');
      return;
    }

    try {
      const recognition = new SpeechRecognitionClass();
      recognition.lang = 'pt-BR';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      ignoreResultsRef.current = false;

      recognition.onstart = () => {
        setIsListening(true);
        setMicAviso(null);
      };

      recognition.onresult = (event: any) => {
        if (ignoreResultsRef.current) return;
        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) final += transcript;
          else interim += transcript;
        }

        if (final) {
          const finalTrim = final.trim();
          if (finalTrim) {
            setInputText(prev => (prev ? `${prev} ${finalTrim}` : finalTrim));
          }
          interimTextRef.current = '';
          setInterimText('');
        }

        if (interim) {
          const interimTrim = interim.trim();
          interimTextRef.current = interimTrim;
          setInterimText(interimTrim);
        } else if (!final) {
          interimTextRef.current = '';
          setInterimText('');
        }
      };

      recognition.onerror = (event: any) => {
        if (event.error === 'no-speech' && shouldKeepListeningRef.current) return;
        if (event.error === 'aborted') return;
        shouldKeepListeningRef.current = false;
        setIsListening(false);
        interimTextRef.current = '';
        setInterimText('');
        setMicAviso(
          event.error === 'not-allowed'
            ? 'Permita o microfone no navegador para falar.'
            : 'Não foi possível captar a voz agora. Você pode digitar sua pergunta.'
        );
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        if (!ignoreResultsRef.current) commitInterimText();
        if (shouldKeepListeningRef.current) {
          if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
          restartTimerRef.current = setTimeout(() => {
            if (shouldKeepListeningRef.current) startRecognitionSession();
          }, 150);
        } else {
          setIsListening(false);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      shouldKeepListeningRef.current = false;
      setIsListening(false);
      setMicAviso('Não foi possível ligar o microfone agora. Digite sua pergunta.');
    }
  };

  const toggleMic = () => {
    if (isListening || shouldKeepListeningRef.current) {
      stopListening(true);
      return;
    }
    audioService.stop();
    setMicAviso(null);
    shouldKeepListeningRef.current = true;
    startRecognitionSession();
  };

  const formatarTamanho = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const lerComoDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
      reader.readAsDataURL(file);
    });

  const redimensionarImagemParaDataUrl = (dataUrl: string): Promise<string> =>
    new Promise((resolve) => {
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 1280;
        let { width, height } = img;
        if (width <= maxDim && height <= maxDim) {
          resolve(dataUrl);
          return;
        }
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });

  const processarArquivo = async (file: File): Promise<AnexoAssistente | null> => {
    const nomeLower = file.name.toLowerCase();
    const tamanhoTexto = formatarTamanho(file.size);
    const extensoesPerigosas = ['.apk', '.exe', '.bat', '.cmd', '.msi', '.scr', '.vbs', '.com', '.pif'];

    if (extensoesPerigosas.some(ext => nomeLower.endsWith(ext))) {
      return {
        nome: file.name,
        tipoMime: file.type || 'application/octet-stream',
        tamanhoBytes: file.size,
        tamanhoTexto,
        categoria: 'suspeito'
      };
    }

    if (file.type.startsWith('image/')) {
      if (file.size > 10 * 1024 * 1024) {
        setMicAviso('A imagem passou de 10 MB. Escolha uma foto ou print menor.');
        return null;
      }
      const dataUrlOriginal = await lerComoDataUrl(file);
      const dataUrlOtimizada = await redimensionarImagemParaDataUrl(dataUrlOriginal);
      const [header, base64Data] = dataUrlOtimizada.split(',');
      const mimeMatch = header?.match(/^data:([^;]+);base64$/i);
      return {
        nome: file.name,
        tipoMime: mimeMatch?.[1] || file.type || 'image/jpeg',
        tamanhoBytes: file.size,
        tamanhoTexto,
        categoria: 'imagem',
        previewUrl: dataUrlOtimizada,
        base64Data
      };
    }

    if (file.type === 'application/pdf' || nomeLower.endsWith('.pdf')) {
      if (file.size > 5 * 1024 * 1024) {
        setMicAviso('O PDF passou de 5 MB. Envie um arquivo menor.');
        return null;
      }
      const dataUrl = await lerComoDataUrl(file);
      const base64Data = dataUrl.split(',')[1] || '';
      return {
        nome: file.name,
        tipoMime: 'application/pdf',
        tamanhoBytes: file.size,
        tamanhoTexto,
        categoria: 'pdf',
        base64Data
      };
    }

    if (
      file.type.startsWith('text/') ||
      nomeLower.endsWith('.txt') ||
      nomeLower.endsWith('.eml') ||
      nomeLower.endsWith('.csv')
    ) {
      if (file.size > 2 * 1024 * 1024) {
        setMicAviso('O arquivo de texto passou de 2 MB.');
        return null;
      }
      const conteudoTexto = (await file.text()).slice(0, 4000);
      return {
        nome: file.name,
        tipoMime: file.type || 'text/plain',
        tamanhoBytes: file.size,
        tamanhoTexto,
        categoria: 'texto',
        conteudoTexto
      };
    }

    if (file.size > 5 * 1024 * 1024) {
      setMicAviso('O arquivo passou de 5 MB.');
      return null;
    }

    return {
      nome: file.name,
      tipoMime: file.type || 'application/octet-stream',
      tamanhoBytes: file.size,
      tamanhoTexto,
      categoria: 'outro'
    };
  };

  const handleSelecionarArquivo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMicAviso(null);
    try {
      const processado = await processarArquivo(file);
      if (processado) {
        setAnexoPendente(processado);
      }
    } catch {
      setMicAviso('Não foi possível ler esse arquivo. Tente outro print ou formato.');
    } finally {
      e.target.value = '';
    }
  };

  const enviarPergunta = async (textoCru: string, anexoOverride?: AnexoAssistente | null) => {
    const anexoAtual = anexoOverride !== undefined ? anexoOverride : anexoPendente;
    const texto = textoCru.trim();
    if ((!texto && !anexoAtual) || pensando) return;

    const textoFinal = texto
      ? texto
      : anexoAtual?.categoria === 'imagem'
        ? 'Analise esta imagem/print que enviei.'
        : `Analise este arquivo que enviei: ${anexoAtual?.nome}`;

    stopListening(false);
    setInputText('');
    setInterimText('');
    setAnexoPendente(null);
    setMicAviso(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    const msgUsuario: MensagemAssistente = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text: textoFinal,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      anexo: anexoAtual
        ? {
            nome: anexoAtual.nome,
            categoria: anexoAtual.categoria,
            previewUrl: anexoAtual.previewUrl,
            tamanhoTexto: anexoAtual.tamanhoTexto
          }
        : undefined
    };

    const historicoAtual = [...mensagens, msgUsuario];
    setMensagens(historicoAtual);
    setPensando(true);

    const resposta = await assistenteConversaService.responder(
      textoFinal,
      historicoAtual,
      cenarioAtual,
      anexoAtual
    );

    const msgAssistente: MensagemAssistente = {
      id: `ast_${Date.now()}`,
      sender: 'assistant',
      text: resposta.text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      cenarioRecomendadoId: resposta.cenarioRecomendadoId,
      sugestoes: resposta.sugestoes,
      analiseLink: resposta.analiseLink
    };

    setMensagens(prev => [...prev, msgAssistente]);
    setPensando(false);
    audioService.speakAuto(resposta.text);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const combined = `${inputText} ${interimTextRef.current}`.trim();
    enviarPergunta(combined);
  };

  const limparConversa = () => {
    audioService.stop();
    stopListening(false);
    setAnexoPendente(null);
    setMicAviso(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setMensagens([assistenteConversaService.gerarBoasVindas(cenarioAtual)]);
  };

  if (!isOpen) return null;

  const ultimaAssistente = [...mensagens].reverse().find(m => m.sender === 'assistant');
  const sugestoesAtuais = ultimaAssistente?.sugestoes || [];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 print:hidden">
      <div
        className={`w-full max-w-lg h-[92dvh] sm:h-[640px] rounded-t-3xl sm:rounded-3xl shadow-2xl border-2 flex flex-col overflow-hidden ${
          highContrast
            ? 'bg-black text-white border-yellow-400'
            : 'bg-white text-slate-900 border-emerald-500'
        }`}
      >
        {/* Cabeçalho */}
        <div
          className={`px-4 py-3 flex items-center justify-between gap-2 shrink-0 ${
            highContrast
              ? 'bg-zinc-900 border-b border-yellow-400 text-white'
              : 'bg-gradient-to-r from-emerald-800 to-teal-800 text-white'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-2xl bg-white/15 shrink-0">
              <Bot className="w-6 h-6 text-emerald-200" />
            </div>
            <div className="min-w-0">
              <h2 className="font-black text-base sm:text-lg leading-tight truncate">
                Assistente de Segurança
              </h2>
              <p className="text-[11px] sm:text-xs opacity-85 truncate">
                Tire dúvidas ou peça ajuda a qualquer momento
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={limparConversa}
              className="p-2 rounded-xl hover:bg-white/15"
              title="Reiniciar conversa"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                audioService.stop();
                stopListening(false);
                onClose();
              }}
              className="p-2 rounded-xl hover:bg-white/15"
              title="Fechar assistente"
              aria-label="Fechar assistente"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Aviso LGPD */}
        <div
          className={`px-3 py-1.5 text-[11px] font-semibold flex items-center gap-1.5 border-b shrink-0 ${
            highContrast
              ? 'bg-zinc-950 border-yellow-400/50 text-yellow-300'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>Privacidade: nunca informe senhas reais, CPF ou números de cartão aqui.</span>
        </div>

        {/* Mensagens */}
        <div
          className={`flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-3 ${
            highContrast ? 'bg-zinc-950' : 'bg-slate-50'
          }`}
        >
          {mensagens.map(msg => {
            const isUser = msg.sender === 'user';
            const cenarioRecomendado =
              msg.cenarioRecomendadoId &&
              msg.cenarioRecomendadoId !== cenarioAtual?.id &&
              onStartScenario
                ? availableScenarios.find(s => s.id === msg.cenarioRecomendadoId)
                : undefined;

            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl p-3 shadow-sm space-y-2 ${fontSizeClasses} ${
                    isUser
                      ? highContrast
                        ? 'bg-yellow-400 text-black font-bold rounded-tr-none'
                        : 'bg-emerald-600 text-white rounded-tr-none'
                      : highContrast
                        ? 'bg-zinc-900 border border-yellow-400 text-white rounded-tl-none'
                        : 'bg-white border border-slate-200 text-slate-900 rounded-tl-none'
                  }`}
                >
                  <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>

                  {isUser && msg.anexo && (
                    <div className="pt-1">
                      {msg.anexo.previewUrl ? (
                        <div className="space-y-1">
                          <img
                            src={msg.anexo.previewUrl}
                            alt={msg.anexo.nome}
                            className="max-h-40 rounded-xl border border-black/15 object-contain bg-black/5"
                          />
                          <p className="text-[11px] opacity-85 truncate">
                            {msg.anexo.nome} ({msg.anexo.tamanhoTexto})
                          </p>
                        </div>
                      ) : (
                        <div
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold ${
                            highContrast
                              ? 'bg-black text-yellow-300 border border-black'
                              : 'bg-emerald-700/80 text-white'
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate max-w-[190px]">{msg.anexo.nome}</span>
                          <span className="opacity-80 text-[10px]">({msg.anexo.tamanhoTexto})</span>
                        </div>
                      )}
                    </div>
                  )}

                  {!isUser && msg.analiseLink && (
                    <div
                      className={`p-2.5 rounded-xl border text-xs space-y-1.5 ${
                        msg.analiseLink.nivel === 'alto_risco'
                          ? highContrast
                            ? 'bg-red-950 border-red-400 text-red-200'
                            : 'bg-red-50 border-red-300 text-red-950'
                          : msg.analiseLink.nivel === 'baixo_risco'
                            ? highContrast
                              ? 'bg-emerald-950 border-emerald-400 text-emerald-200'
                              : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                            : highContrast
                              ? 'bg-amber-950 border-amber-400 text-amber-200'
                              : 'bg-amber-50 border-amber-300 text-amber-950'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-black">
                        {msg.analiseLink.nivel === 'alto_risco' ? (
                          <ShieldAlert className="w-4 h-4 shrink-0 text-red-600" />
                        ) : msg.analiseLink.nivel === 'baixo_risco' ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                        )}
                        <span>{msg.analiseLink.rotulo}</span>
                      </div>
                      <div className="flex items-start gap-1.5 text-[11px]">
                        <Link2 className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-80" />
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-bold">
                            Domínio: <code className="break-all select-all font-mono">{msg.analiseLink.dominio}</code>
                          </p>
                          {msg.analiseLink.urlOriginal !== msg.analiseLink.dominio && (
                            <p className="opacity-80">
                              Endereço: <code className="break-all select-all font-mono">{msg.analiseLink.urlOriginal}</code>
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {!isUser && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/50">
                      <button
                        type="button"
                        onClick={() => audioService.speak(msg.text)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-extrabold active:scale-95 ${
                          highContrast
                            ? 'bg-yellow-400 text-black'
                            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Ouvir</span>
                      </button>

                      {cenarioRecomendado && (
                        <button
                          type="button"
                          onClick={() => onStartScenario?.(cenarioRecomendado)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-black active:scale-95"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Praticar este golpe</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {pensando && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-white border border-slate-200 text-slate-600 w-fit text-xs font-bold">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
              <span>Pensando na melhor resposta...</span>
            </div>
          )}
          <div ref={fimRef} />
        </div>

        {/* Rodapé: Sugestões + Input + Microfone contínuo */}
        <div
          className={`p-2.5 sm:p-3 border-t space-y-2 shrink-0 ${
            highContrast ? 'bg-black border-yellow-400' : 'bg-white border-slate-200'
          }`}
        >
          {sugestoesAtuais.length > 0 && !pensando && (
            <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
              {sugestoesAtuais.map((sug, idx) => (
                <button
                  key={`${idx}_${sug}`}
                  type="button"
                  onClick={() => enviarPergunta(sug)}
                  className={`px-2.5 py-1 rounded-xl border text-xs font-bold flex items-center gap-1 active:scale-95 transition-all ${
                    highContrast
                      ? 'bg-zinc-900 border-yellow-400 text-yellow-300'
                      : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-950'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-emerald-600 shrink-0" />
                  <span>{sug}</span>
                </button>
              ))}
            </div>
          )}

          {micAviso && (
            <p className="text-[11px] font-bold text-amber-700 px-1">{micAviso}</p>
          )}

          {anexoPendente && (
            <div
              className={`px-2.5 py-2 rounded-2xl border flex items-center justify-between gap-2 text-xs ${
                highContrast
                  ? 'bg-zinc-900 border-yellow-400 text-white'
                  : 'bg-slate-50 border-slate-300 text-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {anexoPendente.previewUrl ? (
                  <img
                    src={anexoPendente.previewUrl}
                    alt={anexoPendente.nome}
                    className="w-10 h-10 rounded-lg object-cover border border-black/15 shrink-0"
                  />
                ) : anexoPendente.categoria === 'imagem' ? (
                  <ImageIcon className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : anexoPendente.categoria === 'suspeito' ? (
                  <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                ) : (
                  <FileText className="w-5 h-5 text-emerald-600 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="font-bold truncate">{anexoPendente.nome}</p>
                  <p className="text-[10px] opacity-75">
                    {anexoPendente.tamanhoTexto} • Evite enviar prints com senhas ou CPF visíveis
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAnexoPendente(null)}
                className="p-1 rounded-lg hover:bg-black/10 shrink-0"
                title="Remover anexo"
                aria-label="Remover anexo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf,.txt,.eml,.csv"
            className="hidden"
            onChange={handleSelecionarArquivo}
          />

          <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleMic}
              className={`p-2.5 rounded-full shrink-0 active:scale-95 transition-all ${
                isListening
                  ? 'bg-red-600 text-white animate-pulse ring-2 ring-red-300'
                  : highContrast
                    ? 'bg-zinc-800 border border-yellow-400 text-yellow-300'
                    : 'bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800'
              }`}
              title={isListening ? 'Parar microfone' : 'Falar sua dúvida'}
              aria-label={isListening ? 'Parar microfone' : 'Falar sua dúvida'}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={pensando}
              className={`p-2.5 rounded-full shrink-0 active:scale-95 transition-all disabled:opacity-40 ${
                highContrast
                  ? 'bg-zinc-800 border border-yellow-400 text-yellow-300'
                  : 'bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800'
              }`}
              title="Anexar print, foto ou arquivo"
              aria-label="Anexar print, foto ou arquivo"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            <input
              type="text"
              value={isListening && interimText ? `${inputText}${inputText ? ' ' : ''}${interimText}` : inputText}
              onChange={(e) => {
                setInputText(e.target.value);
                interimTextRef.current = '';
                setInterimText('');
              }}
              placeholder={
                isListening
                  ? '🎙️ Falando... clique em Enviar quando terminar'
                  : 'Digite sua dúvida, cole um link ou anexe um arquivo...'
              }
              className={`flex-1 min-w-0 px-3 py-2 rounded-2xl border-2 text-sm outline-none ${
                highContrast
                  ? 'bg-zinc-950 border-yellow-400 text-white'
                  : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600 focus:bg-white'
              }`}
            />

            <button
              type="submit"
              disabled={pensando || (!inputText.trim() && !interimText.trim() && !anexoPendente)}
              className="p-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white shrink-0 active:scale-95"
              title="Enviar pergunta"
              aria-label="Enviar pergunta"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
