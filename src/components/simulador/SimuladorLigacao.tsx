import React, { useState, useEffect, useRef } from 'react';
import { PhoneOff, Volume2, PhoneCall, Mic, MicOff, Send, AlertCircle, Info, X } from 'lucide-react';
import { Scenario, MessageNode, UserChoice } from '../../types/cenario';
import { audioService } from '../../services/audioService';

interface PhoneCallSimulatorProps {
  scenario: Scenario;
  currentNode: MessageNode;
  onSelectChoice: (choice: UserChoice) => void;
  onHangup: () => void;
  onSendMessage?: (text: string, inputType?: 'typed' | 'audio') => void;
  suggestedChoices?: UserChoice[];
  isTyping?: boolean;
  lastUserMessage?: string;
  disabled?: boolean;
  isAiActive?: boolean;
  highContrast: boolean;
  fontSizeLevel: number;
}

export const PhoneCallSimulator: React.FC<PhoneCallSimulatorProps> = ({
  scenario,
  currentNode,
  onSelectChoice,
  onHangup,
  onSendMessage,
  suggestedChoices,
  isTyping = false,
  lastUserMessage,
  disabled = false,
  highContrast,
  fontSizeLevel
}) => {
  const [callDurationSeconds, setCallDurationSeconds] = useState(12);
  const [isSpeakingOperator, setIsSpeakingOperator] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [usedAudioForInput, setUsedAudioForInput] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'error' | 'info' | 'warning' } | null>(null);

  const recognitionRef = useRef<any>(null);
  const autoClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const interimTextRef = useRef<string>('');
  const shouldKeepListeningRef = useRef<boolean>(false);
  const ignoreResultsRef = useRef<boolean>(false);
  const hasShownStartStatusRef = useRef<boolean>(false);

  // Limpa timers e aborta reconhecimento ao desmontar
  useEffect(() => {
    return () => {
      shouldKeepListeningRef.current = false;
      if (autoClearTimerRef.current) clearTimeout(autoClearTimerRef.current);
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (_) {}
      }
    };
  }, []);

  // Contador de tempo da chamada telefônica
  useEffect(() => {
    const timer = setInterval(() => {
      setCallDurationSeconds(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Formata os segundos em mm:ss
  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Narra a fala do atendente ao entrar no nó
  useEffect(() => {
    if (currentNode.text) {
      if (audioService.getAutoRead()) {
        setIsSpeakingOperator(true);
      }
      // Remove marcadores visuais como [Música de espera...] para o áudio ficar limpo
      const speechText = currentNode.text
        .replace(/\[.*?\]/g, '')
        .replace(/👨‍💼 Atendente Rodrigo:/g, 'Atendente Rodrigo diz:')
        .trim();
      
      audioService.speakAuto(speechText, () => {
        setIsSpeakingOperator(false);
      });
    }
  }, [currentNode.id]);

  const showStatus = (text: string, type: 'error' | 'info' | 'warning' = 'info', durationMs = 7000) => {
    if (autoClearTimerRef.current) clearTimeout(autoClearTimerRef.current);
    setStatusMessage({ text, type });
    if (durationMs > 0) {
      autoClearTimerRef.current = setTimeout(() => {
        setStatusMessage(null);
      }, durationMs);
    }
  };

  const commitInterimText = () => {
    const t = interimTextRef.current.trim();
    if (t) {
      setCustomInput(prev => (prev ? `${prev} ${t}` : t));
      setUsedAudioForInput(true);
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
        if (preserveInterim) {
          rec.stop();
        } else {
          rec.abort();
        }
      } catch (_) {}
    }
    setIsListening(false);
  };

  // Se a chamada for desabilitada (ex: fim da simulação), encerra o microfone automaticamente
  useEffect(() => {
    if (disabled && shouldKeepListeningRef.current) {
      stopListening(true);
    }
  }, [disabled]);

  const startRecognitionSession = () => {
    const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionClass) {
      shouldKeepListeningRef.current = false;
      setIsListening(false);
      showStatus(
        'Seu navegador não possui suporte ao reconhecimento de voz nativo. Recomendamos usar o Google Chrome ou Microsoft Edge.',
        'warning',
        9000
      );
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
        if (!hasShownStartStatusRef.current) {
          hasShownStartStatusRef.current = true;
          showStatus('🎙️ Microfone ligado! Pode falar — toque em Enviar quando terminar.', 'info', 5000);
        }
      };

      recognition.onspeechstart = () => {
        showStatus('🎙️ Ouvindo sua voz...', 'info', 4000);
      };

      recognition.onresult = (event: any) => {
        if (ignoreResultsRef.current) return;

        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            final += transcript;
          } else {
            interim += transcript;
          }
        }

        if (final) {
          const finalTrim = final.trim();
          if (finalTrim) {
            setCustomInput(prev => (prev ? `${prev} ${finalTrim}` : finalTrim));
          }
          interimTextRef.current = '';
          setInterimText('');
          setUsedAudioForInput(true);
        }

        if (interim) {
          const interimTrim = interim.trim();
          interimTextRef.current = interimTrim;
          setInterimText(interimTrim);
          setUsedAudioForInput(true);
        } else if (!final) {
          interimTextRef.current = '';
          setInterimText('');
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Web Speech API onerror (Ligação):', event.error);

        // Em pausas de fala, mantém ligado para reiniciar automaticamente no onend
        if (event.error === 'no-speech' && shouldKeepListeningRef.current) {
          return;
        }
        if (event.error === 'aborted') {
          return;
        }

        shouldKeepListeningRef.current = false;
        setIsListening(false);
        interimTextRef.current = '';
        setInterimText('');

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          showStatus(
            'Permissão de microfone negada. Clique no cadeado ao lado do link do navegador e habilite o microfone.',
            'error',
            10000
          );
        } else if (event.error === 'audio-capture') {
          showStatus('Nenhum dispositivo de microfone funcionando no momento.', 'error', 8000);
        } else if (event.error === 'network') {
          showStatus(
            'O serviço de reconhecimento de voz do navegador não respondeu. Tente no Google Chrome ou digite sua resposta.',
            'warning',
            8000
          );
        } else {
          showStatus(`Aviso do microfone: ${event.error}`, 'warning', 5000);
        }
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        if (!ignoreResultsRef.current) {
          commitInterimText();
        }
        if (shouldKeepListeningRef.current && !disabled) {
          if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
          restartTimerRef.current = setTimeout(() => {
            if (shouldKeepListeningRef.current) {
              startRecognitionSession();
            }
          }, 150);
        } else {
          setIsListening(false);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err: any) {
      console.error('Falha ao iniciar SpeechRecognition (Ligação):', err);
      shouldKeepListeningRef.current = false;
      setIsListening(false);
      showStatus('Não foi possível ativar o microfone neste momento. Você pode digitar sua resposta.', 'warning', 6000);
    }
  };

  const handleToggleMic = () => {
    if (disabled) return;

    if (isListening || shouldKeepListeningRef.current) {
      stopListening(true);
      showStatus('Microfone desligado.', 'info', 3000);
      return;
    }

    audioService.stop();
    hasShownStartStatusRef.current = false;
    shouldKeepListeningRef.current = true;
    startRecognitionSession();
  };

  const handleHearAgain = () => {
    setIsSpeakingOperator(true);
    const speechText = currentNode.text
      .replace(/\[.*?\]/g, '')
      .replace(/👨‍💼 Atendente Rodrigo:/g, 'Atendente Rodrigo diz:')
      .trim();
    audioService.speak(speechText, () => {
      setIsSpeakingOperator(false);
    });
  };

  const handleCustomSend = (e: React.FormEvent) => {
    e.preventDefault();
    const combined = `${customInput} ${interimTextRef.current}`.trim();
    if (!combined || disabled) return;
    const inputType: 'typed' | 'audio' = usedAudioForInput ? 'audio' : 'typed';
    stopListening(false);
    setCustomInput('');
    setInterimText('');
    setUsedAudioForInput(false);
    if (onSendMessage) {
      onSendMessage(combined, inputType);
    }
  };

  const handleSelectChoiceClick = (choice: UserChoice) => {
    if (disabled) return;
    stopListening(false);
    setUsedAudioForInput(false);
    onSelectChoice(choice);
  };

  const handleHangupClick = () => {
    stopListening(false);
    onHangup();
  };

  const displayInput = interimText
    ? (customInput ? `${customInput} ${interimText}` : interimText)
    : customInput;

  const choicesToShow = (currentNode.choices && currentNode.choices.length > 0)
    ? currentNode.choices
    : (suggestedChoices || []);

  const fontSizeClasses = [
    'text-sm sm:text-base',
    'text-base sm:text-lg',
    'text-lg sm:text-xl'
  ][fontSizeLevel] || 'text-sm sm:text-base';

  return (
    <div className={`w-full max-w-2xl mx-auto flex flex-col flex-1 h-full min-h-0 sm:flex-none sm:h-[88vh] sm:max-h-[850px] sm:rounded-3xl shadow-2xl overflow-hidden border-2 transition-all ${
      highContrast
        ? 'bg-black text-white border-yellow-400'
        : 'bg-gradient-to-b from-slate-900 via-zinc-900 to-black text-white border-slate-700'
    }`}>
      {/* Topo da Chamada Telefônica */}
      <div className={`p-2.5 sm:p-4 text-center border-b shrink-0 ${
        highContrast ? 'border-yellow-400 bg-zinc-950' : 'border-slate-800 bg-slate-950/70'
      }`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping"></span>
            <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1">
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Ligação Telefônica Ativa • Falsa Central</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-200">
              ⏱️ {formatTime(callDurationSeconds)}
            </span>
          </div>
        </div>

        {/* Identificação do Remetente da Chamada */}
        <div className="mt-2.5">
          <h2 className="text-lg sm:text-xl font-black text-white tracking-wide">
            {scenario.sender.name || 'Central de Segurança 0800'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 font-mono mt-0.5">
            {scenario.sender.phoneNumber || '0800 878 9120'}
          </p>
        </div>
      </div>

      {/* Meio da Chamada: Avatar da Central e Transcrição da Voz */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 flex flex-col justify-between space-y-3 sm:space-y-4">
        {/* Animação Visual de Voz da URA / Atendente */}
        <div className="flex flex-col items-center justify-center pt-1">
          <div className="relative">
            <div className={`w-14 h-14 sm:w-24 sm:h-24 rounded-full flex items-center justify-center shadow-xl border-4 transition-all ${
              isSpeakingOperator
                ? 'bg-amber-600 border-amber-400 scale-105 shadow-amber-500/30'
                : 'bg-slate-800 border-slate-700'
            }`}>
              <PhoneCall className={`w-7 h-7 sm:w-12 sm:h-12 ${isSpeakingOperator ? 'text-white animate-bounce' : 'text-slate-400'}`} />
            </div>

            {isSpeakingOperator && (
              <span className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full bg-emerald-500 text-black text-[10px] font-black uppercase shadow">
                Falando...
              </span>
            )}
          </div>

          <span className="text-xs text-slate-400 font-semibold mt-2.5 flex items-center gap-1.5">
            <span>Operador Rodrigo em linha</span>
            {isSpeakingOperator && (
              <span className="flex gap-0.5">
                <span className="w-1.5 h-3 bg-amber-400 animate-pulse"></span>
                <span className="w-1.5 h-4 bg-amber-400 animate-pulse [animation-delay:0.15s]"></span>
                <span className="w-1.5 h-2 bg-amber-400 animate-pulse [animation-delay:0.3s]"></span>
              </span>
            )}
          </span>
        </div>

        {/* Cartão de Transcrição da Voz do Operador */}
        <div className={`p-4 rounded-2xl border transition-all ${
          highContrast
            ? 'bg-zinc-900 border-yellow-400 text-white'
            : 'bg-slate-800/90 border-slate-700 text-slate-100 shadow-xl'
        }`}>
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-700/60">
            <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <span>🎧 O que o suposto atendente está falando:</span>
            </span>
            <button
              type="button"
              onClick={handleHearAgain}
              className="text-xs text-slate-300 hover:text-white flex items-center gap-1 underline"
              title="Ouvir novamente a fala do atendente"
            >
              <Volume2 className="w-3.5 h-3.5 text-blue-400" />
              <span>Ouvir Voz</span>
            </button>
          </div>

          <p className={`${fontSizeClasses} leading-relaxed font-medium italic`}>
            {currentNode.text}
          </p>
        </div>

        {/* Feedback da última fala do usuário / aguardando resposta */}
        {(lastUserMessage || isTyping) && (
          <div className={`px-3 py-2 rounded-xl border text-xs flex flex-col gap-1 ${
            highContrast
              ? 'bg-zinc-900 border-yellow-400 text-yellow-200'
              : 'bg-slate-800/70 border-slate-700 text-slate-200'
          }`}>
            {lastUserMessage && (
              <p className="font-medium">
                <span className="text-emerald-400 font-bold">Você falou:</span> &ldquo;{lastUserMessage}&rdquo;
              </p>
            )}
            {isTyping && (
              <p className="text-amber-300 font-bold animate-pulse">
                Atendente está respondendo...
              </p>
            )}
          </div>
        )}

        {/* Opções de Resposta do Idoso ao Telefone */}
        <div className="space-y-2.5">
          <span className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <span>🗣️ Como você responde na ligação:</span>
          </span>

          {choicesToShow.length > 0 && (
            <div className="flex flex-col gap-2">
              {choicesToShow.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => handleSelectChoiceClick(choice)}
                  disabled={disabled}
                  className={`p-3 sm:p-3.5 rounded-xl font-bold text-left transition-all active:scale-[0.98] disabled:opacity-50 border shadow-md text-xs sm:text-sm flex items-center justify-between gap-2 ${
                    choice.type === 'safe'
                      ? 'bg-emerald-950/80 hover:bg-emerald-900 text-emerald-200 border-emerald-500/60'
                      : choice.type === 'insecure'
                      ? 'bg-red-950/80 hover:bg-red-900 text-red-200 border-red-500/60'
                      : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
                  }`}
                >
                  <span>{choice.text}</span>
                  <span className="shrink-0 text-slate-400 text-xs">➔</span>
                </button>
              ))}
            </div>
          )}

          {/* Status inline do microfone / avisos */}
          {statusMessage && (
            <div
              role="status"
              aria-live="polite"
              className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
                statusMessage.type === 'error'
                  ? 'bg-red-950/90 border-red-500/70 text-red-200'
                  : statusMessage.type === 'warning'
                  ? 'bg-amber-950/90 border-amber-500/70 text-amber-200'
                  : 'bg-emerald-950/80 border-emerald-500/60 text-emerald-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {statusMessage.type === 'info' ? (
                  <Info className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{statusMessage.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                className="p-0.5 rounded hover:bg-white/10"
                aria-label="Fechar aviso"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Digitação/Fala Livre com botão de microfone sempre clicável + botão Enviar */}
          {onSendMessage && (
            <form onSubmit={handleCustomSend} className="flex items-center gap-1.5 sm:gap-2 pt-1">
              <button
                type="button"
                onClick={handleToggleMic}
                disabled={disabled}
                className={`py-2.5 px-3 rounded-xl font-black text-xs sm:text-sm flex items-center gap-1.5 shrink-0 transition-all active:scale-95 disabled:opacity-50 ${
                  isListening
                    ? 'bg-red-600 hover:bg-red-700 text-white animate-pulse ring-2 ring-red-400'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
                title={isListening ? 'Parar de gravar voz' : 'Ativar microfone para falar'}
                aria-label={isListening ? 'Parar microfone' : 'Falar pelo microfone'}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-4 h-4" />
                    <span>Parar</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" />
                    <span>Falar</span>
                  </>
                )}
              </button>

              <input
                type="text"
                value={displayInput}
                onChange={(e) => {
                  interimTextRef.current = '';
                  setInterimText('');
                  setCustomInput(e.target.value);
                  setUsedAudioForInput(false);
                }}
                disabled={disabled}
                placeholder={isListening ? 'Ouvindo sua voz... fale agora' : 'Toque em Falar ou digite aqui...'}
                className={`flex-1 min-w-0 py-2.5 px-3 rounded-xl border text-xs sm:text-sm focus:outline-none transition-colors ${
                  isListening
                    ? 'bg-slate-800 border-red-400 text-white placeholder-red-200'
                    : highContrast
                    ? 'bg-zinc-900 border-yellow-400 text-white placeholder-slate-400 focus:border-yellow-300'
                    : 'bg-slate-800 border-slate-700 text-white placeholder-slate-400 focus:border-amber-400'
                }`}
              />

              <button
                type="submit"
                disabled={!displayInput.trim() || disabled}
                className="py-2.5 px-3 sm:px-4 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white font-black text-xs sm:text-sm flex items-center gap-1 shrink-0 transition-all active:scale-95"
                title="Enviar resposta"
                aria-label="Enviar resposta"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Enviar</span>
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Rodapé da Ligação Telefônica com o Botão Vermelho Salva-Vidas */}
      <div className={`p-2.5 sm:p-4 border-t flex flex-col items-center justify-center gap-2 shrink-0 ${
        highContrast ? 'bg-zinc-950 border-yellow-400' : 'bg-slate-950/90 border-slate-800'
      }`}>
        {/* Botão Vermelho Gigante: DESLIGAR A CHAMADA (A Atitude Segura Principal) */}
        <button
          type="button"
          onClick={handleHangupClick}
          className="w-full max-w-md py-3 sm:py-3.5 px-5 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-black text-sm sm:text-lg flex items-center justify-center gap-2.5 shadow-xl active:scale-95 transition-all border-2 border-red-400"
          title="Desligar imediatamente a chamada telefônica"
        >
          <PhoneOff className="w-5 h-5 sm:w-6 sm:h-6 animate-pulse shrink-0" />
          <span>🛑 DESLIGAR CHAMADA</span>
        </button>

        <p className="text-[11px] text-slate-400 font-medium text-center">
          💡 <strong>Regra de Ouro:</strong> Bancos nunca pedem senha ou Pix por telefone. Em caso de dúvida, <strong>desligue na hora!</strong>
        </p>
      </div>
    </div>
  );
};

export const SimuladorLigacao = PhoneCallSimulator;
