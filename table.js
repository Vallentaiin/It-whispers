'use strict';
const TableArt = (() => {
  const motifs = {
    pen: 'M4 20L16 8m-9 9l2-8L21 3l-5 12-9 2M4 21h16',
    book: 'M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15M5 8l4 1m-4 3l4 1m6-4 4-1m-4 5 4-1',
    dice: 'M3 5L13 2l3 11-10 3Z M9 17l-1 3 12 2 2-12-5-1M7 7h.5m4 4h.5M17 16h.5m-4 2h.5',
    help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.1',
    sound: 'M3 10h4l5-5v14l-5-5H3zM16 9q3 3 0 6m3-9q6 6 0 12',
    play: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 7l8 5-8 5z',
    music: 'M8 17V5l12-3v13M8 9l12-3M8 17a3.3 2.6 0 1 1-6.6 0 3.3 2.6 0 1 1 6.6 0M20 15a3.3 2.6 0 1 1-6.6 0 3.3 2.6 0 1 1 6.6 0',
    mute: 'M3 10h4l5-5v14l-5-5H3zM16 10l5 5m0-5-5 5',
    arrow: 'M4 12h16m-6-6 6 6-6 6',
    anchor: 'M12 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6v14m-5-11h10M2 14q2 7 10 8 8-1 10-8m-4 2 4-2v4m-20 0v-4l4 2',
    close: 'M5 5l14 14m-14 0L19 5',
    drop: 'M12 3Q10 7 6 12a7 7 0 1 0 12 0Q14 7 12 3M8 16q1 2 3 2',
  };
  const icon = (id) =>
    `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${motifs[id]}"/></svg>`;
  const vessel = `<g fill="currentColor" stroke="none">
  <path fill-rule="evenodd" d="M253 139C253 125 276 125 276 139C276 154 253 155 253 139ZM257 140C258 148 268 148 269 140C268 133 257 134 257 140Z"/>
  <path d="M134 227L130 218L115 221Q113 210 117 200Q131 204 148 204L150 215L139 216L140 228Z"/>
  <path fill-rule="evenodd" d="M121 225L154 226L157 221L180 219L183 227L189 227L190 200H181L176 185L188 184L178 168Q189 176 194 183H197Q195 172 186 159Q200 172 204 182Q220 180 249 181Q255 173 252 155Q264 153 276 155Q272 169 273 180L311 184L312 203L303 203L302 229L315 229L319 221L342 220L347 230H353L353 219L383 220L384 231L398 232C395 257 393 292 369 300Q373 334 355 339C332 350 280 334 322 360C293 349 304 338 326 334C367 329 340 297 316 296Q314 297 312 305C317 311 329 305 335 326C326 315 326 313 310 315C320 353 285 329 280 348Q277 358 272 361C280 348 273 341 294 329C304 324 281 306 278 304C265 295 251 295 232 299L232 302C283 293 295 322 260 350C230 371 276 355 283 383C272 362 230 381 239 352C252 329 260 325 235 332C240 343 218 340 221 366C213 345 224 343 225 333Q199 328 193 307C180 312 172 325 185 327C201 329 228 342 200 367C232 319 132 377 148 303Q150 295 154 290Q124 256 121 225Z
  M200 213C201 201 219 200 218 214C218 227 200 226 200 213Z
  M227 214C227 201 245 201 245 214C245 227 227 227 227 214Z
  M253 214C253 201 271 202 270 215C270 227 253 227 253 214Z"/>
  <path d="M203 218Q207 207 217 217Q211 220 203 218M229 218Q235 206 244 217Q237 220 229 218M255 218Q262 207 269 218Q263 220 255 218"/>
</g>`;
  const ship = `<svg width="100" height="100" viewBox="104 105 304 304">${vessel}</svg>`;
  const stamp = `<svg x="22" y="57" width="116" height="116" viewBox="40 40 432 432">
  <path id="inscription" stroke="none" fill="none" d="M101 256a155 155 0 1 1 310 0a155 155 0 1 1-310 0"/>
  <g fill="currentColor" stroke="none" font-family="Georgia,serif" font-size="38" font-weight="bold" text-anchor="middle">
  <text><textPath href="#inscription" startOffset="25%" textLength="359">natare ac subsidere</textPath></text>
  <text><textPath href="#inscription" startOffset="75%" textLength="410">commercia et superstes</textPath></text>
  </g><circle cx="256" cy="256" r="206" stroke-width="4"/><circle cx="256" cy="256" r="196" stroke-width="9"/>${vessel}
</svg>`;
  const eye = `<path d="M5 50Q50 4 95 50Q50 96 5 50Z" stroke-width="2.5"/><path d="M8 50Q50 20 92 50Q50 80 8 50Z"/><circle cx="50" cy="50" r="19" stroke-width="2"/><path fill="currentColor" d="M50 35Q65 50 50 65Q35 50 50 35M50 6L53 23H47ZM50 94L53 77H47Z"/><path d="M20 20l10 9m50-9-10 9M20 80l10-9m50 9-10-9M32 13l6 12m30-12-6 12M32 87l6-12m30 12-6-12" stroke-width="2"/>`;
  const motif = (art, cls = '') =>
    `<svg viewBox="0 0 100 100" class="${cls}" aria-hidden="true" fill="none" stroke="currentColor">${art}</svg>`;
  const rays = Array.from(
    { length: 48 },
    (_, i) => `<path transform="rotate(${i * 7.5} 80 115)" d="M80 67v${i % 2 ? -3 : -7}"/>`,
  ).join('');
  const corner = `<path d="M8 49L49 8M14 61V31L31 14H71M8 36Q36 36 36 8M19 19H31V31H19Z"/><path d="M22 25l3-3 3 3-3 3Z" fill="currentColor"/><circle cx="14" cy="52" r="2" fill="currentColor"/>`;
  const sea = `<path d="M36 50q12-12 22-4t22 0q12-8 22 0t22 4M43 56q9-9 16-4t12 2m18 0q6 2 12-2t16 4M80 15l4 15-4 10-4-10Z"/><path d="M59 34l9 1-2-9m35 8-9 1 2-9M52 35l-7-7 12 4M108 35l7-7-12 4"/>`;
  function back(high) {
    return `<svg class="engraving" viewBox="0 0 160 230" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.25">
      <rect x="7" y="7" width="146" height="216" rx="4" stroke-width="2"/><path d="M80 12L148 78V152L80 218 12 152V78Z" opacity=".6"/>
      <path d="M12 72L80 23 148 72V158L80 207 12 158ZM18 64V166M142 64V166" opacity=".65"/>
      ${corner}<g transform="translate(160 0) scale(-1 1)">${corner}</g>
      <g transform="translate(0 230) scale(1 -1)">${corner}</g><g transform="translate(160 230) scale(-1)">${corner}</g>
      ${sea}<g transform="rotate(180 80 115)">${sea}</g>
      <circle cx="80" cy="115" r="59" stroke-dasharray="1 3"/>${high ? '<circle cx="80" cy="115" r="46"/><circle cx="80" cy="115" r="43" stroke-dasharray="2 2"/>' : ''}
      ${high ? rays + `<g transform="translate(39 74) scale(.82)">${eye}</g>` : stamp}
    </svg>`;
  }
  function deck(id, count, ready) {
    const high = id === 'large';
    return `<button class="deck ${ready ? 'ready' : ''}" data-do="${id}" ${!count ? 'disabled' : ''} aria-label="${high ? 'Старшие' : 'Младшие'} карты, осталось ${count}">
      <span class="pack ${count ? '' : 'empty'}">${count ? back(high) : icon('anchor')}</span>
      <span class="label">${high ? 'Старшие' : 'Младшие'} <b>${count}</b></span></button>`;
  }
  const rank = (c) => Voyage.FACES.indexOf(c[1]);
  const suit = (c) => Voyage.SUITS.indexOf(c[0]);
  const meaning = (c) =>
    c[0] === 'J' ? 'Катастрофа' : rank(c) < 0 ? World.suits[suit(c)][0] : World.ranks[rank(c)][1];
  function face(c) {
    const j = c[0] === 'J',
      r = rank(c),
      s = suit(c);
    const pip = j ? '✦' : c[0],
      value = j ? '★' : c.slice(1);
    const label = j ? 'Джокер' : r < 0 ? World.suits[s][1] : World.ranks[r][0];
    const index = j
      ? '<span class="index joker">★ <strong>Джокер</strong></span>'
      : `<span class="index">${value}<b>${pip}</b></span>`;
    const flourish =
      '<svg aria-hidden="true" viewBox="0 0 100 30" fill="none" stroke="currentColor" stroke-width="3"><path d="M1 4C24 0 33 22 50 22S76 0 99 4M8 11Q16 10 29 18M92 11Q84 10 71 18M35 3L50 12 65 3"/><circle cx="18" cy="21" r="3" fill="currentColor"/><circle cx="82" cy="21" r="3" fill="currentColor"/></svg>';
    const center =
      r === 3
        ? `<span class="ace">${flourish}${pip}${flourish}</span>`
        : j || r >= 0
          ? `<span class="court">${`<img src="assets/faces/${j ? c.toLowerCase() : s + '-' + r}.webp" alt="">`.repeat(2)}</span>`
          : `<div class="pips p${value}">${pips(+value, pip)}</div>`;
    return `<span class="card s${j ? 4 : s}" role="img" aria-label="${label} ${j ? '' : c} · ${meaning(c)}">${index}${center}${index}</span>`;
  }
  function pips(n, mark) {
    const col = n >= 9 ? [0, 33, 67, 100] : n >= 6 ? [0, 50, 100] : [0, 100];
    let coords =
      n < 4
        ? [
            [50, 0],
            [50, 100],
          ]
        : col.flatMap((y) => [
            [22, y],
            [78, y],
          ]);
    if (n === 3 || n === 5 || n === 9) coords.push([50, 50]);
    if (n === 7 || n === 8) coords.push([50, 25]);
    if (n === 8) coords.push([50, 75]);
    if (n === 10) coords.push([50, 17], [50, 83]);
    return coords
      .map(([x, y]) => `<i style="left:${x}%;top:${y}%;--turn:${y > 50 ? 180 : 0}deg">${mark}</i>`)
      .join('');
  }
  function dice(values) {
    const rotations = [
      '',
      'rotateX(-90deg)',
      'rotateY(-90deg)',
      'rotateY(90deg)',
      'rotateX(90deg)',
      'rotateY(180deg)',
    ];
    return values
      .map(
        (
          value,
          i,
        ) => `<span class="die" style="--tilt:${[-12, 8, -5, 13, -10, 6][i]}deg;--lift:${[3, -4, 4, -3, 3, -2][i]}px">
      <span class="cube" style="transform:rotateX(-16deg) rotateY(-17deg) ${rotations[value - 1]}">
      ${[1, 2, 3, 4, 5, 6].map((n, k) => `<span class="side" style="transform:${rotations[k].replace(/-?90/, (x) => -Number(x))} translateZ(calc(var(--D) / 2 - .3px))">${n === 6 ? motif(ship) : n}</span>`).join('')}
      </span></span>`,
      )
      .join('');
  }
  function tumble(node) {
    return Array.from(node.querySelectorAll('.cube'), (cube, i) => {
      const end = cube.style.transform;
      const duration = 795 + ((i * 59) % 157);
      const dir = i % 2 ? 1 : -1;
      const motion = (x, y, a, b) => `translate(${x}%,${y}%) rotateX(${a}deg) rotateY(${b * dir}deg) ${end}`;
      return cube.animate(
        [
          { transform: motion(-200 + i * 50, -120, 560, 550), offset: 0 },
          { transform: motion(-100 + i * 26, 25, 326, 370), offset: 0.36 },
          { transform: motion(-50 + i * 15, -53, 187, 190), offset: 0.52 },
          { transform: motion(-23 + i * 7, 12, 71, 73), offset: 0.72 },
          { transform: motion(-8 + i * 3, -15, 28, 21), offset: 0.82 },
          { transform: motion(0, 4, -6, -5), offset: 0.94 },
          { transform: motion(0, 0, 0, 0), offset: 1 },
        ],
        { duration, delay: 35 * i, easing: 'ease-out', fill: 'backwards' },
      ).finished;
    });
  }
  return {
    deck,
    face,
    rank,
    suit,
    meaning,
    dice,
    tumble,
    icon,
    seal: motif(ship, 'seal'),
    eye: motif(eye, 'seal'),
  };
})();
