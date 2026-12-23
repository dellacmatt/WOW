const byId = (id) => document.getElementById(id);
const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const random = (list) => list[Math.floor(Math.random() * list.length)];

const COLORS = ['var(--yellow)', 'var(--coral)', 'var(--white)', 'var(--ink)'];
const ENTRANCES = ['zoomIn', 'flipInY', 'rotateIn', 'bounceIn', 'flipInX', 'rollIn'];
const ATTENTION = ['bounce', 'rubberBand', 'shake', 'swing', 'tada', 'wobble', 'jello', 'heartBeat'];

/* The callback runs each time something is revealed. */
let revealed = 0;
const count = () => { byId('counter').querySelector('b').textContent = ++revealed; };
const wow = new WOW({ callback: count });

/** Play an attention animation on an element that is already there. */
function poke(element, name = random(ATTENTION)) {
  element.classList.remove(...ATTENTION);
  element.classList.add(name);
  wow.show(element);
  element.addEventListener('animationend', () => element.classList.remove(name), { once: true });
}

/** Wrap each part of a text in its own element, so that it can be animated. */
function split(element, separator, className, animation) {
  const text = element.textContent;
  const copy = document.createElement('span');
  copy.setAttribute('aria-hidden', 'true');
  text.split(separator).forEach((part, i) => {
    if (!part.trim()) {
      copy.append(part);
      return;
    }
    const span = document.createElement('span');
    span.className = `${className} wow ${animation(i)}`;
    span.dataset.wowDelay = `${i * 0.05}s`;
    span.textContent = part;
    copy.append(span);
  });
  const readable = document.createElement('span');
  readable.className = 'sr-only';
  readable.textContent = text;
  element.replaceChildren(readable, copy);
}

all('h2').forEach((heading, i) => {
  split(heading, /(\s+)/, 'word', () => ['bounceInUp', 'flipInX', 'jackInTheBox', 'zoomInDown'][i % 4]);
});

// Words stay together, letters move on their own.
const goodbye = byId('goodbye');
split(goodbye, /(\s+)/, 'word', () => 'bounceInDown');
all('.word', goodbye).forEach((word) => {
  word.replaceChildren(...[...word.textContent].map((letter) => {
    const span = document.createElement('span');
    span.textContent = letter;
    span.addEventListener('pointerenter', () => poke(span));
    return span;
  }));
});

/* Confetti around the letters: left, top, size, depth, shape */
[
  [4, 14, 64, 30, 'dot'], [17, 10, 36, -20, 'wedge'], [33, 13, 52, 44, 'quarter'], [47, 8, 30, -34, 'dot'],
  [58, 15, 44, 24, 'ring'], [71, 9, 58, -26, 'wedge'], [86, 16, 40, 38, 'dot'], [95, 34, 70, -18, 'quarter'],
  [1, 42, 44, -40, 'ring'], [2, 66, 56, 26, 'wedge'], [52, 70, 42, -30, 'dot'], [54, 88, 64, 34, 'quarter'],
  [63, 76, 34, -22, 'wedge'], [66, 90, 48, 28, 'ring'], [93, 62, 52, -36, 'dot'], [83, 74, 34, 46, 'quarter'],
].forEach(([left, top, size, depth, shape], i) => {
  const piece = document.createElement('div');
  const from = `bounceIn${top < 30 ? 'Down' : top > 70 ? 'Up' : left < 50 ? 'Left' : 'Right'}`;
  piece.style.cssText = `left: ${left}%; top: ${top}%; --size: clamp(16px, ${size / 13}vw, ${size}px);
    --depth: ${depth}; --color: ${COLORS[i % COLORS.length]}; --pace: ${3 + (i % 5)}s`;
  piece.className = shape;
  piece.innerHTML = `<div class="wow ${from}" style="position: static" data-wow-delay="${0.4 + i * 0.05}s"><i></i></div>`;
  byId('confetti').append(piece);
});

/* Eyes that follow the pointer */
addEventListener('pointermove', ({ clientX, clientY }) => {
  const hero = byId('hero');
  hero.style.setProperty('--mx', (clientX / innerWidth - 0.5) * 2);
  hero.style.setProperty('--my', (clientY / innerHeight - 0.5) * 2);
  for (const pupil of all('.pupil')) {
    const eye = pupil.parentNode.getBoundingClientRect();
    const x = clientX - (eye.left + eye.width / 2);
    const y = clientY - (eye.top + eye.height / 2);
    const distance = Math.min(1, Math.hypot(x, y) / 300) * pupil.dataset.reach;
    const angle = Math.atan2(y, x);
    pupil.setAttribute('transform', `translate(${Math.cos(angle) * distance} ${Math.sin(angle) * distance})`);
  }
}, { passive: true });

all('.letter').forEach((letter) => letter.addEventListener('click', () => poke(letter)));

/* Dominoes */
for (let i = 0; i < 22; i++) {
  const domino = document.createElement('i');
  domino.className = 'wow stand-up';
  domino.style.cssText = `--i: ${i}; --color: ${['var(--blue)', 'var(--coral)', 'var(--yellow)', 'var(--ink)'][i % 4]}`;
  byId('dominoes').append(domino);
}

/* The menu: its items wait until it is open. Play them again after the first time. */
byId('menu-button').addEventListener('click', ({ currentTarget }) => {
  const open = byId('menu').classList.toggle('menu--open');
  currentTarget.setAttribute('aria-expanded', open);
  currentTarget.textContent = open ? 'Close the menu' : 'Open the menu';
  if (open) {
    all('[data-wow-state=shown]', byId('menu')).forEach((item) => wow.show(item));
  }
});

/* Mosaic: new tiles are picked up automatically */
const mosaic = byId('mosaic');
function addTiles(total) {
  const start = mosaic.children.length;
  for (let i = start; i < start + total; i++) {
    const row = Math.floor(i / 8);
    const tile = document.createElement('div');
    tile.className = `tile tile--${(i * 7 + row * 3) % 10} wow ${ENTRANCES[(i * 5 + row) % ENTRANCES.length]}`;
    tile.dataset.wowDelay = `${((i - start) % 8) * 0.07}s`;
    mosaic.append(tile);
  }
}

function ripple(center) {
  const from = center.getBoundingClientRect();
  for (const tile of mosaic.children) {
    if (tile.dataset.wowState === 'shown') {
      const to = tile.getBoundingClientRect();
      const distance = Math.hypot(to.left - from.left, to.top - from.top) / from.width;
      tile.style.animationDelay = `${distance * 0.08}s`;
      wow.show(tile);
    }
  }
}

addTiles(32);
byId('more').addEventListener('click', () => addTiles(16));
byId('ripple').addEventListener('click', () => ripple(random([...mosaic.children])));
mosaic.addEventListener('click', ({ target }) => {
  if (target.matches('.tile')) {
    ripple(target);
  }
});

/* Playground: replace the element, so that WOW.js sees a new one */
const form = byId('controls');
const { animation, then, duration, delay, iteration, stagger, distance, scrub, repeat } = form.elements;
const SHARED = { animation, then, duration, delay, iteration, stagger, distance };
const UNITS = { duration: 's', delay: 's', iteration: '×', stagger: 's', distance: 'px' };
function play() {
  for (const [name, unit] of Object.entries(UNITS)) {
    form.elements[`${name}Text`].value = form.elements[name].value + unit;
  }
  then.disabled = duration.disabled = delay.disabled = iteration.disabled = stagger.disabled = repeat.disabled = scrub.checked;
  distance.disabled = !/^fadeIn./.test(animation.value);

  const box = document.createElement('div');
  box.className = `wow ${animation.value}`;
  if (!duration.disabled && duration.value !== '1') box.dataset.wowDuration = `${duration.value}s`;
  if (!delay.disabled && delay.value !== '0') box.dataset.wowDelay = `${delay.value}s`;
  if (!iteration.disabled && iteration.value !== '1') box.dataset.wowIteration = iteration.value;
  if (!then.disabled && then.value) box.dataset.wowThen = then.value;
  if (scrub.checked) box.dataset.wowScrub = '';
  const repeats = repeat.checked && !repeat.disabled;
  if (repeats) box.dataset.wowRepeat = '';
  if (!distance.disabled && distance.value !== '48') box.style.cssText = `--wow-distance: ${distance.value}px`;
  const code = box.outerHTML.replace(/(data-wow-(scrub|repeat))=""/, '$1');
  box.classList.add('play-box');
  byId('stage').classList.toggle('stage--scroll', scrub.checked || repeats);

  if (stagger.disabled || stagger.value === '0') {
    byId('snippet').textContent = code;
    byId('stage').replaceChildren(box);
    return;
  }
  const group = document.createElement('div');
  group.dataset.wowStagger = `${stagger.value}s`;
  byId('snippet').textContent = group.outerHTML.replace('><', `>\n${`  ${code}\n`.repeat(3)}<`);
  group.className = 'play-group';
  group.append(box, box.cloneNode(), box.cloneNode());
  byId('stage').replaceChildren(group);
}

/* The settings travel in the address, such as ?animation=tada&duration=2 */
function shareLink() {
  const url = new URL(location.href);
  url.search = '';
  url.hash = 'playground';
  for (const [name, field] of Object.entries(SHARED)) {
    if (!field.disabled && field.value) url.searchParams.set(name, field.value);
  }
  if (scrub.checked) url.searchParams.set('scrub', '1');
  else if (repeat.checked) url.searchParams.set('repeat', '1');
  return url.href;
}

/* A whole page with the same element, to save and open */
function fullExample() {
  const code = byId('snippet').textContent.replaceAll('></div>', '>Hello</div>').replaceAll('\n', '\n  ');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>WOW.js example</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/wowjs@2/dist/wow.min.css">
  <style>
    body { margin: 0; padding-bottom: 60vh; font: 24px/1.5 sans-serif; text-align: center; overflow-x: clip; }
    p { height: 120vh; margin: 0; padding-top: 40vh; box-sizing: border-box; }
    .wow { width: 200px; margin: 0 auto 24px; padding: 80px 0; background: #ffe11a; }
  </style>
</head>
<body>
  <p>Scroll down</p>
  ${code}
  <script src="https://cdn.jsdelivr.net/npm/wowjs@2/dist/wow.min.js"></script>
  <script>
    new WOW().init();
  </script>
</body>
</html>
`;
}

const shared = new URLSearchParams(location.search);
if ([...animation.options].some((option) => option.value === shared.get('animation'))) {
  for (const [name, field] of Object.entries(SHARED)) {
    if (shared.has(name)) field.value = shared.get(name);
  }
  scrub.checked = shared.has('scrub');
  repeat.checked = shared.has('repeat');
}
form.addEventListener('input', play);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  play();
});
byId('surprise').addEventListener('click', () => {
  animation.selectedIndex = Math.floor(Math.random() * animation.options.length);
  duration.value = 0.4 + Math.random() * 1.6;
  iteration.value = 1 + Math.floor(Math.random() * 3);
  play();
});
play();

/* Scroll container, with its own instance */
const feed = byId('feed');
for (let i = 0; i < 14; i++) {
  const row = document.createElement('div');
  row.className = `feed-row feed-wow ${['bounceInLeft', 'bounceInRight', 'flipInX', 'lightSpeedIn'][i % 4]}`;
  row.textContent = i + 1;
  feed.append(row);
}
new WOW({ boxClass: 'feed-wow', scrollContainer: feed, offset: 30, callback: count }).init();

/* You were told not to press it */
const WARNINGS = ['Do not press', 'I said no', 'Stop it', 'Why?!', 'Fine. Again.'];
let presses = 0;
byId('panic').addEventListener('click', () => {
  byId('panic').textContent = WARNINGS[++presses % WARNINGS.length];
  const targets = all('.word, .footer-line .word > span, main p, pre, button, .tile, .slabs i, .dominoes i, .feed-row, .play-box, .footer-links p, .counter')
    .filter((element) => element.dataset.wowState !== 'waiting');
  for (const element of targets) {
    if (element.hasAttribute('data-wow-scrub')) continue;
    element.style.animationDelay = `${Math.random() * 0.4}s`;
    poke(element);
  }
});

wow.init();

/* Copy buttons: the text of an element, or something made on the spot */
const MADE = { link: shareLink, example: fullExample };
all('[data-copy]').forEach((button) => button.addEventListener('click', async () => {
  const label = button.dataset.label ??= button.textContent;
  try {
    const { copy } = button.dataset;
    await navigator.clipboard.writeText(MADE[copy] ? MADE[copy]() : byId(copy).textContent);
    button.textContent = 'Copied';
  } catch {
    button.textContent = 'Not available';
  }
  setTimeout(() => { button.textContent = label; }, 1500);
}));
