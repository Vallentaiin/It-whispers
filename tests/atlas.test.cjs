const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const source = name => readFileSync(join(__dirname, '..', name), 'utf8');
const { World, Atlas } = vm.runInNewContext(source('world.js') + '\n' + source('atlas.js') + '\n;({ World, Atlas })');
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
      assert.ok(person.yes && person.no, person.name);
    }
  }
  assert.deepEqual(counts, { 'Пассажиры': 12, 'Контрагенты': 18, 'Крупняк': 7, 'Легенды': 11, 'Местные': 97 });
  const roana = people.find(p => p.name === 'Роана Ауэра');
  assert.ok(roana.anywhere && roana.tags.includes('археология'));
  assert.ok(harbors['Пенллн'].featured.includes(roana.name));
  assert.ok(!harbors['Глокрр'].featured.includes(roana.name));
});
