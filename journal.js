'use strict';
const JournalExport = (() => {
  const pad = n => String(n).padStart(2, '0');
  const label = p => 'Вахта ' + pad(p.no) + (p.loss ? ' · Гибель порта' : ' · Пророчество');
  const roll = p => p.dice ? p.dice.join(' + ') + ' = ' + p.port : '';
  const omen = p => p.loss ? 'Джокер · Остров поглотило Море' :
    [...p.cards, ...p.jokers, p.face].filter(Boolean).map(c =>
      c.startsWith('J') ? 'Джокер' : c + ' ' + TableArt.meaning(c)).join('  ·  ');
  function text(entries) {
    const body = ['ОНО ШЕПЧЕТ', 'Дневник Тунку Ватоко', 'Укрытое море', ...entries.map((p,i) =>
      ['','─'.repeat(38), pad(i+1) + '   ' + label(p), World.port(p.port).name, roll(p), omen(p),
       '',p.text || '…'].join('\n'))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF', body.replace(/\r?\n/g,'\r\n')], {type:'text/plain;charset=utf-8'}));
    a.download = 'Оно шепчет — дневник Тунку.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function leaf(parent, css, markup) {
    const page=document.createElement('section');
    page.className='folio ' + css;
    page.innerHTML = markup;
    parent.append(page);
    return page;
  }
  // Верстаем реальным шрифтом браузера. Граница каждой страницы совпадает с концом строки.
  function splitLines(value, capacity, step, probe) {
    const fragment = value.slice(0, 16384);
    probe.textContent = fragment;
    const node=probe.firstChild;
    const range=document.createRange();
    const y=probe.getBoundingClientRect().top + capacity;
    let lo=0, hi=fragment.length;
    while (lo<hi) {
      const mid=Math.ceil((lo+hi)/2);
      range.setStart(node,mid-1);
      range.setEnd(node,mid);
      const rect=range.getBoundingClientRect();
      if (rect.top + rect.height/2 < y) lo=mid;
      else hi=mid-1;
    }
    if (!lo) throw Error('Нет места для записи');
    // Переносим короткий абзац целиком, если его конец уходит на другой лист.
    if (lo < value.length && value[lo] !== '\n' && value[lo - 1] !== '\n') {
      const start = fragment.lastIndexOf('\n', lo - 1) + 1;
      if (start > 0) {
        range.setStart(node, start);
        range.setEnd(node, start + 1);
        if (range.getBoundingClientRect().top >= y - step * 3) return start;
      }
    }
    if (lo<value.length && /[\uD800-\uDBFF]/.test(value[lo-1])) lo--;
    return lo;
  }
  async function print(entries) {
    const parent=document.getElementById('print');
    parent.replaceChildren();
    parent.classList.add('preparing');
    leaf(parent,'cover',`<div class="bookplate"><div class="edition">Укрытое море</div>
      ${TableArt.seal}<h2>Оно шепчет</h2><div class="signature">Дневник Тунку Ватоко</div>
      <img class="frontispiece" src="assets/tunku.webp" alt="">
      <div class="signature">Сегодня я снова слышала Море.</div>
      <div class="edition">${entries.length} / 18 &nbsp; ✦ &nbsp; Веа Туароа</div></div>`);
    try {
      await Promise.all(['Hand','Deco','Cond','Text'].map(f=>document.fonts.load('20px '+f,'Тунку Ватоко')));
      let number=0;
      for (const [index,p] of entries.entries()) {
        const name=World.port(p.port).name;
        let part=0, rest=p.text || '…';
        while(rest.length) {
          const page=leaf(parent,'record '+(p.loss?'sunk ':'')+(part?'continued':''),`
            <div class="folio-top"><span>${label(p)}</span><span>${part?'Продолжение':'Лист '+pad(index+1)}</span></div>
            <h2>${p.loss?'<s>'+name+'</s>':name}</h2>
            ${part?'':`<div class="postcard"><img src="assets/ports/${p.port}.webp" alt=""></div>
              <div class="throw">${roll(p)}</div><div class="reading">${omen(p)}</div>`}
            <div class="paper-lines"><div class="handwriting" dir="auto"></div></div>
            <div class="folio-foot">— &nbsp; ${pad(++number)} &nbsp; —</div>`);
          const probe=page.querySelector('.handwriting');
          const space=page.querySelector('.paper-lines');
          const step=parseFloat(getComputedStyle(probe).lineHeight);
          const height=Math.floor(space.getBoundingClientRect().height/step)*step;
          const end=splitLines(rest,height,step,probe);
          probe.textContent=rest.slice(0,end);
          rest=rest.slice(end);
          part++;
          if(number%8===0) await new Promise(resolve=>setTimeout(resolve,0));
        }
      }
      await Promise.all([...parent.querySelectorAll('img')].map(img=>img.decode()));
      window.print();
    } finally {parent.classList.remove('preparing');}
  }
  return { text, print };
})();
