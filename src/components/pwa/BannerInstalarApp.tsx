import React, { useState, useEffect } from 'react';
import { Download, WifiOff, Share, X, Smartphone } from 'lucide-react';
import {
  BeforeInstallPromptEvent,
  estaInstaladoComoApp,
  ehDispositivoIOS
} from '../../lib/pwa';

interface BannerInstalarAppProps {
  highContrast: boolean;
}

const KEY_BANNER_DISMISSED = 'sd_install_banner_dismissed';

export const BannerInstalarApp: React.FC<BannerInstalarAppProps> = ({ highContrast }) => {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(estaInstaladoComoApp());
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(KEY_BANNER_DISMISSED) === '1';
    } catch {
      return false;
    }
  });
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
      setShowGuide(false);
    };
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleInstallClick = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
      }
      setInstallPrompt(null);
      return;
    }
    setShowGuide(prev => !prev);
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(KEY_BANNER_DISMISSED, '1');
    } catch {
      // Ignora
    }
  };

  const isIos = ehDispositivoIOS();
  const isAndroid = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);
  const canShowInstall = !isInstalled && !dismissed;

  if (isOnline && !canShowInstall) return null;

  return (
    <div className="w-full px-2.5 sm:px-4 pt-2 space-y-1.5 max-w-3xl mx-auto shrink-0 print:hidden">
      {/* Aviso de Modo Offline */}
      {!isOnline && (
        <div
          className={`px-3 py-2 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
            highContrast
              ? 'bg-zinc-900 border-yellow-400 text-yellow-300'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <WifiOff className="w-4 h-4 shrink-0 text-amber-600" />
          <span>
            Modo Offline ativo: seus treinos continuam funcionando normalmente e sincronizam quando a internet voltar.
          </span>
        </div>
      )}

      {/* Banner para Instalar no Celular como App */}
      {canShowInstall && (
        <div
          className={`px-3 py-2.5 rounded-2xl border text-xs space-y-2 shadow-sm ${
            highContrast
              ? 'bg-zinc-900 border-yellow-400 text-white'
              : 'bg-emerald-50 border-emerald-300 text-emerald-950'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Smartphone className="w-4 h-4 text-emerald-700 shrink-0" />
              <div className="min-w-0">
                <p className="font-black leading-tight">Instalar como aplicativo no celular</p>
                <p className="text-[11px] opacity-80 truncate">
                  Funciona direto da tela inicial e sem internet.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleInstallClick}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-1 active:scale-95"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{installPrompt ? 'Instalar App' : showGuide ? 'Ocultar' : 'Instalar App'}</span>
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="p-1 rounded-lg hover:bg-black/10"
                title="Dispensar aviso"
                aria-label="Fechar aviso de instalação"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {showGuide && !installPrompt && (
            <div className={`p-2.5 rounded-xl border text-[11px] leading-relaxed ${
              highContrast ? 'bg-black border-yellow-400 text-yellow-200' : 'bg-white border-emerald-200 text-slate-800'
            }`}>
              {isIos ? (
                <p>
                  <strong>No iPhone/iPad (Safari):</strong> toque no ícone <strong>Compartilhar</strong> (<Share className="w-3 h-3 inline" />) na barra do navegador e escolha <strong>"Adicionar à Tela de Início"</strong>. *(Se abriu o link pelo WhatsApp, toque antes no ícone do Safari para abrir fora do WhatsApp.)*
                </p>
              ) : isAndroid ? (
                <p>
                  <strong>No Android (Chrome):</strong> toque nos <strong>3 pontinhos (⋮)</strong> no canto superior direito e selecione <strong>"Instalar aplicativo"</strong> ou <strong>"Adicionar à tela inicial"</strong>. *(Se abriu pelo WhatsApp, toque em ⋮ → <strong>Abrir no Chrome</strong> primeiro.)*
                </p>
              ) : (
                <p>
                  <strong>No computador (Chrome / Edge):</strong> clique no ícone de instalação (computador com seta ↓) na ponta direita da barra de endereços ou abra o menu <strong>⋮ → Salvar e compartilhar → Instalar página como aplicativo</strong>.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
