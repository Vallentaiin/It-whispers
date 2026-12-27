'use strict';
// Под file:// отдельных файлов браузер разрешает локальный <audio>, но может запретить fetch.
// В сборке и по HTTP декодируем музыку один раз для непрерывного цикла Web Audio.
function createPlayer(key, icon) {
  const effects = document.getElementById('sound');
  const music = document.getElementById('music');
  const read = (suffix) => {
    try { return localStorage.getItem(key + suffix); } catch { return null; }
  };
  const sound = read('.mute') !== 'true';
  const enabled = { sound, music: (read('.music') ?? String(sound)) === 'true' };
  const packed = typeof recordings !== 'undefined';
  const nativeAudio = !window.AudioContext || (!packed && location.protocol === 'file:');
  const cache = new Map();
  let context, theme, pending = false;
  function show() {
    effects.innerHTML = icon(enabled.sound ? 'sound' : 'mute') + 'Эффекты';
    music.innerHTML = icon('music') + 'Музыка';
    for (const button of [music, effects]) {
      button.setAttribute('aria-pressed', String(enabled[button.id]));
      button.title = (enabled[button.id] ? 'Выключить ' : 'Включить ') + button.textContent.toLowerCase();
    }
  }
  function toggle(id) {
    enabled[id] = !enabled[id];
    try {
      if (id === 'sound') localStorage.setItem(key + '.mute', String(!enabled.sound));
      else localStorage.setItem(key + '.music', String(enabled.music));
    } catch {}
    show();
  }
  function load(name) {
    if (!cache.has(name)) {
      const file = 'assets/audio/' + name + '.mp3';
      const url = packed ? recordings[file] : file;
      if (nativeAudio) cache.set(name, new Audio(url));
      else cache.set(name, fetch(url).then(r => r.arrayBuffer()).then(b => context.decodeAudioData(b)));
    }
    return cache.get(name);
  }
  async function play(name, volume, loop = false) {
    if (nativeAudio) {
      const clip = load(name);
      clip.volume = volume;
      clip.loop = loop;
      if (!loop) clip.currentTime = 0;
      await clip.play();
      return clip;
    }
    const buffer = await load(name);
    if (!enabled[loop ? 'music' : 'sound']) return;
    const source = context.createBufferSource(), gain = context.createGain();
    source.buffer = buffer;
    source.loop = loop;
    gain.gain.value = volume;
    source.connect(gain).connect(context.destination);
    source.start();
    return source;
  }
  function stopTheme() {
    if (theme) {
      if (nativeAudio) theme.pause();
      else theme.stop();
    }
    theme = undefined;
  }
  function interact(action, drawn) {
    if (action === 'music' || action === 'sound') toggle(action);
    if (!enabled.music) stopTheme();
    if (!nativeAudio && (enabled.music || enabled.sound)) {
      context ??= new AudioContext();
      if (context.state === 'suspended') context.resume().catch(() => {});
    }
    if (enabled.music && !theme && !pending) {
      pending = true;
      play('tide', 0.24, true).then(clip => {
        theme = clip;
        if (!enabled.music) stopTheme();
      }).catch(() => { cache.delete('tide'); }).finally(() => { pending = false; });
    }
    if (!enabled.sound) return;
    const cue = action === 'roll' || action === 'doom' ? 'dice' :
      action === 'large' ? 'cards1' : action === 'small' ? 'cards' + drawn : null;
    if (cue) play(cue, cue === 'dice' ? 0.58 : 0.72).catch(() => cache.delete(cue));
  }
  show();
  return (action, drawn) => {
    try { interact(action, drawn); } catch { /* Партия доступна и без аудиоустройства. */ }
  };
}
