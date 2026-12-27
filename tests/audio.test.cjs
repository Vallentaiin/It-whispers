const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { setImmediate: settle } = require('node:timers/promises');
const vm = require('node:vm');

const source = readFileSync(join(__dirname, '..', 'audio.js'), 'utf8');

// Подменяем только окружение локальной страницы. Плеер получает настоящие события EventTarget.
function openPage(settings = {}, allowed = true) {
  const document = new EventTarget();
  const button = () => ({ setAttribute() {}, contains() { return false; } });
  const controls = { music: button(), sound: button() };
  document.getElementById = id => controls[id];
  const localStorage = {
    getItem: key => settings[key] ?? null,
    setItem: (key, value) => { settings[key] = value; },
  };
  const played = [];
  class Audio {
    async play() {
      if (!allowed) throw new DOMException('Gesture required', 'NotAllowedError');
      this.paused = false;
      played.push(this);
    }
    pause() { this.paused = true; }
  }
  const createPlayer = vm.runInNewContext(source + '\ncreatePlayer', { document, localStorage, window: {}, Audio });
  const action = createPlayer('game', () => '');
  function gesture(type) {
    allowed = true;
    if (type === 'music') action('music');
    else document.dispatchEvent(new Event(type));
  }
  return { action, played, gesture, controls };
}

test('Музыка стартует при открытии и не дублируется во время игры', async () => {
  const page = openPage();
  await settle();
  assert.equal(page.played.length, 1);
  assert.equal(page.played[0].loop, true);
  page.gesture('click');
  page.action('roll');
  assert.equal(page.played.filter(clip => clip.loop).length, 1);
  page.action('music');
  assert.ok(page.played[0].paused);
});

test('После запрета автозапуска первое действие включает одну тему без звука карт и кубиков', async () => {
  for (const type of ['click', 'keydown', 'touchend', 'music']) {
    const page = openPage({}, false);
    await settle();
    assert.equal(page.played.length, 0);
    assert.equal(page.controls.music.title, 'Запустить музыку');
    page.gesture(type);
    page.gesture('click');
    await settle();
    assert.equal(page.played.length, 1, type);
    assert.ok(page.played[0].loop && !page.played[0].paused);
    assert.equal(page.controls.music.title, 'Выключить музыку');
  }
});

test('Изменение эффектов не меняет музыку после перезагрузки, в том числе у старых сохранений', async () => {
  for (const [settings, expected] of [[{}, 1], [{ 'game.mute': 'true' }, 0], [{ 'game.music': 'false' }, 0]]) {
    const page = openPage(settings);
    await settle();
    page.action('sound');
    const reopened = openPage(settings);
    reopened.gesture('click');
    await settle();
    assert.equal(reopened.played.length, expected);
  }
});
