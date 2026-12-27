'use strict';
function createDirectory({ ports, modal, safe, btn, dialog, coalitions, sources, showList }) {
  const { harbors, people } = Atlas;
  const local = 'Местные';
  const categories = ['Пассажиры', 'Контрагенты', 'Крупняк', 'Легенды', local];
  const normal = (s) => s.toLowerCase().replaceAll('ё', 'е').replaceAll('пэн', 'пен').replace(/[^а-я0-9]/g, '');
  const portNames = ports.map(p => p.name);
  const unique = values => [...new Set(values)].sort((a,b) => a.localeCompare(b, 'ru'));
  const listed = people.map((p, id) => {
    const featured = portNames.filter(name => harbors[name].featured.includes(p.name));
    const exact = [...new Set([...(p.anywhere ? [] : p.places), ...featured])];
    const affiliation = coalitions[p.group];
    const search = normal([p.name, p.headline, p.ethnic, affiliation?.name, affiliation?.alias,
      ...p.tags, ...p.places, ...featured].join(' '));
    return { ...p, id, featured, exact, search };
  });
  const places = unique(listed.flatMap(p => p.exact).filter(name => !portNames.includes(name)));
  const tags = unique(listed.flatMap(p => p.tags));
  const options = (values) => values.map(v => `<option value="${safe(v)}">${safe(v)}</option>`).join('');
  const peopleAt = (name) => listed.filter(p => p.exact.includes(name));
  const blank = () => ({ q: '', category: '', place: '', tag: '' });
  let filters = blank(), scroll = 0, skipRoaming = false;
  const alignments = `<details><summary>Как читать приверженность</summary>
    <p>Порядочность (+пор) означает верность общим правилам, нигилизм (+ни) ставит выше них личную волю.
    Непосредственность (+неп) означает привычку действовать лично, манипулятивность (+ман) — склонность добиваться своего чужими руками.</p></details>`;
  function description(paragraphs) {
    return `<div class="description">${paragraphs.map(text => `<p>${safe(text)}</p>`).join('')}</div>`;
  }
  function list(items) {
    return `<ul>${items.map(text => `<li>${safe(text)}</li>`).join('')}</ul>`;
  }
  function motives(blocks) {
    return blocks.map(({ title, items }) =>
      `<section class="motives"><h3>${safe(title)}</h3>${list(items)}</section>`
    ).join('');
  }
  function link(p, suffix = '') {
    return `<button class="person-link" data-do="person" data-id="${p.id}">${p.name}${suffix}</button>`;
  }
  function groupLink(id) {
    return `<button class="text-btn" data-do="group" data-id="${id}">${coalitions[id].name}</button>`;
  }
  function portArticle(n) {
    const a = harbors[n.name];
    const contacts = peopleAt(n.name);
    const group = (title, items) => items.length ?
      `<h3>${title}</h3><div class="chips">${items.map(p => link(p)).join('')}</div>` : '';
    return `<h3>${safe(a.heading)}</h3>${description(a.paragraphs)}
      <section class="sights"><h3>Достопримечательности:</h3>${list(a.sights)}</section>
      <p class="sample">Влияние в порту — ${groupLink(control.get(n.name))}</p>
      <h3>Слухи у причала</h3><p>${n.rumor}</p>
      ${group('Местные жители',contacts.filter(p=>p.category===local))}
      ${group('Порт назван в досье',contacts.filter(p=>p.category!==local && p.places.includes(n.name)))}
      ${group('Также упомянуты в статье порта',contacts.filter(p=>!p.places.includes(n.name)))}
      <p><button class="text-btn" data-do="directory" data-id="${n.id}">Все связи порта · ${contacts.length}</button>
      &nbsp; · &nbsp; <button class="text-btn" data-do="directory" data-id="any">Кого можно встретить в любом порту</button></p>
      <p class="sources">${source(0,'Порты и гавани')} · ${source(2,'Популярные порты')}</p>`;
  }
  const source = (i,text,anchor) => `<a href="${anchor ? sources[i].split('#')[0] + '#' + anchor : sources[i]}" target="_blank" rel="noopener">${text} ↗</a>`;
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
            <b>${p.name} ↗</b><span>${safe(p.headline)}</span><small>${p.category===local ? p.places[0] : p.tags.join(' · ')}${group(p)}</small>
          </button>`).join('')}</div>`;
      }).join('') : '<p>По этим условиям никого не нашлось.</p>');
  }
  function bindFields(state, update, queryId) {
    for (const key of Object.keys(state)) {
      const field = document.getElementById(key === 'q' ? queryId : key);
      field.value = state[key];
      field.oninput = () => { state[key] = field.value; update(); };
    }
  }
  function bind() {
    bindFields(filters, () => { scroll = 0; renderMatches(); }, 'findPerson');
    document.getElementById('skipRoaming').onchange = e => {
      skipRoaming = e.target.checked;
      renderMatches();
    };
    renderMatches();
    dialog.scrollTop = scroll;
  }
  function person(id, back) {
    const p = listed[id];
    if (dialog.querySelector('#findPerson')) scroll = dialog.scrollTop;
    const location = name => {
      const n = ports.find(x=>x.name===name);
      if (n) return `<button class="text-btn" data-do="port" data-id="${n.id}">${name}</button>`;
      return `<button class="text-btn" data-do="placeLink" data-id="${p.anywhere?'any':name}">${name}</button>`;
    };
    const extra=p.featured.filter(v=>!p.places.includes(v));
    const fields = [['Этнос',p.ethnic],['Идентичность',p.pronouns],['Места',p.places.map(location).join(', ')],
      ['Статьи портов',extra.map(location).join(', ')],['Приверженность',p.values],
      ['Связи',p.group ? groupLink(p.group) + (p.former ? ' (ранее)' : '') : '']];
    modal(p.name,`<div class="counts">${back || btn('people','← К списку','','text-btn')}${p.category}</div>
      ${p.category === local ? '' : `<h3>${safe(p.headline)}</h3>`}
      <dl class="facts">${fields.filter(([,v])=>v).map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
      <div class="chips">${p.tags.map(t=>`<button class="person-link" data-do="tagLink" data-id="${safe(t)}"># ${t}</button>`).join('')}</div>
      ${description(p.bio)}
      ${p.motives ? motives(p.motives) + alignments : ''}
      <p class="sources">${p.category===local?source(0,'Местные жители'):source(1,'Персонажи')}</p>`, 'detail');
  }
  function open(filter = {}) {
    filters = { ...blank(), ...filter };
    skipRoaming = false;
    scroll = 0;
    showList('people');
  }
  const control = new Map();
  const groups = Object.entries(coalitions).map(([id, g]) => {
    for (const base of g.bases) control.set(base, id);
    const contacts = listed.filter(p => p.group === id);
    const search = normal([g.name, g.alias, g.headline, ...g.tags, ...g.bases, ...contacts.map(p => p.name)].join(' '));
    return { ...g, id, contacts, search };
  });
  const areas = [...new Set(groups.map(g => g.area))];
  const subjects = unique(groups.flatMap(g => g.tags));
  const otherBases = unique([...control.keys()].filter(name => !portNames.includes(name)));
  const groupFilters = { q: '', area: '', base: '', subject: '' };
  let groupScroll = 0;
  function groupControls() {
    return `<div class="group-title"><h3>Влиятельные коалиции</h3>${source(3, 'Вики · 3.3')}</div>
      <div class="filters group-filters">
        <input type="search" id="findGroup" aria-label="Поиск организаций" placeholder="Название или персона">
        <select id="area" aria-label="Область"><option value="">Все области</option>${options(areas)}</select>
        <select id="base" aria-label="Оплот"><option value="">Все оплоты</option><option value="none">Без оплота</option>
          <optgroup label="Порты путешествия">${options(portNames)}</optgroup>
          <optgroup label="За пределами маршрута">${options(otherBases)}</optgroup></select>
        <select id="subject" aria-label="Метка организации"><option value="">Все метки</option>${options(subjects)}</select>
      </div>
      <div class="counts"><span role="status" id="groupCount"></span>${btn('resetGroups','Сбросить фильтры','','text-btn')}</div>
      <div id="groupMatches"></div>`;
  }
  function renderGroups() {
    const { q, area, base, subject } = groupFilters;
    const query = normal(q);
    const rows = groups.filter(g => (!area || area === g.area)
      && (!base || (base === 'none' ? !g.bases.length : g.bases.includes(base)))
      && (!subject || g.tags.includes(subject)) && g.search.includes(query));
    document.getElementById('groupCount').textContent = 'Найдено · ' + rows.length;
    document.getElementById('groupMatches').innerHTML = areas.map(name => {
      const batch = rows.filter(g => g.area === name);
      if (!batch.length) return '';
      return `<h3>${name} · ${batch.length}</h3><div class="people-grid">${batch.map(g =>
        `<button class="person coalition" data-do="group" data-id="${g.id}">
          <b>${g.name} ↗</b><span>${safe(g.headline)}</span><small>${g.tags.join(' · ')}</small></button>`
      ).join('')}</div>`;
    }).join('') || '<p>По этим условиям организаций не нашлось.</p>';
  }
  function bindGroups() {
    bindFields(groupFilters, () => { groupScroll = 0; renderGroups(); }, 'findGroup');
    renderGroups();
    dialog.scrollTop = groupScroll;
  }
  function openGroups(subject = '') {
    Object.assign(groupFilters, { q: '', area: '', base: '', subject });
    groupScroll = 0;
    showList('groups');
  }
  function groupDetails(id, back) {
    if (dialog.querySelector('#findGroup')) groupScroll = dialog.scrollTop;
    const g = groups.find(item => item.id === id);
    const home = btn('groups','← Все организации','','text-btn');
    const bases = g.bases.map(name => {
      const port = ports.find(p => p.name === name);
      return port ? `<button class="text-btn" data-do="port" data-id="${port.id}">${name}</button>` : name;
    });
    modal(g.name,`
      <div class="counts">${back || home}<span>Вики · 3.3</span></div>
      <h3>${safe(g.headline)}</h3>
      ${g.alias && !g.name.includes(g.alias) ? `<p class="sample">${g.alias}</p>` : ''}
      <p class="motto">${safe(g.motto)}</p>
      <dl class="facts">
        <dt>Область</dt><dd>${g.area}</dd>
        <dt>Оплоты</dt><dd>${bases.join(', ') || 'Нет постоянного оплота'}</dd>
        <dt>Приверженность</dt><dd>${g.values}</dd>
      </dl>
      <div class="chips">${g.tags.map(t => `<button class="person-link" data-do="groupTag" data-id="${safe(t)}"># ${t}</button>`).join('')}</div>
      ${description(g.story)}
      ${motives(g.motives)}
      ${g.contacts.length ? `<h3>Связанные персонажи</h3><div class="chips">${g.contacts.map(p =>
        link(p, p.former ? ' (ранее)' : '')).join('')}</div>` : ''}
      ${g.related?.length ? `<h3>См. также</h3><p>${g.related.map(groupLink).join(' · ')}</p>` : ''}
      ${alignments}
      <div class="counts article-foot">${home}${source(3,'Статья в вики',g.anchor)}</div>`, 'detail');
  }
  return { controls, bind, open, person, portArticle, groupControls, bindGroups, openGroups, groupDetails };
}
