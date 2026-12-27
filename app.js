'use strict';
(() => {
  const SOURCES = [
    'https://spaceli.io/lbyF4aeGP6sQPsKgz0XI/s/-OfLpqHAtmHSS8NdPrR8/p/1keHQDtHrur43bmsC_IoW_s-kQUwargiPBIguz26SkkY#h.ujxm8he1na7k',
    'https://spaceli.io/lbyF4aeGP6sQPsKgz0XI/s/-OfLpqHAtmHSS8NdPrR8/p/1enFokwk1RoDTnFH5WzlG8XeKJ2wQ6riUWpBV9VV4tRw#h.1snnof9jppt0',
    'https://spaceli.io/lbyF4aeGP6sQPsKgz0XI/s/-OfLpqHAtmHSS8NdPrR8/p/12ct5DX9ugF7ALfqSy-u6eEGDBNt_LSKLax7_N-3km3Y#h.ujxm8he1na7k',
    'https://spaceli.io/lbyF4aeGP6sQPsKgz0XI/s/-OfLpqHAtmHSS8NdPrR8/p/1K4ZxS9SzVAw4VaDcGdsuiluxPgQXDxkgTcMSGQpK72Q#h.wam0otx1ujjy',
  ];
  const V = Voyage,
    W = World,
    A = TableArt,
    $ = (id) => document.getElementById(id);
  const { icon } = A,
    { port, ports } = W,
    dialog = $('dialog');
  const key = 'it-whispers.v1',
    pad = (n) => String(n).padStart(2, '0');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let state,
    busy = false,
    notice = '',
    pending;
  const safe = (v) =>
    String(v)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const getPage = () => V.active(state);
  const who = () => getPage()?.losses[0] || getPage();
  const speechCount = () => state.pages.length - Number(['small', 'large', 'write'].includes(state.phase));
  const btn = (action, text, sym = '', css = 'primary') =>
    `<button class="${css}" data-do="${action}">${sym ? icon(sym) : ''}${text}</button>`;
  const caption = (text) => `<div class="cap">${text}</div>`;
  const title = (text) => `<h2>${text}</h2>`;
  const photo = (id, label, cls = '') =>
    `<button class="photo ${cls}" data-do="port" data-id="${id}" aria-label="Подробнее · ${label}"><img src="assets/ports/${id}.webp" alt="${label}"></button>`;
  const cut = (text) => `<div class="ornament">${text}</div>`;
  const split = (left, right) =>
    `<article class="leaf verso">${left}</article><article class="leaf recto">${right}</article>`;
  const row = (text, action, index) =>
    `<button class="row" data-do="${action}" data-id="${index}">${text}${icon('arrow')}</button>`;
  const card = (c) =>
    `<button class="showCard" data-do="card" data-id="${c}" title="${A.meaning(c)}">${A.face(c)}</button>`;
  const region = (p) => `${pad(p.id)} &nbsp;·&nbsp; ${p.region}`;
  function entries() {
    return state.pages.flatMap((p, i) => [
      { ...p, no: i + 1 },
      ...p.losses.map((l) => ({ ...l, no: i + 1, loss: true, face: p.jokers[0] })),
    ]);
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(state));
      if (!notice) $('status').textContent = state.pages.length ? 'Сохранено в этом браузере' : '';
    } catch {
      notice = 'Автосохранение недоступно. Сохраните партию в JSON.';
    }
    if (notice) $('status').textContent = notice;
  }
  const play = createPlayer(key, icon);
  function intro() {
    return split(
      `<div class="portrait"><img src="assets/tunku.webp" alt="Тунку Ватоко у борта"></div>
    ${title('Тунку Ватоко')} ${caption('Наречённая')}
    <p class="ink">Сегодня я снова слышала Море. Оно плакало во тьме и называло имена тех, кого ещё можно спасти.</p>`,
      `${cut('✦')}${title('Первая вахта')}
    <p class="lead">Вы — последняя из рода пророчиц. Пока Море ещё говорит с вами, несите его весть с острова на остров.</p>
    <div class="steps"><p>${icon('dice')}<span>Шесть кубиков укажут порт.</span></p>
    <p>${icon('book')}<span>Карты подскажут три темы и&nbsp;масштаб пророчества.</span></p>
    <p>${icon('pen')}<span>Запишите своими словами, что услышали в шуме волн.</span></p></div>
    ${btn('roll', 'Бросить кубики', 'dice')}`,
    );
  }
  function end() {
    return split(
      `${photo(37, 'Последний переход')}${title('Шестнадцатая речь')}<p class="ink">В тот раз Море умолкло.<br>И Тунку вместе с ним.</p>`,
      `${cut('✦')}${title('Последний лист')}<p class="lead">Тунку Ватоко убили, пока она произносила последнее пророчество. Тех, кто это сделал, так и не нашли.</p>
    <p>Потрёпанная книжка попала в руки сочинителя. В ваши руки. Шестнадцать речей, два погибших порта. И место для того, что вы однажды об этом напишете.</p>
    ${btn('journal', 'Читать дневник', 'book')}${btn('print', 'Распечатать записи', '', 'link')}`,
    );
  }
  function themes(p) {
    return `<div class="themes">${p.cards.map((c, i) => `<div><em>${['I', 'II', 'III'][i]}</em><b class="s${A.suit(c)}">${c[0]}</b>${A.meaning(c)}</div>`).join('')}</div>`;
  }
  function layout(p) {
    const n = port(p.port),
      visit = V.visited(state).filter((i) => i === n.id).length;
    const heading = `${caption('Вахта ' + pad(state.pages.length) + (visit > 1 ? ' · Визит ' + visit : ''))}${title(n.name)}`;
    const deck = `<div class="lineup">${p.cards.map(card).join('')}${p.face ? card(p.face) : p.jokers.map(card).join('')}</div>`;
    const big = p.face
      ? `<button class="scale" data-do="scale"><b>${W.ranks[A.rank(p.face)][0]}</b> · ${A.meaning(p.face)} ${icon('help')}</button>`
      : '';
    const cursed = p.jokers.length
      ? `<button class="omen" data-do="card" data-id="${p.jokers[0]}">✦ Джокер · Предвестие гибели</button>`
      : '';
    let left = heading + deck + themes(p) + big + cursed;
    let right = '';
    if (state.phase === 'small') {
      left = heading + photo(n.id, n.name) + `<p>${n.story}</p>`;
      right = `${cut('I')}${title('Темы речи')}<p class="lead">${p.cards.length ? 'От прошлой речи осталась последняя карта. Она откроет новое пророчество.' : 'Откройте три младшие карты. Их масти подскажут, о чём говорить и в каком порядке.'}</p>
    ${p.cards.length ? `<div class="carried">${card(p.cards[0])}${A.meaning(p.cards[0])}</div>` : `<div class="suitline">♠ <span>♥ ♦</span> ♣</div>`}
    ${btn('small', p.cards.length ? 'Открыть две карты' : 'Открыть три карты', 'arrow')}`;
    } else if (state.phase === 'large') {
      right = `${cut('II')}${title(cursed ? 'Катастрофа' : 'Масштаб речи')}
      ${A.eye}<p class="lead">${cursed ? 'Остров, куда вы направитесь отсюда, погибнет. Вплетите это предчувствие в нынешнюю речь. Откройте ещё одну карту для масштаба.' : 'Кого коснутся ваши слова? Судьбу нескольких слушателей или целого государства определит старшая карта.'}</p>
      ${btn('large', cursed ? 'Узнать масштаб' : 'Открыть старшую', 'arrow')}`;
    } else if (state.phase === 'write') {
      right = writing(p.text, false, !!cursed);
    } else if (state.phase === 'doom') {
      right = `${cut('✦')}${title('Следующий порт')}${A.eye}
      <p class="lead">Речь произнесена. Бросьте шесть кубиков, чтобы узнать, к какому острову держала путь Тунку. Когда она доберётся до него, там останется лишь Море.</p>
      ${btn('doom', 'Бросить кубики', 'dice')}`;
    } else if (state.phase === 'loss') {
      const dead = port(p.losses[0].port);
      left = `${caption('Остров погиб')}${title('<s>' + dead.name + '</s>')}${photo(dead.id, dead.name, 'dead')}<p class="ink">Я шла сюда из порта ${n.name}. На месте острова осталась одна вода.</p>${cursed}`;
      right = writing(p.losses[0].text, true);
    } else {
      const loss = p.losses[0],
        log = loss || p;
      if (loss)
        left = `${caption('Погибший порт')}${title('<s>' + port(loss.port).name + '</s>')}${photo(loss.port, port(loss.port).name, 'dead')}${cursed}`;
      right = `${caption('Запись ' + pad(entries().length))}<div class="ink written ruled">${safe(log.text)}</div>${btn('journal', 'Перечитать дневник', '', 'link')}${btn('roll', 'Бросить кубики', 'dice')}`;
    }
    return split(left, right);
  }
  function writing(value, loss, marked) {
    return `<div class="write-head">${title(loss ? 'Гибель порта' : 'Моя речь')}<button data-do="expand" class="expand" title="Открыть большой лист">На весь лист ↗</button></div>
    ${!loss ? `<div class="hints" aria-label="Подсказки">${W.hints.map((s) => `<span>${s}</span>`).join('')}</div>` : ''}
    ${marked ? '<div class="warning">Вплетите предчувствие гибели в речь.</div>' : ''}
    <textarea id="note" class="ink ruled" aria-label="${loss ? 'Запись о гибели' : 'Текст пророчества'}" placeholder="${loss ? 'Мы искали огни порта…' : 'В эту вахту…'}" spellcheck="true">${safe(value)}</textarea>
    ${btn(loss ? 'loss' : 'write', loss ? 'Завершить запись' : marked ? 'Завершить речь' : state.pages.length === V.last ? 'Завершить дневник' : 'Завершить запись', 'pen')}`;
  }
  function render() {
    const p = getPage(),
      n = port(who()?.port),
      pre = !p;
    $('spread').innerHTML = pre ? intro() : state.phase === 'end' ? end() : layout(p);
    $('spread').dataset.phase = pre ? 'intro' : state.phase;
    const result = who();
    const doomed = state.phase === 'doom';
    $('dice').innerHTML = A.dice(result?.dice || [3, 5, 1, 6, 2, 4]);
    $('dice').dataset.do = doomed ? 'doom' : 'roll';
    $('dice').disabled = !doomed && state.phase !== 'roll';
    $('dice').setAttribute('aria-label', doomed ? 'Бросить кубики для погибшего порта' :
      result?.dice ? `Кубики ${result.dice.join(', ')}. Сумма ${result.port}` : 'Бросить шесть кубиков');
    $('sum').textContent = result?.dice ? `= ${result.port}` : '';
    for (const id of ['small', 'large']) $(id).innerHTML = A.deck(id, state[id].length, state.phase === id);
    $('meter').innerHTML =
      `<button class="register" data-do="journal">${cut(icon('pen'))}<span>Пророчества <b>${speechCount()} / 16</b></span><span>Гибель портов <b>${V.lost(state).length} / 2</b></span></button>`;
    $('info').innerHTML = `<button class="info" data-do="${n ? 'port' : 'world'}" data-id="${n?.id || 37}">
    <img alt="" src="assets/ports/${n?.id || 37}.webp"><span class="info-title">${n?.name || 'Веа Туароа'}</span>
    <span class="info-sub">${n?.title || 'Об Укрытом море'} ${icon('arrow')}</span></button>`;
    if ($('note')) {
      const field = $('note'),
        action = field.nextElementSibling;
      field.value = who().text;
      action.disabled = !field.value.trim();
      field.oninput = () => {
        who().text = field.value;
        action.disabled = !field.value.trim();
        save();
      };
    }
  }
  function expandNote() {
    const field = $('note');
    const page = getPage();
    const loss = state.phase === 'loss';
    const name = port(who().port).name;
    modal(name, `<div class="write-context">${loss ? 'Гибель порта' :
      page.cards.map(c => c[0] + ' ' + A.meaning(c)).join(' · ') + ' · ' + A.meaning(page.face) + (page.jokers.length ? ' · Джокер' : '')}</div>
      <textarea class="ink ruled" id="longNote" aria-label="Запись на весь лист" placeholder="${field.placeholder}"></textarea>
      ${btn('close','К развороту','book')}`, 'long-sheet');
    const note = $('longNote');
    note.value = field.value;
    note.oninput = () => {
      field.value = note.value;
      field.oninput();
    };
    note.focus();
    note.setSelectionRange(field.selectionStart, field.selectionEnd);
    dialog.addEventListener('close', () => {
      field.focus({ preventScroll: true });
      field.setSelectionRange(note.selectionStart, note.selectionEnd);
      if (note.selectionEnd === note.value.length) field.scrollTop = field.scrollHeight;
    }, { once: true });
  }
  async function advance(action) {
    if (busy || action !== state.phase) return;
    busy = true;
    const carried = getPage()?.cards.length || 0;
    try {
      V.next(state, action);
      save();
      if ((action === 'roll' || action === 'doom') && !reduced.matches) {
        $('dice').innerHTML = A.dice(who().dice);
        $('sum').textContent = '';
        $('table').classList.add('rolling');
        await Promise.allSettled(A.tumble($('dice')));
      }
      render();
      if (!reduced.matches) {
        if (action === 'small' || action === 'large') {
          const cards = [...document.querySelectorAll('.lineup button')];
          const src = $(action).getBoundingClientRect();
          await Promise.allSettled(
            cards.slice(action === 'small' ? carried : -1).map((el, i) => {
              const dst = el.getBoundingClientRect();
              return el.animate(
                [
                  {
                    transform: `translate(${src.x + src.width / 2 - dst.x - dst.width / 2}px,${src.y + src.height / 2 - dst.y - dst.height / 2}px) rotateY(160deg) rotate(-17deg)`,
                    opacity: 0.1,
                  },
                  { transform: 'translate(0) rotateY(0)', opacity: 1 },
                ],
                { duration: 420, delay: i * 160, easing: 'ease-out', fill: 'backwards' },
              ).finished;
            }),
          );
        } else
          $('spread').animate(
            [
              { opacity: 0.3, transform: 'rotateY(-7deg)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 350 },
          );
      }
    } finally {
      busy = false;
      $('table').classList.remove('rolling');
    }
  }
  function modal(name, body, cls = '') {
    dialog.className = cls;
    dialog.innerHTML = `<div class="modal-head">${title(`<span id="modalTitle">${name}</span>`)}<button data-do="close" aria-label="Закрыть">${icon('close')}</button></div><div class="content">${body}</div>`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  const tabs = {
    scale: 'Масштаб',
    ports: 'Порты',
    people: 'Персоны',
    groups: 'Организации',
    deck: 'Колода',
    world: 'Мир',
    how: 'Правила',
  };
  const tabbar = (t) =>
    `<nav>${Object.entries(tabs)
      .map(([id, name]) => btn(id, name, '', id === t ? 'current' : ''))
      .join('')}</nav>`;
  const directory = createDirectory({ ports, modal, safe, btn, dialog, coalitions: Coalitions,
    sources: SOURCES, showList: guide });
  // Храним только путь между статьями, без копий иллюстраций и содержимого диалога.
  const trail = [];
  function showArticle(type, id) {
    if (!dialog.open || !dialog.classList.contains('article')) trail.length = 0;
    const seen = trail.findIndex(entry => entry.type === type && entry.id === id);
    if (seen >= 0) trail.length = seen + 1;
    else {
      if (trail.length) trail.at(-1).top = dialog.scrollTop;
      trail.push({ type, id, top: 0 });
    }
    const previous = trail.at(-2);
    const back = previous ? `<button class="text-btn" data-do="${previous.type}" data-id="${previous.id}"
      data-back>← ${safe(previous.name)}</button>` : '';
    const current = trail.at(-1);
    if (type === 'port') portDetails(+id, back);
    if (type === 'person') directory.person(+id, back);
    if (type === 'group') directory.groupDetails(id, back);
    dialog.classList.add('article');
    current.name = $('modalTitle').textContent;
    dialog.scrollTop = current.top;
  }
  function listPorts(q = '') {
    const normal = (str) =>
      str
        .toLowerCase()
        .replace(/пэн/g, 'пен')
        .replace(/[^а-я0-9]/g, '');
    const gone = V.lost(state);
    return (
      ports
        .filter((p) => normal(p.name + p.id + p.title + p.region).includes(normal(q)))
        .map(
          (p) =>
            `<button class="tile" data-do="port" data-id="${p.id}"><img src="assets/ports/${p.id}.webp" alt="" loading="lazy"><span>${pad(p.id)} &nbsp;${gone.includes(p.id) ? `<s>${p.name}</s>` : p.name}</span></button>`,
        )
        .join('') || '<p>Такого порта нет.</p>'
    );
  }
  function portDetails(id, back) {
    const n = port(id),
      sightings = state.pages.flatMap((p, i) => (p.port === id ? [i + 1] : []));
    modal(
      n.name,
      `${back}${caption(region(n) + (V.lost(state).includes(id) ? ' · Остров погиб' : ''))}<img class="view" src="assets/ports/${id}.webp" alt="${n.name}">
    ${directory.portArticle(n)}
    ${sightings.length ? `<p>Вахты в порту — ${sightings.join(', ')}</p>` : ''}
    ${btn('ports', 'Все порты', 'book', 'minor')}`,
      'detail',
    );
  }
  function cardDetails(c) {
    const r = A.rank(c),
      s = A.suit(c),
      j = c[0] === 'J';
    const info = j
      ? [
          'Джокер',
          'Прол',
          'Катастрофа',
          'Отразите предчувствие беды в этой речи. После речи бросьте кубики ещё раз. Опишите гибель выпавшего порта и острова.',
        ]
      : W.suits[s];
    modal(
      j ? 'Джокер' : r < 0 ? info[0] : W.ranks[r][0],
      `<div class="single">${A.face(c)}<div>
    <h3>${info[1]}</h3><p>${j ? 'У пролов короткая жизнь. На их труде держится благополучие олъмцев.' : info[4]}</p>
    <h3>${A.meaning(c)}</h3><p>${r >= 0 && !j ? W.ranks[r][2] : info[3]}</p>${btn(r >= 0 && !j ? 'scale' : 'deck', r >= 0 && !j ? 'О масштабе' : 'Вся колода', 'book', 'minor')}</div></div>`,
      'detail',
    );
  }
  function guide(tab) {
    let body = '';
    if (tab === 'ports')
      body = `<input type="search" id="search" placeholder="Поиск по порту, номеру или региону" aria-label="Найти порт"><div class="tiles" id="tiles">${listPorts()}</div>`;
    if (tab === 'people') body = directory.controls();
    if (tab === 'groups') body = directory.groupControls();
    if (tab === 'scale')
      body =
        `<p>Старшая карта показывает, чью судьбу изменит пророчество. Вот как один случай на Те’Ранге может разрастись от семейного спора до дела всего Союза.</p>` +
        W.ranks
          .map(
            ([n, d, t, e], i) =>
              `<section class="scale-row">${card(V.SUITS[i] + V.FACES[i])}<div><h3>${n} · ${d}</h3><p>${t}</p><p class="sample">${e}</p></div></section>`,
          )
          .join('') +
        btn('people', 'Кто может оказаться в толпе', 'arrow', 'minor') +
        btn('groups', 'Организации', 'arrow', 'minor');
    if (tab === 'deck')
      body =
        `<p>Масть младшей карты задаёт тему. Народ на карте — часть рисунка. Он не ограничивает выбор героев.</p>` +
        W.suits
          .map(
            ([name, folk, desc, prompt], i) =>
              `<section><h3>${V.SUITS[i]} ${name} · ${desc} ${folk.toLowerCase()}</h3><p>${prompt}</p><div class="gallery">${[2, 3, 4, 5, 6, 7, 8, 9, 10, ...V.FACES].map((v) => card(V.SUITS[i] + v)).join('')}</div></section>`,
          )
          .join('') +
        `<h3>Пролы · Джокеры</h3><div class="gallery">${V.JOKERS.map(card).join('')}</div>`;
    if (tab === 'world')
      body = `<img class="view" src="assets/ports/37.webp" alt="Веа Туароа"><h3>Веа Туароа</h3><p>Под пыльным сводом царят вечные сумерки. Дорогу через фиалковые воды показывают маяки и певчие. В глубине светится планктон, у набережных — вывески. Сюда пришёл век моторов, радио и джеза.</p><p>После Великой войны прошла дюжина приливов. Порты празднуют, верфи спускают корабли, а Тунку Ватоко слышит, как умирает Море. Она странствует по островам Союза, пытаясь предупредить тех, кто ещё готов слушать.</p>
    ${W.suits.map(([, folk, , , desc]) => `<p><b>${folk}.</b> ${desc}</p>`).join('')}
    <h3>Источники</h3><p>Неофициальная браузерная адаптация дневниковой игры «Оно шепчет» по миру <a href="https://ukrytoemore.ru/" target="_blank" rel="noopener">«Укрытое море. Благословенный прилив»</a>. Ex Nihilum Publishing. Иллюстрации для игры созданы заново.</p>
    <p class="sources">${['Порты и гавани', 'Персонажи', 'Популярные порты', 'Объединения'].map((t, i) => `<a href="${SOURCES[i]}" target="_blank" rel="noopener">${t}</a>`).join(' · ')}</p>`;
    if (tab === 'how')
      body = `<h3>Записная книжка Наречённой</h3>
    <p>Вы играете за Тунку Ватоко. Задача — оставить шестнадцать пророчеств и две отдельные записи о гибели островов.</p>
    <ol><li>Бросьте шесть кубиков. Корабль на грани означает шестёрку. Сумма укажет порт. В живые порты можно вернуться, погибшие выпадают из маршрута.</li>
    <li>Откройте три карты слева. Читайте масти по очереди. Повторите тему, если она выпала дважды. Третья карта перейдёт в следующую вахту первой.</li>
    <li>Карта справа определяет масштаб. Нажмите на карту, чтобы прочесть её смысл.</li>
    <li>Запишите речь от лица Тунку в правой части книжки. Шесть подсказок напоминают, о чём стоит оставить по предложению. Длину выбираете вы. Для длинного текста откройте «На весь лист».</li></ol>
    <h3>Джокер</h3><p>Отразите предчувствие беды в нынешней речи. После речи снова бросьте шесть кубиков. Следующий порт погибнет вместе с островом. Кубики исключают нынешний и уже погибшие порты. Запишите утрату отдельно, затем продолжайте путь.</p>
    <p>В этой версии два джокера подмешаны перед двумя разными речами из первых пятнадцати. За джокером всегда идёт карта масштаба. Шестнадцатая речь завершает путешествие.</p>
    <h3>Как сохранить записи</h3><p>Игра сохраняется в этом браузере. В «Дневнике» можно перечитать записи, распечатать их или скачать их в TXT. Для переноса самой игры с колодами сохраните JSON. В окне печати выберите сохранение в PDF.</p>`;
    modal('Энциклопедия', tabbar(tab) + body);
    if (tab === 'people') directory.bind();
    if (tab === 'groups') directory.bindGroups();
    if (tab === 'ports')
      $('search').oninput = (e) => {
        $('tiles').innerHTML = listPorts(e.target.value);
      };
  }
  function pageText(p) {
    const name = port(p.port).name;
    return `<section class="record">${caption('Вахта ' + pad(p.no) + (p.loss ? ' · Гибель порта' : ' · Пророчество'))}${title(p.loss ? `<s>${name}</s>` : name)}
    ${photo(p.port, name, p.loss ? 'dead' : '')}
    ${p.dice ? `<p>${p.dice.join(' + ')} = ${p.port}</p>` : ''}
    ${p.loss ? '' : `<p>${p.cards.map((c) => c + ' ' + A.meaning(c)).join(' → ')}${p.face ? ' · ' + p.face + ' ' + A.meaning(p.face) : ''}${p.jokers.length ? ' · Джокер' : ''}</p>`}
    <div class="ink">${safe(p.text) || '…'}</div></section>`;
  }
  function journal() {
    const pages = entries();
    modal(
      'Дневник',
      `<div class="options">${btn('txt', 'Скачать TXT', 'pen')}${btn('print', 'Печать / PDF', 'book', 'primary')}</div>
    <div class="game-files">${btn('save', 'Сохранить партию · JSON', '', 'text-btn')}${btn('load', 'Загрузить партию', '', 'text-btn')}${btn('new', 'Начать заново', '', 'link')}</div>
    ${pages.map((p, i) => row(`<span>${pad(i + 1)} &nbsp; ${p.loss ? '<s>' + port(p.port).name + '</s>' : port(p.port).name}</span> <small>${p.loss ? 'Гибель порта' : 'Речь ' + p.no}${!p.text.trim() ? ' · …' : ''}</small>`, 'read', i)).join('') || '<p>Первая вахта впереди. Здесь появятся ваши записи.</p>'}`,
    );
  }
  function read(i) {
    const pages = entries();
    modal(
      `Запись ${i + 1} из ${pages.length}`,
      pageText(pages[i]) +
        `<div class="options">${i ? `<button data-do="read" data-id="${i - 1}">← Назад</button>` : ''}${btn('journal', 'Содержание', '', 'minor')}${i + 1 < pages.length ? `<button data-do="read" data-id="${i + 1}">Далее →</button>` : ''}</div>`,
      'detail',
    );
  }
  function download() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
    a.download = `Оно шепчет — вахта ${pad(state.pages.length)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function confirmChange(loaded) {
    pending = loaded;
    modal(
      loaded ? 'Открыть дневник?' : 'Начать сначала?',
      `<p>Текущая партия в браузере будет заменена. Перед этим можно сохранить все записи.</p>
    <div class="options">${btn('save', 'Скачать текущую', '', 'minor')}${btn('replace', loaded ? 'Загрузить' : 'Новая партия')}${btn('close', 'Отмена', '', 'link')}</div>`,
      'detail',
    );
  }
  $('load').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      confirmChange(V.restore(await file.text()));
    } catch {
      modal(
        'Файл не прочитан',
        '<p>Выберите сохранённую партию «Оно шепчет» в формате JSON. Ваши записи остались на месте.</p>',
      );
    }
    e.target.value = '';
  };
  dialog.addEventListener('click', (e) => {
    const b = dialog.getBoundingClientRect();
    if (
      e.target === dialog &&
      (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    )
      dialog.close();
  });
  async function printJournal() {
    if (busy) return;
    dialog.close();
    busy = true;
    try {
      await JournalExport.print(entries());
    } catch {
      modal('Дневник', '<p>Не удалось подготовить листы для печати. Записи остались в дневнике.</p>' + btn('txt','Скачать TXT'));
    } finally {
      busy = false;
    }
  }
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.code === 'KeyP' && !event.altKey && !event.shiftKey) {
      event.preventDefault();
      if (!event.repeat) printJournal();
    }
  });
  document.addEventListener('click', async (e) => {
    const button = e.target.closest('button[data-do]');
    if (!button || button.disabled || busy) return;
    const { do: act, id } = button.dataset;
    if (act === state.phase) {
      play(act, 3 - (getPage()?.cards.length || 0));
      await advance(act);
      return;
    }
    play(act === 'music' || act === 'sound' ? act : null);
    if (Object.hasOwn(tabs, act)) return guide(act);
    switch (act) {
      case 'ency':
        guide('scale');
        break;
      case 'small':
      case 'large':
        guide(act === 'small' ? 'deck' : 'scale');
        break;
      case 'close':
        dialog.close();
        break;
      case 'expand':
        expandNote();
        break;
      case 'directory':
        directory.open({place:id === 'any' ? 'any' : port(+id).name});
        break;
      case 'groupTag':
        directory.openGroups(id);
        break;
      case 'resetGroups':
        directory.openGroups();
        break;
      case 'person':
      case 'group':
      case 'port':
        if (act === 'port' && +id === 37) guide('world');
        else showArticle(act, id);
        break;
      case 'placeLink':
        directory.open({place:id});
        break;
      case 'tagLink':
        directory.open({tag:id});
        break;
      case 'resetFilters':
        directory.open();
        break;
      case 'card':
        cardDetails(id);
        break;
      case 'journal':
        journal();
        break;
      case 'read':
        read(+id);
        break;
      case 'txt':
        JournalExport.text(entries());
        break;
      case 'save':
        download();
        break;
      case 'load':
        $('load').click();
        break;
      case 'new':
        confirmChange(null);
        break;
      case 'replace':
        state = pending || V.create();
        pending = null;
        notice = '';
        dialog.close();
        save();
        render();
        break;
      case 'print':
        await printJournal();
        break;
    }
  });
  document.querySelectorAll('[data-icon]').forEach((x) => (x.innerHTML = icon(x.dataset.icon)));
  try {
    const json = localStorage.getItem(key);
    state = json ? V.restore(json) : V.create();
  } catch {
    state = V.create();
    notice = 'Не удалось загрузить автосохранение.';
  }
  render();
  $('status').textContent = notice || (state.pages.length ? 'Дневник открыт' : '');
})();
