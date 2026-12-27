const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const source = name => readFileSync(join(__dirname, '..', name), 'utf8');
const { World, Atlas, Coalitions } = vm.runInNewContext(
  ['world.js', 'atlas.js', 'coalitions.js'].map(source).join('\n') + '\n;({ World, Atlas, Coalitions })',
);
const { people, harbors } = Atlas;

test('Каждая сумма шести кубиков ведёт к статье, жителям и существующим ссылкам', () => {
  const names = new Set(people.map(person => person.name));
  assert.equal(names.size, people.length, 'Два досье имеют одно и то же имя');
  assert.equal(Object.keys(harbors).length, 31);
  for (let id = 6; id <= 36; ++id) {
    const { name } = World.port(id);
    const article = harbors[name];
    assert.ok(article?.paragraphs.length && article.sights.length, name);
    for (const contact of article.featured) assert.ok(names.has(contact), name + ' → ' + contact);
    assert.ok(people.some(p => p.category === 'Местные' && p.places.includes(name)), name);
  }
});

test('Категории и места встреч сохраняют разницу между упоминанием и постоянной привязкой', () => {
  const counts = {};
  for (const person of people) {
    counts[person.category] = (counts[person.category] || 0) + 1;
    assert.ok(person.bio.length && person.tags.length && person.places.length, person.name);
    if (person.category === 'Местные') {
      for (const port of person.places) assert.ok(Object.hasOwn(harbors, port), person.name);
    } else {
      assert.ok(person.motives, person.name);
    }
  }
  assert.deepEqual(counts, { 'Пассажиры': 12, 'Контрагенты': 18, 'Крупняк': 7, 'Легенды': 11, 'Местные': 97 });
  const roana = people.find(p => p.name === 'Роана Ауэра');
  assert.ok(roana.anywhere && roana.tags.includes('археология'));
  assert.ok(harbors['Пенллн'].featured.includes(roana.name));
  assert.ok(!harbors['Глокрр'].featured.includes(roana.name));
});

test('Полные статьи сохраняют вступления, последние абзацы и детали из обоих справочников портов', () => {
  const glokr = harbors['Глокрр'];
  assert.equal(glokr.heading, 'Центр машиностроения и судостроения.');
  assert.match(glokr.paragraphs.at(-1), /бурлящий котёл социального напряжения\.$/);
  assert.match(harbors['Квинф'].paragraphs.at(-1), /^И хотя порт Квинф/);
  assert.ok(harbors['Сланк'].sights.some(text => text.startsWith('Багровые рифы')));
  const roana = people.find(p => p.name === 'Роана Ауэра');
  assert.equal(roana.bio.length, 4);
  assert.match(roana.bio[1], /информационные лагуны/);
  assert.match(roana.bio.at(-1), /зашифрованную корреспонденцию\.$/);
  const local = people.find(p => p.name === 'Абгэл Бррлън');
  assert.match(local.bio[0], /^Абгэл Бррлън, лидер профсоюза\..*в истории;$/);
  assert.equal(Coalitions.ministry.story.length, 3);
  assert.match(Coalitions.ministry.story.at(-1), /хоть сколько-нибудь более прозрачной\.$/);
  for (const g of Object.values(Coalitions)) assert.match(g.motto, /^Девиз: /, g.name);
});

test('У коалиций и персонажей сохранены отдельные авторские списки намерений', () => {
  const entries = [...Object.values(Coalitions), ...people.filter(p => p.category !== 'Местные')];
  for (const { name, motives } of entries) {
    assert.equal(motives.length, 2, name);
    assert.match(motives[0].title, / (хочет|хотят):?$/, name);
    assert.match(motives[1].title, / не (хочет|хотят):?$/, name);
    for (const { items } of motives) {
      assert.ok(Array.isArray(items) && items.length >= 4, name);
      assert.ok(items.every(text => typeof text === 'string' && text.trim().length), name);
    }
  }
  const [yes, no] = Coalitions.ministry.motives;
  assert.equal(yes.items.length, 5);
  assert.equal(no.items.length, 5);
  assert.equal(yes.items[2], 'пренебрегать вашими интересами;');
  assert.equal(no.items.at(-1), 'урезания бюджетов.');
  assert.equal(people.find(p => p.name === 'Роана Ауэра').motives[1].items.at(-1), 'вести точный учёт затрат.');
});

test('Оплоты коалиций согласованы с маршрутом и не дублируют друг друга', () => {
  const all = Object.values(Coalitions);
  assert.equal(all.length, 24);
  assert.equal(new Set(all.map(g => g.anchor)).size, all.length);
  assert.equal(all.filter(g => !g.bases.length).length, 8);
  for (const [id, g] of Object.entries(Coalitions)) {
    for (const related of g.related || []) {
      assert.notEqual(id, related);
      assert.ok(Object.hasOwn(Coalitions, related), id + ' → ' + related);
    }
  }
  for (const { name } of World.ports) {
    assert.equal(all.filter(g => g.bases.includes(name)).length, 1, name);
  }
  assert.ok(Coalitions.ministry.bases.includes('Глокрр'));
  assert.ok(Coalitions.cabinet.bases.includes('Квинф'));
  assert.ok(Coalitions.pact.bases.includes('Костегрыз'));
  assert.ok(!World.ports.some(p => p.name === 'Костегрыз'));
});

test('Отдельно отмечены нынешние и прежние связи персонажей с организациями', () => {
  const linked = people.filter(p => p.group);
  assert.equal(linked.length, 44);
  for (const p of linked) assert.ok(Object.hasOwn(Coalitions, p.group), p.name);
  assert.equal(linked.find(p => p.name === 'Роана Ауэра').group, 'cabinet');
  const former = linked.find(p => p.name === 'Мэйли Ффллнг');
  assert.equal(former.group, 'witnesses');
  assert.ok(former.former);
  assert.ok(!people.find(p => p.name === 'Тунку Ватоко').group);
});
