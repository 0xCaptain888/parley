const defaults = { music: true, effects: true, volume: 0.35 };
export function soundPreferences(value) {
  return {
    music: typeof value?.music === "boolean" ? value.music : defaults.music,
    effects: typeof value?.effects === "boolean" ? value.effects : defaults.effects,
    volume: typeof value?.volume === "number" && Number.isFinite(value.volume)
      ? Math.max(0, Math.min(1, value.volume)) : defaults.volume,
  };
}

// Keep only a mailbox high-water mark in memory, never message bodies or identities in storage.
export function incomingTracker() {
  let owner = null, watermark = null;
  return {
    reset() { owner = null; watermark = null; },
    observe({ identity, total, items, older = false, testOnly = false, live = true, acked = 0 }) {
      const key = identity?.address && `${identity.chainId}:${identity.address.toLowerCase()}`;
      if (!live || testOnly || !key || !Number.isSafeInteger(total) || total < 0) return 0;
      if (key !== owner || watermark === null) {
        owner = key; watermark = total; return 0;
      }
      if (older) return 0;
      const previous = watermark;
      watermark = Math.max(watermark, total);
      return new Set(items.filter(row => row.kind === 1 && !row.example && !row.outgoing
        && Number.isSafeInteger(row.index) && row.index >= previous && row.index < total
        && row.index >= acked).map(row => row.index)).size;
    },
  };
}

export const BACKGROUND_TRACK = {
  title: "Wednesday Night", artist: "Zane Little Music",
  path: "/assets/parley-bgm-wednesday-night.mp3",
};

export function createSound({ contextFactory = () => new (window.AudioContext || window.webkitAudioContext)(),
  musicFactory = () => {
    const audio = new Audio(BACKGROUND_TRACK.path);
    audio.loop = true; audio.preload = "none";
    return audio;
  },
  preferences, save = () => {}, changed = () => {}, hidden = () => document.hidden,
} = {}) {
  let prefs = soundPreferences(preferences), context, master, musicBus, effectsBus;
  let enabled = false, disposed = false, pending = null;
  let music, musicSource, musicRequested = false, musicAttempt = 0, musicError = false;
  let lastGift = -Infinity, lastMessage = -Infinity;
  const effectsVoices = new Set();
  const state = () => ({ ...prefs, enabled, musicError, supported: !!context || typeof window === "undefined"
    || !!(window.AudioContext || window.webkitAudioContext), running: enabled && context?.state === "running" });
  function notify() { changed(state()); }
  function tone(bus, notes, frequency, when, duration, level, type = "sine", attack = 0.015) {
    const oscillator = context.createOscillator(), envelope = context.createGain();
    oscillator.type = type; oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(0, when);
    envelope.gain.linearRampToValueAtTime(level, when + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    oscillator.connect(envelope); envelope.connect(bus);
    const voice = { oscillator, envelope }; notes.add(voice);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); notes.delete(voice); };
    oscillator.start(when); oscillator.stop(when + duration + 0.03);
  }
  function stop(notes) {
    for (const { oscillator, envelope } of notes) {
      try { oscillator.stop(); } catch { /* Already ended. */ }
      oscillator.disconnect(); envelope.disconnect();
    }
    notes.clear();
  }
  function stopMusic() {
    musicRequested = false; musicAttempt++;
    music?.pause();
  }
  function startMusic() {
    if (musicRequested || musicError) return;
    musicRequested = true;
    const attempt = ++musicAttempt;
    try {
      if (!music) {
        music = musicFactory();
      }
      if (!musicSource) {
        musicSource = context.createMediaElementSource(music);
        musicSource.connect(musicBus);
        music.onerror = () => {
          if (disposed) return;
          musicError = true; stopMusic(); notify();
        };
      }
      Promise.resolve(music.play()).then(() => {
        if (!disposed && attempt === musicAttempt) notify();
      }).catch(error => {
        if (disposed || attempt !== musicAttempt || error.name === "AbortError") return;
        musicError = true; stopMusic(); notify();
      });
    } catch {
      musicError = true; stopMusic(); notify();
    }
  }
  function sync() {
    if (!context || disposed) return;
    master.gain.setTargetAtTime(enabled && !hidden() ? prefs.volume * 0.65 : 0, context.currentTime, 0.08);
    if (!enabled || !prefs.music || hidden() || context.state !== "running") stopMusic();
    else startMusic();
    notify();
  }
  async function enable() {
    if (disposed) return false;
    if (pending) return pending;
    enabled = true; musicError = false;
    pending = (async () => {
      try {
        if (!context) {
          context = contextFactory();
          master = context.createGain(); master.gain.value = 0;
          const limiter = context.createDynamicsCompressor();
          limiter.threshold.value = -14; limiter.knee.value = 16; limiter.ratio.value = 6;
          musicBus = context.createGain(); effectsBus = context.createGain();
          musicBus.gain.value = 0.6;
          musicBus.connect(master); effectsBus.connect(master); master.connect(limiter); limiter.connect(context.destination);
          context.onstatechange = sync;
        }
        await context.resume();
        if (disposed) return false;
        if (context.state !== "running") enabled = false;
        sync(); return enabled;
      } catch { enabled = false; if (context) sync(); else notify(); return false; }
      finally { pending = null; }
    })();
    return pending;
  }
  function disable() {
    enabled = false;
    if (context) { sync(); stop(effectsVoices); context.suspend().catch(() => {}); }
    notify();
  }
  function effect(kind) {
    if (disposed || !enabled || !prefs.effects || hidden() || context?.state !== "running") return false;
    const now = context.currentTime;
    if (kind === "gift") {
      if (now - lastGift < 0.7) return false;
      lastGift = now;
      [523.251, 659.255, 783.991, 1046.502, 1318.51].forEach((frequency, i) =>
        tone(effectsBus, effectsVoices, frequency, now + i * 0.075, 0.65, 0.095 - i * 0.01, "sine"));
      tone(effectsBus, effectsVoices, 261.626, now, 0.7, 0.055, "triangle");
    } else if (kind === "message") {
      if (now - lastMessage < 2) return false;
      lastMessage = now;
      [659.255, 987.767].forEach((frequency, i) =>
        tone(effectsBus, effectsVoices, frequency, now + i * 0.13, 0.48, 0.075));
    } else return false;
    return true;
  }
  return {
    state, enable, disable, effect,
    update(value) {
      if (value.music === true && !prefs.music) musicError = false;
      prefs = soundPreferences({ ...prefs, ...value });
      try { save({ ...prefs }); } catch { /* Storage can be unavailable. */ }
      if (!prefs.effects) stop(effectsVoices);
      if (context) sync(); else notify();
    },
    visibility() {
      if (!context || disposed) return;
      if (hidden()) { sync(); stop(effectsVoices); context.suspend().catch(() => {}); }
      else if (enabled) context.resume().then(sync).catch(disable);
    },
    dispose() {
      if (disposed) return;
      disposed = true; enabled = false; stopMusic(); stop(effectsVoices);
      if (music) { music.onerror = null; music.removeAttribute("src"); music.load(); musicSource?.disconnect(); }
      if (context) { context.onstatechange = null; context.close().catch(() => {}); }
    },
  };
}
