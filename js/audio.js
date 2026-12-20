/* ===== audio.js — ripped-clip loader w/ speechSynthesis + Web Audio synth fallback ===== */
(function () {
  // Logical ID -> private path. Missing clips fall back gracefully.
  const AUDIO_MANIFEST = {
    // Dora
    dora_count_1: 'assets/private/audio/dora/dora_count_1.mp3',
    dora_correct: 'assets/private/audio/dora/dora_correct.mp3',
    dora_wrong:   'assets/private/audio/dora/dora_wrong.mp3',
    // Wild Kratts
    kratts_smash: 'assets/private/audio/kratts/kratts_smash.mp3',
    kratts_jump:  'assets/private/audio/kratts/kratts_jump.mp3',
    kratts_win:   'assets/private/audio/kratts/kratts_win.mp3',
    // MSB
    msb_correct:  'assets/private/audio/msb/msb_correct.mp3',
    msb_wrong:    'assets/private/audio/msb/msb_wrong.mp3',
    msb_engine:   'assets/private/audio/msb/msb_engine.mp3',
  };

  let ctx = null;
  const clipCache = {};       // id -> AudioBuffer | null (null = tried & missing)
  let voiceChannel = null;    // single voiceover clip
  let sfxPool = [];           // pooled SFX players
  let sfxVolume = 0.8, musicVolume = 0.5;
  let musicNodes = null;

  function ensureCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function applyVolumes(s) {
    sfxVolume = s.sfxVolume ?? sfxVolume;
    musicVolume = s.musicVolume ?? musicVolume;
  }

  async function loadClip(id) {
    if (id in clipCache) return clipCache[id];
    const path = AUDIO_MANIFEST[id];
    if (!path) { clipCache[id] = null; return null; }
    try {
      const res = await fetch(path);
      if (!res.ok) { clipCache[id] = null; return null; }
      const buf = await ensureCtx().decodeAudioData(await res.arrayBuffer());
      clipCache[id] = buf;
      return buf;
    } catch (e) {
      clipCache[id] = null; // 404 or CORS — synth/speech fallback
      return null;
    }
  }

  function playBuffer(buf, isVoice) {
    const c = ensureCtx();
    const src = c.createBufferSource();
    src.buffer = buf;
    const gain = c.createGain();
    gain.gain.value = isVoice ? 1.0 : sfxVolume;
    src.connect(gain).connect(c.destination);
    if (isVoice) {
      if (voiceChannel) { try { voiceChannel.stop(); } catch (e) {} }
      voiceChannel = src;
      src.onended = () => { if (voiceChannel === src) voiceChannel = null; };
    } else {
      // pooled SFX — allow overlapping
      if (sfxPool.length > 8) { const old = sfxPool.shift(); try { old.stop(); } catch (e) {} }
      sfxPool.push(src);
      src.onended = () => { const i = sfxPool.indexOf(src); if (i >= 0) sfxPool.splice(i, 1); };
    }
    src.start();
  }

  // ---- Web Audio synth chimes (fallback) ----
  function synth(freq, dur = 0.18, type = 'sine', vol = 0.25) {
    try {
      const c = ensureCtx();
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type; osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol * sfxVolume, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.connect(gain).connect(c.destination);
      osc.start(); osc.stop(c.currentTime + dur);
    } catch (e) { /* audio unavailable */ }
  }

  const SYNTH = {
    pop:      () => synth(880, 0.12, 'sine'),
    correct:  () => { synth(523, 0.15); setTimeout(() => synth(659, 0.15), 120); setTimeout(() => synth(784, 0.25), 240); },
    wrong:    () => synth(196, 0.3, 'triangle', 0.18),
    jump:     () => synth(440, 0.12, 'square', 0.12),
    smash:    () => synth(110, 0.2, 'sawtooth', 0.2),
    win:      () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => synth(f, 0.3), i * 140)),
    click:    () => synth(660, 0.06, 'square', 0.1),
  };

  // ---- speechSynthesis fallback (warm en-US, rate 0.88) ----
  let cachedVoice = null;
  function pickVoice() {
    if (cachedVoice !== null) return cachedVoice;
    const voices = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    cachedVoice =
      voices.find(v => /en[-_]US/i.test(v.lang) && /female|samantha|zira|jenny/i.test(v.name)) ||
      voices.find(v => /en[-_]US/i.test(v.lang)) || null;
    return cachedVoice;
  }
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = pickVoice;

  const Audio = {
    init(settings) { applyVolumes(settings || {}); },

    // Play a named SFX: real clip -> synth recipe -> click
    play(id) {
      loadClip(id).then(buf => { if (buf) playBuffer(buf, false); else if (SYNTH[id]) SYNTH[id](); else synth(660, 0.08); });
    },
    synth(name) { if (SYNTH[name]) SYNTH[name](); },

    // Voiceover: real clip -> speechSynthesis
    speak(text) {
      loadClip(text).then(buf => {
        if (buf) { playBuffer(buf, true); return; }
        if (!window.speechSynthesis) return;
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'en-US'; u.rate = 0.88; u.pitch = 1.05;
        const v = pickVoice(); if (v) u.voice = v;
        speechSynthesis.speak(u);
      });
    },

    // Simple looping synth music bed (placeholder until ripped music)
    startMusic(kind) {
      this.stopMusic();
      const patterns = {
        hub:    [262, 330, 392, 330],
        dora:   [392, 440, 523, 440],
        kratts: [294, 349, 440, 349],
        msb:    [220, 277, 330, 277],
      };
      const notes = patterns[kind] || patterns.hub;
      let i = 0;
      const c = () => { if (!musicNodes) return; synth(notes[i % notes.length], 0.4, 'triangle', 0.07 * (musicVolume / 0.5)); i++; musicNodes.timer = setTimeout(c, 460); };
      musicNodes = {};
      c();
    },
    stopMusic() {
      if (musicNodes && musicNodes.timer) clearTimeout(musicNodes.timer);
      musicNodes = null;
    },
  };

  window.ArcadeAudio = Audio;
})();
