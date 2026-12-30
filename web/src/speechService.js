// Browser Web Speech API TTS helper for Motu-Patlu iconic dialogues & live player chat.
// Picks Hindi (hi-IN) or Indian English (en-IN) voice when installed; gracefully no-ops otherwise.

export class SpeechService {
  constructor() {
    this.enabled = true;
    this.supported = typeof window !== "undefined" && "speechSynthesis" in window;
    this.voices = [];
    if (this.supported) {
      const loadVoices = () => {
        try {
          this.voices = window.speechSynthesis.getVoices() || [];
        } catch {
          this.voices = [];
        }
      };
      loadVoices();
      if ("onvoiceschanged" in window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (!this.enabled && this.supported) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
  }

  _pickVoice(preferHindi) {
    if (!this.voices.length) return null;
    if (preferHindi) {
      const hi = this.voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("hi"));
      if (hi) return hi;
    }
    const enIn = this.voices.find((v) => v.lang && v.lang.toLowerCase().includes("en-in"));
    if (enIn) return enIn;
    return this.voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("en")) || null;
  }

  speak(text, { role = "peer", preferHindi = false } = {}) {
    if (!this.enabled || !this.supported || !text) return;
    try {
      const clean = String(text).replace(/[\u{1F300}-\u{1FAFF}]/gu, "").trim().slice(0, 140);
      if (!clean) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean);
      const voice = this._pickVoice(preferHindi);
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      } else {
        u.lang = preferHindi ? "hi-IN" : "en-IN";
      }
      if (role === "motu") {
        u.pitch = 0.72;
        u.rate = 0.94;
      } else if (role === "patlu") {
        u.pitch = 1.26;
        u.rate = 1.08;
      } else {
        u.pitch = 1.0;
        u.rate = 1.02;
      }
      u.volume = 0.9;
      window.speechSynthesis.speak(u);
    } catch {
      // Ignore synthesis errors in restricted webviews
    }
  }
}
