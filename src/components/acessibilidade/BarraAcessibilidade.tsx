import React, { useState, useEffect, useRef } from 'react';
import { VolumeX, Volume2, Sun, Moon, Type, SlidersHorizontal, X, Play } from 'lucide-react';
import { audioService } from '../../services/audioService';

interface AccessibilityBarProps {
  fontSizeLevel: number; // 0: Normal, 1: Grande, 2: Extra Grande
  onFontSizeChange: (level: number) => void;
  highContrast: boolean;
  onHighContrastToggle: () => void;
  isSpeaking: boolean;
}

export const AccessibilityBar: React.FC<AccessibilityBarProps> = ({
  fontSizeLevel,
  onFontSizeChange,
  highContrast,
  onHighContrastToggle,
  isSpeaking
}) => {
  const [showVoicePanel, setShowVoicePanel] = useState(false);
  const [autoRead, setAutoRead] = useState(audioService.getAutoRead());
  const [rate, setRate] = useState(audioService.getRate());
  const [selectedVoiceURI, setSelectedVoiceURI] = useState(audioService.getSelectedVoiceURI());
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(audioService.getPortugueseVoices());
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return audioService.subscribeSettings(() => {
      setAutoRead(audioService.getAutoRead());
      setRate(audioService.getRate());
      setSelectedVoiceURI(audioService.getSelectedVoiceURI());
      setVoices(audioService.getPortugueseVoices());
    });
  }, []);

  useEffect(() => {
    if (!showVoicePanel) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setShowVoicePanel(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showVoicePanel]);

  const cycleFontSize = () => {
    const nextLevel = (fontSizeLevel + 1) % 3;
    onFontSizeChange(nextLevel);
  };

  const fontSizeLabels = ['Texto Normal', 'Texto Grande', 'Texto Extra'];

  const rateOptions = [
    { value: 0.8, label: '0.8x Lenta' },
    { value: 1.0, label: '1.0x Normal' },
    { value: 1.2, label: '1.2x Rápida' }
  ];

  return (
    <div ref={panelRef} className="relative z-40 shrink-0">
      <nav
        aria-label="Ferramentas de Acessibilidade"
        className={`w-full py-1.5 px-2.5 sm:py-2 sm:px-4 flex items-center justify-between gap-1.5 border-b text-xs sm:text-sm font-medium transition-colors ${
          highContrast
            ? 'bg-black text-yellow-300 border-yellow-400'
            : 'bg-slate-800 text-slate-100 border-slate-700'
        }`}
      >
        <div className="hidden sm:flex items-center gap-2">
          <span className="font-semibold tracking-wide flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            Acessibilidade & Voz
          </span>
        </div>

        <div className="flex items-center justify-end gap-1.5 sm:gap-2 w-full sm:w-auto overflow-x-auto">
          {/* Controle de Tamanho de Fonte */}
          <button
            type="button"
            onClick={cycleFontSize}
            className={`flex items-center gap-1 sm:gap-1.5 px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg active:scale-95 transition-all text-[11px] sm:text-sm font-semibold border whitespace-nowrap ${
              fontSizeLevel > 0
                ? highContrast
                  ? 'bg-yellow-400 text-black border-yellow-300'
                  : 'bg-emerald-600 text-white border-emerald-400'
                : 'bg-slate-700 hover:bg-slate-600 border-slate-600'
            }`}
            title="Alterar tamanho do texto"
            aria-label={`Tamanho do texto: ${fontSizeLabels[fontSizeLevel]}. Clique para alterar.`}
          >
            <Type className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>{fontSizeLabels[fontSizeLevel]}</span>
          </button>

          {/* Alto Contraste */}
          <button
            type="button"
            onClick={onHighContrastToggle}
            className="flex items-center gap-1 sm:gap-1.5 px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 active:scale-95 transition-all text-[11px] sm:text-sm font-semibold border border-slate-600 whitespace-nowrap"
            title="Alternar modo de alto contraste"
            aria-pressed={highContrast}
          >
            {highContrast ? <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-yellow-400 shrink-0" /> : <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />}
            <span>{highContrast ? 'Contraste Alto' : 'Contraste'}</span>
          </button>

          {/* Ajustes de Voz */}
          {audioService.isSupported() && (
            <button
              type="button"
              onClick={() => setShowVoicePanel(prev => !prev)}
              className={`flex items-center gap-1 sm:gap-1.5 px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg active:scale-95 transition-all text-[11px] sm:text-sm font-semibold border whitespace-nowrap ${
                showVoicePanel
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-slate-700 hover:bg-slate-600 border-slate-600'
              }`}
              title="Ajustar leitura em voz alta, velocidade e escolha da voz"
              aria-expanded={showVoicePanel}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Voz ({rate}x)</span>
            </button>
          )}

          {/* Parar Áudio se estiver falando */}
          {isSpeaking && (
            <button
              type="button"
              onClick={() => audioService.stop()}
              className="flex items-center gap-1 sm:gap-1.5 px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold animate-pulse text-[11px] sm:text-sm whitespace-nowrap"
              title="Parar leitura em voz alta"
            >
              <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Silenciar</span>
            </button>
          )}
        </div>
      </nav>

      {/* Painel Suspenso de Configurações de Voz */}
      {showVoicePanel && (
        <div
          className={`absolute right-2 sm:right-4 top-full mt-1.5 w-[calc(100vw-1rem)] max-w-sm rounded-2xl border-2 p-4 shadow-2xl space-y-3.5 z-50 ${
            highContrast
              ? 'bg-zinc-950 text-white border-yellow-400'
              : 'bg-white text-slate-900 border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between border-b pb-2">
            <div className="flex items-center gap-2 font-black text-sm">
              <Volume2 className="w-4 h-4 text-emerald-600" />
              <span>Configurações de Voz</span>
            </div>
            <button
              type="button"
              onClick={() => setShowVoicePanel(false)}
              className="p-1 rounded-lg hover:bg-slate-200/50"
              title="Fechar painel de voz"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Toggle de Leitura Automática */}
          <label className="flex items-center justify-between gap-3 cursor-pointer p-2.5 rounded-xl border border-slate-200/70">
            <div>
              <p className="text-xs sm:text-sm font-bold">Ler telas automaticamente ao abrir</p>
              <p className="text-[11px] opacity-70">
                Desligado por padrão: fala apenas quando você tocar em "Ouvir".
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoRead}
              onChange={(e) => audioService.setAutoRead(e.target.checked)}
              className="w-5 h-5 accent-emerald-600 cursor-pointer shrink-0"
            />
          </label>

          {/* Controle de Velocidade */}
          <div className="space-y-1.5">
            <p className="text-xs font-black">Velocidade da fala:</p>
            <div className="grid grid-cols-3 gap-1.5">
              {rateOptions.map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => audioService.setRate(opt.value)}
                  className={`py-2 px-2 rounded-xl text-xs font-extrabold border transition-all ${
                    rate === opt.value
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : highContrast
                        ? 'bg-black text-yellow-300 border-yellow-400/60'
                        : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Seletor de Voz em Português */}
          <div className="space-y-1.5">
            <label className="block text-xs font-black">Voz em Português (pt-BR):</label>
            <select
              value={selectedVoiceURI}
              onChange={(e) => audioService.setSelectedVoiceURI(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold ${
                highContrast
                  ? 'bg-black text-white border-yellow-400'
                  : 'bg-slate-50 text-slate-900 border-slate-300'
              }`}
            >
              <option value="">Melhor voz natural automática</option>
              {voices.map(v => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>

          {/* Botão Testar Voz */}
          <button
            type="button"
            onClick={() =>
              audioService.speak(
                'Olá! Esta é a voz configurada para o seu treinamento de segurança digital.'
              )
            }
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 active:scale-95 transition-all"
          >
            <Play className="w-4 h-4" />
            <span>Testar voz agora</span>
          </button>
        </div>
      )}
    </div>
  );
};

export const BarraAcessibilidade = AccessibilityBar;
