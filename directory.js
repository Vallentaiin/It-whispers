'use strict';
function createDirectory({ ports, modal, safe, btn, sources, showList }) {
  const { harbors, people } = Atlas;
  const local = 'Местные';
  const categories = ['Пассажиры', 'Контрагенты', 'Крупняк', 'Легенды', local];
  const normal = (s) => s.toLowerCase().replaceAll('ё', 'е').replaceAll('пэн', 'пен').replace(/[^а-я0-9]/g, '');
  const portNames = ports.map(p => p.name);
  const unique = values => [...new Set(values)].sort((a,b) => a.localeCompare(b, 'ru'));
  const listed = people.map((p, id) => {
    const featured = portNames.filter(name => harbors[name].featured.includes(p.name));
    const exact = [...new Set([...p.places.filter(name => !p.anywhere), ...featured])];
    const search = normal([p.name, p.headline, p.ethnic, p.links, ...p.tags, ...p.places, ...featured].join(' '));
    return { ...p, id, featured, exact, search };
  });
  const places = unique(listed.flatMap(p => p.exact).filter(name => !portNames.includes(name)));
  const tags = unique(listed.flatMap(p => p.tags));
  const options = (values) => values.map(v => `<option value="${safe(v)}">${safe(v)}</option>`).join('');
  const peopleAt = (name) => listed.filter(p => p.exact.includes(name));
  const blank = () => ({ q: '', category: '', place: '', tag: '' });
  let filters = blank(), scroll = 0, skipRoaming = false;
  function link(p, origin = '') {
    return `<button class="person-link" data-do="person" data-id="${p.id}" data-from="${origin}">${p.name}</button>`;
  }
  function portArticle(n) {
    const a = harbors[n.name];
    const contacts = peopleAt(n.name);
    const group = (title, items) => items.length ?
      `<h3>${title}</h3><div class="chips">${items.map(p => link(p,n.id)).join('')}</div>` : '';
    return `<h3>${a.heading}</h3>${a.paragraphs.map(t=>`<p>${t}</p>`).join('')}
      <p class="sample">Влияние в порту — ${a.control}</p>
      <h3>Достопримечательности</h3><ul>${a.sights.map(t=>`<li>${t}</li>`).join('')}</ul>
      <h3>Слухи у причала</h3><p>${n.rumor}</p>
      ${group('Местные жители',contacts.filter(p=>p.category===local))}
      ${group('Порт назван в досье',contacts.filter(p=>p.category!==local && p.places.includes(n.name)))}
      ${group('Также упомянуты в статье порта',contacts.filter(p=>!p.places.includes(n.name)))}
      <p><button class="text-btn" data-do="directory" data-id="${n.id}">Все связи порта · ${contacts.length}</button>
      &nbsp; · &nbsp; <button class="text-btn" data-do="directory" data-id="any">Кого можно встретить в любом порту</button></p>
      <p class="sources">${source(0,'Порты и гавани')} · ${source(2,'Популярные порты')}</p>`;
  }
  const source = (i,text) => `<a href="${sources[i]}" target="_blank" rel="noopener">${text} ↗</a>`;
  function controls() {
    return `<div class="filters"><input id="findPerson" type="search" aria-label="Поиск персонажей" placeholder="Поиск персон">
      <select id="category" aria-label="Категория"><option value="">Все категории</option>${options(categories)}</select>
      <select id="place" aria-label="Место встречи"><option value="">Все места</option><option value="any">В любом порту</option>
      <optgroup label="Прямые связи с портом">${options(portNames)}</optgroup><optgroup label="Прочие места и области">${options(places)}</optgroup></select>
      <select id="tag" aria-label="Метка"><option value="">Все метки</option>${options(tags)}</select></div>
      <div class="counts"><span role="status" id="found"></span>${btn('resetFilters','Сбросить фильтры','','text-btn')}</div>
      <label class="exclude"><input type="checkbox" id="skipRoaming"> Скрыть тех, кто бывает в любом порту</label>
      <div id="matches"></div>`;
  }
  function renderMatches() {
    const {q, category, tag, place} = filters;
    const search = normal(q);
    const skip = document.getElementById('skipRoaming');
    skip.disabled = place === 'any';
    skip.checked = !skip.disabled && skipRoaming;
    const rows = listed.filter(p => (!skip.checked || !p.anywhere) && (!category || p.category === category) && (!tag || p.tags.includes(tag))
      && (!place || (place === 'any' ? p.anywhere : p.exact.includes(place)))
      && (!search || p.search.includes(search)));
    document.getElementById('found').textContent = 'Найдено · ' + rows.length;
    const group = (p) => place && place !== 'any' && p.category !== local ?
      (p.places.includes(place) ? ' · в досье' : ' · в статье порта') : '';
    document.getElementById('matches').innerHTML = (place && place !== 'any' ?
      '<p class="sample">Показаны прямые связи. Для странников без привязки выберите «В любом порту».</p>' : '') +
      (rows.length ? categories.map(c => {
        const batch = rows.filter(p => p.category===c);
        if (!batch.length) return '';
        return `<h3>${c} · ${batch.length}</h3><div class="people-grid">${batch.map(p => `
          <button data-do="person" data-id="${p.id}" class="person">
            <b>${p.name} ↗</b><span>${p.headline}</span><small>${p.category===local ? p.places[0] : p.tags.join(' · ')}${group(p)}</small>
          </button>`).join('')}</div>`;
      }).join('') : '<p>По этим условиям никого не нашлось.</p>');
  }
  function bind() {
    for (const [k,v] of Object.entries(filters)) {
      const field = document.getElementById(k==='q'?'findPerson':k);
      field.value = v;
      field.oninput = () => { filters[k] = field.value; scroll=0; renderMatches(); };
    }
    document.getElementById('skipRoaming').onchange = e => {
      skipRoaming = e.target.checked;
      renderMatches();
    };
    renderMatches();
    document.getElementById('dialog').scrollTop = scroll;
  }
  function person(id, from) {
    const p = listed[id];
    const home = from ? ports.find(n=>n.id===+from) : null;
    if (!home) scroll = document.getElementById('dialog').scrollTop;
    const back = home ? `<button class="text-btn" data-do="port" data-id="${home.id}">← ${home.name}</button>` :
      btn('people','← К списку','','text-btn');
    const location = name => {
      const n = ports.find(x=>x.name===name);
      if (n) return `<button class="text-btn" data-do="port" data-id="${n.id}">${name}</button>`;
      return `<button class="text-btn" data-do="placeLink" data-id="${p.anywhere?'any':name}">${name}</button>`;
    };
    const extra=p.featured.filter(v=>!p.places.includes(v));
    const fields = [['Этнос',p.ethnic],['Идентичность',p.pronouns],['Места',p.places.map(location).join(', ')],
      ['Статьи портов',extra.map(location).join(', ')],['Приверженность',p.values],['Связи',p.links]];
    modal(p.name,`<div class="counts">${back}${p.category}</div><h3>${p.headline}</h3>
      <dl class="facts">${fields.filter(([,v])=>v).map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
      <div class="chips">${p.tags.map(t=>`<button class="person-link" data-do="tagLink" data-id="${safe(t)}"># ${t}</button>`).join('')}</div>
      ${p.bio.map(t=>`<p>${t}</p>`).join('')}
      ${p.yes ? `<h3>Чего хочет</h3><p>${p.yes}</p><h3>Чего избегает</h3><p>${p.no}</p>
        <details><summary>Как читать приверженность</summary><p>+неп — непосредственность, +ман — манипулятивность, +пор — порядочность, +ни — нигилизм.</p></details>`:''}
      <p class="sources">${p.category===local?source(0,'Местные жители'):source(1,'Персонажи')}</p>`, 'detail');
  }
  function open(filter = {}) {
    filters = { ...blank(), ...filter };
    skipRoaming = false;
    scroll = 0;
    showList();
  }
  return { controls, bind, open, person, portArticle };
}
