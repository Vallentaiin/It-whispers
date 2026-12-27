const { test } = require('node:test');
const assert = require('node:assert/strict');
const V = require('../game.js');
const saved = (s) => JSON.stringify(s);
test('Шесть кубиков дают правильные крайние суммы и исключают затонувшие порты', () => {
  const all = V.free(V.create());
  assert.deepEqual(
    V.roll(all, () => 0),
    [1, 1, 1, 1, 1, 1],
  );
  assert.deepEqual(
    V.roll(all, () => 1 - Number.EPSILON),
    [6, 6, 6, 6, 6, 6],
  );
  for (const n of all) {
    const dice = V.roll([n], Math.random);
    assert.equal(
      dice.reduce((a, b) => a + b),
      n,
    );
    assert.ok(dice.every((d) => Number.isInteger(d) && d >= 1 && d <= 6));
  }
});
test('Возможны возвращение и гибель знакомого порта, но не места текущей речи', () => {
  const s = V.create(() => 0);
  const six = () => V.next(s, 'roll', () => 0);
  const take = () => {
    V.next(s, 'small');
    V.next(s, 'large');
    if (s.phase === 'large') V.next(s, 'large');
    V.active(s).text = 'Запись';
    V.next(s, 'write');
  };
  six();
  take();
  assert.equal(s.phase, 'roll');
  six();
  assert.equal(V.active(s).port, 6);
  take();
  assert.equal(s.phase, 'doom');
  const old = { ...s, version: 1, phase: 'choose' };
  assert.deepEqual(V.restore(saved(old)), s);
  assert.throws(() => V.next(s, 'choose', 8));
  V.next(s, 'doom', () => 0);
  const loss = V.active(s).losses[0];
  assert.equal(loss.port, 7);
  assert.equal(loss.dice.length, 6);
  assert.throws(() => V.next(s, 'doom'));
  const historical = JSON.parse(saved(s));
  historical.version = 1;
  delete V.active(historical).losses[0].dice;
  const legacy = V.restore(saved(historical));
  assert.equal(V.active(legacy).losses[0].dice, null);
  assert.deepEqual(V.restore(saved(legacy)), legacy);
  loss.port++;
  assert.throws(() => V.restore(saved(s)));
  loss.port--;
  loss.text = 'Пусто';
  V.next(s, 'loss');
  V.next(s, 'roll', () => 0.99);
  take();
  V.next(s, 'doom', () => 0);
  assert.deepEqual(V.lost(s), [7, 6]);
  V.active(s).losses[0].text = 'Второй остров';
  V.next(s, 'loss');
  six();
  assert.equal(V.active(s).port, 8);
});
test('Речи и утраты не смешиваются. Перезапуск на любом шаге сохраняет карты и черновики', () => {
  for (let run = 0; run < 50; run++) {
    let s = V.create(),
      count = 0,
      steps = 0;
    const visitedJokers = [],
      drawn = [],
      ranks = [];
    while (s.phase !== 'end' && steps++ < 90) {
      const p = V.active(s);
      if (s.phase === 'write') {
        assert.throws(() => V.next(s, 'write'));
        assert.equal(p.cards.length, 3);
        drawn.push(...p.cards.slice(count ? 1 : 0));
        ranks.push(p.face);
        if (count) assert.equal(p.cards[0], s.pages[count - 1].cards[2]);
        if (count === 15) assert.equal(p.jokers.length, 0);
        visitedJokers.push(...p.jokers);
        p.text = 'Речь №' + ++count + '\n<&>';
      }
      if (s.phase === 'loss') {
        assert.throws(() => V.next(s, 'loss'));
        p.losses[0].text = 'Море';
      }
      const restored = V.restore(saved(s));
      assert.deepEqual(restored, s);
      s = V.next(restored, s.phase);
    }
    assert.equal(s.phase, 'end');
    assert.equal(count, 16);
    assert.deepEqual(visitedJokers.sort(), ['J1', 'J2']);
    assert.equal(new Set(V.lost(s)).size, 2);
    assert.equal(new Set(drawn).size, 33);
    assert.equal(new Set(ranks).size, 16);
    assert.equal(s.small.length, 3);
    assert.equal(s.large.length, 0);
    assert.deepEqual(V.restore(saved(s)), s);
    assert.throws(() => V.next(s, 'roll'));
  }
});
test('Нельзя второй раз взять младшие карты или загрузить подменённый порт', () => {
  const s = V.create();
  V.next(s, 'roll');
  V.next(s, 'small');
  const before = saved(s);
  assert.throws(() => V.next(s, 'small'));
  assert.equal(saved(s), before);
  s.pages[0].port++;
  assert.throws(() => V.restore(saved(s)));
  s.pages[0].port--;
  s.small[0] = '<div>';
  assert.throws(() => V.restore(saved(s)));
});
