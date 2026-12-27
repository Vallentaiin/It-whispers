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
  let context, theme, pending = false, waiting = false;
  function show() {
    effects.innerHTML = icon(enabled.sound ? 'sound' : 'mute') + 'Эффекты';
    music.innerHTML = icon(waiting ? 'play' : 'music') + 'Музыка';
    effects.setAttribute('aria-pressed', String(enabled.sound));
    effects.title = enabled.sound ? 'Выключить эффекты' : 'Включить эффекты';
    music.setAttribute('aria-pressed', String(enabled.music));
    music.title = waiting ? 'Запустить музыку' : enabled.music ? 'Выключить музыку' : 'Включить музыку';
    music.setAttribute('aria-label', waiting ? music.title : 'Музыка');
  }
  // В режиме ожидания кнопка с треугольником тоже запускает тему.
  function onGesture(event) {
    if (event.repeat || music.contains(event.target)) return;
    if (event.type === 'click' && event.target.closest?.('button[data-do]')) return;
    handle();
  }
  function waitForGesture(value) {
    if (waiting === value) return;
    waiting = value;
    for (const type of ['click', 'touchend', 'keydown']) {
      if (waiting) document.addEventListener(type, onGesture, { passive: true });
      else document.removeEventListener(type, onGesture);
    }
    show();
  }
  function toggle(id) {
    enabled[id] = !enabled[id];
    try {
      // В старых сохранениях .mute задавал оба канала. Сохраняем музыку отдельно до изменения .mute.
      if (id === 'music' || read('.music') === null) localStorage.setItem(key + '.music', String(enabled.music));
      if (id === 'sound') localStorage.setItem(key + '.mute', String(!enabled.sound));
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
    waitForGesture(false);
    if (nativeAudio) cache.get('tide')?.pause();
    else theme?.stop();
    theme = undefined;
  }
  function interact(action, drawn) {
    if (action === 'sound' || (action === 'music' && !waiting)) toggle(action);
    if (!enabled.music && (theme || pending || waiting)) stopTheme();
    if (!nativeAudio && (enabled.music || enabled.sound)) {
      if (!context) {
        context = new AudioContext();
        context.onstatechange = () => waitForGesture(enabled.music && context.state === 'suspended');
      }
      if (context.state === 'suspended') {
        waitForGesture(enabled.music);
        context.resume().catch(() => {});
      }
    }
    if (enabled.music && !theme && !pending) {
      pending = true;
      play('tide', 0.24, true).then(clip => {
        theme = clip;
        if (!enabled.music) stopTheme();
        else if (nativeAudio) waitForGesture(false);
      }).catch(error => {
        if (error.name === 'NotAllowedError') waitForGesture(enabled.music);
        else cache.delete('tide');
      }).finally(() => { pending = false; });
    }
    if (!enabled.sound) return;
    const cue = action === 'roll' || action === 'doom' ? 'dice' :
      action === 'large' ? 'cards1' : action === 'small' ? 'cards' + drawn : null;
    if (cue) play(cue, cue === 'dice' ? 0.58 : 0.72).catch(() => cache.delete(cue));
  }
  function handle(action, drawn) {
    try { interact(action, drawn); } catch { /* Партия доступна и без аудиоустройства. */ }
  }
  show();
  if (enabled.music) handle();
  return handle;
}
