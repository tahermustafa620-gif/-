class SoundEngine {
  private ac: AudioContext | null = null;
  private sfxBus: GainNode | null = null;
  private musBus: GainNode | null = null;
  private musicTimer: number | null = null;
  private mStep = 0;
  private mNext = 0;
  private vol = 70;
  private mus = 40;
  private vibEnabled = true;
  private playingMusic = false;
  private levelIndex = 0;
  private isBoss = false;

  private ensureContext(): AudioContext | null {
    if (!this.ac) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ac = new Ctx();
      this.sfxBus = this.ac.createGain();
      this.musBus = this.ac.createGain();
      this.sfxBus.connect(this.ac.destination);
      this.musBus.connect(this.ac.destination);
      this.sfxBus.gain.value = this.vol / 100;
      this.musBus.gain.value = (this.mus / 100) * 0.45;
    }
    if (this.ac.state === 'suspended') {
      this.ac.resume().catch(() => {});
    }
    return this.ac;
  }

  public updateSettings(vol: number, mus: number, vib: boolean) {
    this.vol = vol;
    this.mus = mus;
    this.vibEnabled = vib;
    if (this.sfxBus) this.sfxBus.gain.value = vol / 100;
    if (this.musBus) this.musBus.gain.value = (mus / 100) * 0.45;
  }

  public beep(freq = 500, duration = 0.12, type: OscillatorType = 'sine', gainPeak = 0.08) {
    if (!this.vol) return;
    try {
      const ac = this.ensureContext();
      if (!ac || !this.sfxBus) return;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(gainPeak, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
      o.connect(g);
      g.connect(this.sfxBus);
      o.start();
      o.stop(ac.currentTime + duration);
    } catch {
      // ignore
    }
  }

  public catchChime(mult: number, isRare = false) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0];
    const base = scale[Math.min(scale.length - 1, Math.max(0, mult - 1))];
    this.beep(base, 0.09, 'triangle', 0.09);
    if (isRare) {
      setTimeout(() => this.beep(base * 1.5, 0.14, 'sine', 0.08), 55);
    }
  }

  public dashSound() {
    if (!this.vol) return;
    try {
      const ac = this.ensureContext();
      if (!ac || !this.sfxBus) return;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(240, ac.currentTime);
      o.frequency.exponentialRampToValueAtTime(680, ac.currentTime + 0.11);
      g.gain.setValueAtTime(0.07, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.12);
      o.connect(g);
      g.connect(this.sfxBus);
      o.start();
      o.stop(ac.currentTime + 0.13);
    } catch {
      // ignore
    }
  }

  public cannonSound() {
    if (!this.vol) return;
    try {
      const ac = this.ensureContext();
      if (!ac || !this.sfxBus) return;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(760, ac.currentTime);
      o.frequency.exponentialRampToValueAtTime(180, ac.currentTime + 0.24);
      g.gain.setValueAtTime(0.11, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.25);
      o.connect(g);
      g.connect(this.sfxBus);
      o.start();
      o.stop(ac.currentTime + 0.26);
    } catch {
      // ignore
    }
  }

  public pulseSound() {
    if (!this.vol) return;
    try {
      const ac = this.ensureContext();
      if (!ac || !this.sfxBus) return;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(140, ac.currentTime);
      o.frequency.exponentialRampToValueAtTime(520, ac.currentTime + 0.22);
      g.gain.setValueAtTime(0.12, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.28);
      o.connect(g);
      g.connect(this.sfxBus);
      o.start();
      o.stop(ac.currentTime + 0.29);
    } catch {
      // ignore
    }
  }

  public bossHitSound(critical = false) {
    if (!this.vol) return;
    this.beep(critical ? 320 : 190, 0.12, 'square', critical ? 0.11 : 0.08);
    if (critical) {
      setTimeout(() => this.beep(640, 0.14, 'triangle', 0.09), 45);
    }
  }

  public bossDefeatSound() {
    if (!this.vol) return;
    [220, 330, 440, 660, 880].forEach((freq, idx) => {
      setTimeout(() => this.beep(freq, 0.22, idx < 2 ? 'sawtooth' : 'triangle', 0.1), idx * 75);
    });
  }

  public vibrate(ms: number) {
    if (this.vibEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(ms);
      } catch {
        // ignore
      }
    }
  }

  public setMusicState(active: boolean, levelIndex: number, isBoss = false) {
    this.playingMusic = active;
    this.levelIndex = levelIndex;
    this.isBoss = isBoss;
    if (active && !this.musicTimer) {
      this.musicTimer = window.setInterval(() => this.musicTick(), 90);
    }
  }

  private musicTick() {
    if (!this.mus || !this.playingMusic) return;
    const ac = this.ensureContext();
    if (!ac || !this.musBus) return;

    const normalPat = [0, 2, 4, 2, 5, 3, 1, 2];
    const bossPat = [0, 0, 3, 2, 0, 5, 4, 2];
    const majorScl = [0, 2, 4, 5, 7, 9, 11, 12];
    const minorScl = [0, 2, 3, 5, 7, 8, 10, 12];

    if (this.mNext < ac.currentTime) this.mNext = ac.currentTime + 0.05;
    while (this.mNext < ac.currentTime + 0.3) {
      const root = (this.isBoss ? 92.5 : 110) * Math.pow(2, (this.levelIndex % 10) / 12);
      const pat = this.isBoss ? bossPat : normalPat;
      const scl = this.isBoss ? minorScl : majorScl;
      let semi = scl[pat[this.mStep % 8]];
      if (this.mStep % 16 >= 8) semi += 12;

      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = this.isBoss ? (this.mStep % 2 === 0 ? 'sawtooth' : 'triangle') : 'triangle';
      o.frequency.value = root * Math.pow(2, semi / 12);
      const stepDur = this.isBoss ? 0.17 : 0.22;
      g.gain.setValueAtTime(0.0001, this.mNext);
      g.gain.exponentialRampToValueAtTime(this.isBoss ? 0.28 : 0.35, this.mNext + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, this.mNext + stepDur);
      o.connect(g);
      g.connect(this.musBus);
      o.start(this.mNext);
      o.stop(this.mNext + stepDur + 0.02);
      this.mNext += stepDur;
      this.mStep++;
    }
  }
}

export const audio = new SoundEngine();
