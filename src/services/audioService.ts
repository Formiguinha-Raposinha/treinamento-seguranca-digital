const KEY_AUTO_READ = 'sd_audio_auto_read';
const KEY_RATE = 'sd_audio_rate';
const KEY_VOICE_URI = 'sd_audio_voice_uri';

const pontuarVozPtBr = (v: SpeechSynthesisVoice): number => {
  const name = v.name.toLowerCase();
  const lang = v.lang.toLowerCase();
  let score = 0;

  if (lang === 'pt-br' || lang === 'pt_br') score += 50;
  else if (lang.startsWith('pt')) score += 20;

  if (name.includes('natural') || name.includes('neural') || name.includes('online')) score += 40;
  if (name.includes('francisca') || name.includes('thalita') || name.includes('antonio')) score += 20;
  if (name.includes('google')) score += 30;
  if (name.includes('luciana') || name.includes('felipe') || name.includes('rafaela')) score += 25;
  if (!v.localService) score += 10;

  return score;
};

class AudioService {
  private synth: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private isSpeaking = false;
  private onStateChangeCallback: ((speaking: boolean) => void) | null = null;
  private settingsListeners = new Set<() => void>();

  private autoRead = false;
  private rate = 1.0;
  private selectedVoiceURI = '';
  private cachedVoices: SpeechSynthesisVoice[] = [];

  constructor() {
    this.loadPreferences();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      this.refreshVoices();
      try {
        this.synth.addEventListener?.('voiceschanged', () => this.refreshVoices());
      } catch {
        this.synth.onvoiceschanged = () => this.refreshVoices();
      }
    }
  }

  private loadPreferences() {
    try {
      const savedAuto = localStorage.getItem(KEY_AUTO_READ);
      this.autoRead = savedAuto === 'true';

      const savedRate = parseFloat(localStorage.getItem(KEY_RATE) || '1.0');
      this.rate = [0.8, 1.0, 1.2].includes(savedRate) ? savedRate : 1.0;

      this.selectedVoiceURI = localStorage.getItem(KEY_VOICE_URI) || '';
    } catch {
      // Ignora storage bloqueado
    }
  }

  private refreshVoices() {
    if (!this.synth) return;
    const all = this.synth.getVoices() || [];
    this.cachedVoices = all
      .filter(v => v.lang.toLowerCase().startsWith('pt'))
      .sort((a, b) => pontuarVozPtBr(b) - pontuarVozPtBr(a));
    this.notifySettings();
  }

  private notifySettings() {
    this.settingsListeners.forEach(cb => {
      try {
        cb();
      } catch {
        // Ignora
      }
    });
  }

  public subscribeSettings(callback: () => void): () => void {
    this.settingsListeners.add(callback);
    return () => {
      this.settingsListeners.delete(callback);
    };
  }

  public getPortugueseVoices(): SpeechSynthesisVoice[] {
    if (this.cachedVoices.length === 0 && this.synth) {
      const all = this.synth.getVoices() || [];
      if (all.length > 0) {
        this.cachedVoices = all
          .filter(v => v.lang.toLowerCase().startsWith('pt'))
          .sort((a, b) => pontuarVozPtBr(b) - pontuarVozPtBr(a));
      }
    }
    return this.cachedVoices;
  }

  public getAutoRead(): boolean {
    return this.autoRead;
  }

  public setAutoRead(enabled: boolean): void {
    this.autoRead = enabled;
    try {
      localStorage.setItem(KEY_AUTO_READ, String(enabled));
    } catch {
      // Ignora
    }
    if (!enabled) this.stop();
    this.notifySettings();
  }

  public getRate(): number {
    return this.rate;
  }

  public setRate(newRate: number): void {
    this.rate = [0.8, 1.0, 1.2].includes(newRate) ? newRate : 1.0;
    try {
      localStorage.setItem(KEY_RATE, String(this.rate));
    } catch {
      // Ignora
    }
    this.notifySettings();
  }

  public getSelectedVoiceURI(): string {
    return this.selectedVoiceURI;
  }

  public setSelectedVoiceURI(uri: string): void {
    this.selectedVoiceURI = uri;
    try {
      localStorage.setItem(KEY_VOICE_URI, uri);
    } catch {
      // Ignora
    }
    this.notifySettings();
  }

  public getCurrentUtterance(): SpeechSynthesisUtterance | null {
    return this.currentUtterance;
  }

  public registerStateChange(callback: (speaking: boolean) => void) {
    this.onStateChangeCallback = callback;
  }

  public isSupported(): boolean {
    return this.synth !== null;
  }

  private resolveBestVoice(): SpeechSynthesisVoice | null {
    const ptVoices = this.getPortugueseVoices();
    if (ptVoices.length === 0) return null;

    if (this.selectedVoiceURI) {
      const chosen = ptVoices.find(v => v.voiceURI === this.selectedVoiceURI);
      if (chosen) return chosen;
    }
    return ptVoices[0] || null;
  }

  /** Fala automática: só narra se o usuário tiver ativado a leitura automática */
  public speakAuto(text: string, onEnd?: () => void) {
    if (!this.autoRead) {
      if (onEnd) onEnd();
      return;
    }
    this.speak(text, onEnd);
  }

  /** Fala sob demanda (quando o usuário toca no botão "Ouvir") */
  public speak(text: string, onEnd?: () => void) {
    if (!this.synth) {
      console.warn('Síntese de voz não suportada neste navegador.');
      if (onEnd) onEnd();
      return;
    }

    // Interrompe fala anterior se houver
    this.stop();

    // Limpa texto para narração mais fluida e natural
    const cleanText = text
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
      .replace(/\[.*?\]/g, ' ')
      .replace(/https?:\/\/\S+/g, 'link na mensagem')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleanText) {
      if (onEnd) onEnd();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'pt-BR';
    utterance.rate = this.rate;
    utterance.pitch = 1.02;

    const bestVoice = this.resolveBestVoice();
    if (bestVoice) {
      utterance.voice = bestVoice;
      utterance.lang = bestVoice.lang || 'pt-BR';
    }

    utterance.onstart = () => {
      this.isSpeaking = true;
      if (this.onStateChangeCallback) this.onStateChangeCallback(true);
    };

    utterance.onend = () => {
      this.isSpeaking = false;
      this.currentUtterance = null;
      if (this.onStateChangeCallback) this.onStateChangeCallback(false);
      if (onEnd) onEnd();
    };

    utterance.onerror = (e) => {
      console.warn('Erro ao reproduzir áudio:', e);
      this.isSpeaking = false;
      this.currentUtterance = null;
      if (this.onStateChangeCallback) this.onStateChangeCallback(false);
      if (onEnd) onEnd();
    };

    this.currentUtterance = utterance;
    this.synth.speak(utterance);
  }

  public stop() {
    if (this.synth) {
      this.synth.cancel();
      this.isSpeaking = false;
      this.currentUtterance = null;
      if (this.onStateChangeCallback) this.onStateChangeCallback(false);
    }
  }

  public getSpeakingStatus(): boolean {
    return this.isSpeaking;
  }
}

export const audioService = new AudioService();
