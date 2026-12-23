const byId = (id) => document.getElementById(id);
const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const random = (list) => list[Math.floor(Math.random() * list.length)];

/* The colors, doges and words of the very first demo, from 2014. */
const COLORS = ['var(--green)', 'var(--yellow)', 'var(--blue)', 'var(--pink)', 'var(--purple)'];
const DOGES = ['sushi.gif', 'lion.jpg', 'rainbow.gif', 'flowers.jpg', 'many.gif', 'astronaut.gif', 'sleepy.gif',
  'masked.gif', 'deal.gif', 'shades.gif', 'bread.jpg', 'puppy.gif', 'grumpy.gif'].map((file) => `assets/doge/${file}`);
const WORDS = ['such easy', 'very JS', 'WOW', 'no jquery', 'many anims', 'aint joke', 'how small', '3 kB only', 'such scroll',
  'reveal now', 'so impress', 'much CSS', 'very smooth'];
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

/* Doge thoughts around the letters: left, top, font size, depth, tilt, text */
[
  [12, 11, 34, 30, -8, 'such scroll'], [27, 13, 26, -20, 5, 'very animate'], [54, 9, 30, 44, -4, 'wow'],
  [70, 13, 32, -34, 7, 'much reveal'], [90, 14, 24, 24, -6, 'so css'], [56, 69, 34, -18, 4, 'no jquery'],
  [36, 90, 30, 38, -5, 'how smooth'], [59, 82, 26, -40, -7, 'very small'], [76, 87, 32, 26, 6, 'so impress'],
].forEach(([left, top, size, depth, tilt, text], i) => {
  const piece = document.createElement('div');
  const from = `bounceIn${top < 30 ? 'Down' : 'Up'}`;
  piece.style.cssText = `left: ${left}%; top: ${top}%; rotate: ${tilt}deg; font-size: clamp(16px, ${size / 13}vw, ${size}px);
    --depth: ${depth}; color: ${COLORS[(i * 2) % COLORS.length]}; --pace: ${3 + (i % 5)}s`;
  piece.innerHTML = `<div class="wow ${from}" data-wow-delay="${0.4 + i * 0.08}s"><i>${text}</i></div>`;
  byId('thoughts').append(piece);
});

/* Hide the thoughts that would cover something else in a window of this size. */
function makeRoom() {
  if (scrollY) return; // the hero is moving
  const taken = all('.bar a, .bar strong, .letter, .lede, .install, .hero-buttons').map((element) => element.getBoundingClientRect());
  for (const piece of byId('thoughts').children) {
    piece.style.display = '';
    const box = piece.getBoundingClientRect();
    const covers = box.right > byId('hero').getBoundingClientRect().right || taken.some((other) => (
      box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top
    ));
    if (covers) piece.style.display = 'none';
  }
}
makeRoom();
addEventListener('resize', makeRoom);
document.fonts.ready.then(makeRoom);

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
const shades = document.querySelector('.shades');
document.querySelector('.portal').addEventListener('click', () => {
  shades.classList.toggle('shades--on');
  bork();
});

/* Dominoes, each with a doge on top */
for (let i = 0; i < 22; i++) {
  const domino = document.createElement('i');
  domino.className = 'wow stand-up';
  domino.style.cssText = `--i: ${i}; --color: ${COLORS[i % COLORS.length]}`;
  domino.style.setProperty('--doge', `url("${new URL(DOGES[1 + (i * 5) % 12], document.baseURI)}")`);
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
    tile.className = `tile wow ${ENTRANCES[(i * 5 + row) % ENTRANCES.length]}`;
    // Doges and words take turns, like on a chessboard.
    if ((i + row) % 2) {
      tile.classList.add('tile--word');
      tile.textContent = WORDS[(i >> 1) % WORDS.length];
      tile.style.background = COLORS[(i * 3 + row) % COLORS.length];
    } else {
      const doge = document.createElement('img');
      doge.src = DOGES[(i >> 1) % DOGES.length];
      doge.alt = '';
      tile.append(doge);
    }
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
    .wow { width: 200px; margin: 0 auto 24px; padding: 80px 0; background: #ffcc35; border-radius: 50%; }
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
  row.textContent = `${i + 1} ${['wow', 'such wow', 'very wow', 'many wow', 'so wow'][i % 5]}`;
  feed.append(row);
}
new WOW({ boxClass: 'feed-wow', scrollContainer: feed, offset: 30, callback: count }).init();

/* Borks, once you ask for them */
let audio;
function bork() {
  if (!audio || audio.state !== 'running') return;
  const pitch = 0.7 + Math.random() * 0.8;
  for (const start of [audio.currentTime, audio.currentTime + 0.16]) {
    const voice = audio.createOscillator();
    const volume = audio.createGain();
    voice.type = 'sawtooth';
    voice.frequency.setValueAtTime(300 * pitch, start);
    voice.frequency.linearRampToValueAtTime(520 * pitch, start + 0.03);
    voice.frequency.exponentialRampToValueAtTime(140 * pitch, start + 0.12);
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.13);
    voice.connect(volume).connect(audio.destination);
    voice.start(start);
    voice.stop(start + 0.14);
  }
}
byId('sound').addEventListener('click', async ({ currentTarget }) => {
  audio ??= new AudioContext();
  const on = currentTarget.getAttribute('aria-pressed') === 'false';
  currentTarget.setAttribute('aria-pressed', on);
  currentTarget.textContent = on ? 'Turn borks off' : 'Turn borks on';
  await (on ? audio.resume() : audio.suspend());
  bork();
});

/* Doge rain: they bounce, you can throw them, and they leave after a while */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const sky = document.createElement('div');
sky.className = 'rain';
sky.setAttribute('aria-hidden', 'true');
document.body.append(sky);
let doges = [];
let last = 0;

function rain(total) {
  if (calm.matches) return;
  if (!doges.length) {
    last = performance.now();
    requestAnimationFrame(fall);
  }
  for (let i = 0; i < total && doges.length < (innerWidth < 760 ? 24 : 45); i++) {
    const size = (innerWidth < 760 ? 48 : 72) + Math.random() * 50;
    const element = document.createElement('img');
    element.src = random(DOGES);
    element.alt = '';
    element.width = element.height = size;
    element.draggable = false;
    const doge = {
      element, r: size / 2, x: Math.random() * innerWidth, y: -size - Math.random() * innerHeight,
      vx: (Math.random() - 0.5) * 500, vy: 0, turn: 0, life: 9 + Math.random() * 5, held: false,
    };
    element.addEventListener('pointerdown', (event) => {
      element.setPointerCapture(event.pointerId);
      Object.assign(doge, { held: true, vx: 0, vy: 0, life: 9, moved: event.timeStamp });
      bork();
    });
    element.addEventListener('pointermove', (event) => {
      if (!doge.held) return;
      const time = Math.max(8, event.timeStamp - doge.moved) / 1000;
      doge.vx = doge.vx * 0.5 + (event.clientX - doge.x) / time * 0.5;
      doge.vy = doge.vy * 0.5 + (event.clientY - doge.y) / time * 0.5;
      Object.assign(doge, { x: event.clientX, y: event.clientY, moved: event.timeStamp });
    });
    const letGo = (event) => {
      if (event.timeStamp - doge.moved > 100) doge.vx = doge.vy = 0;
      doge.held = false;
    };
    element.addEventListener('pointerup', letGo);
    element.addEventListener('pointercancel', letGo);
    element.style.transform = `translateY(${-2 * size}px)`;
    sky.append(element);
    doges.push(doge);
  }
}

function fall(now) {
  const time = Math.min(1 / 30, (now - last) / 1000);
  last = now;
  for (const doge of doges) {
    if (doge.held) continue;
    doge.life -= time;
    doge.vy += 2200 * time;
    doge.x += doge.vx * time;
    doge.y += doge.vy * time;
    if (doge.x < doge.r || doge.x > innerWidth - doge.r) {
      doge.x = Math.min(Math.max(doge.x, doge.r), innerWidth - doge.r);
      doge.vx *= -0.8;
    }
    // At the end of its life, a doge falls through the floor.
    if (doge.life > 0 && doge.y > innerHeight - doge.r) {
      doge.y = innerHeight - doge.r;
      doge.vy *= -0.65;
      doge.vx *= 0.98;
    }
    doge.turn += doge.vx * time / doge.r;
  }
  doges.forEach((a, i) => {
    for (const b of doges.slice(i + 1)) {
      const x = b.x - a.x;
      const y = b.y - a.y;
      const distance = Math.hypot(x, y) || 1;
      const overlap = a.r + b.r - distance;
      if (overlap <= 0 || a.life <= 0 || b.life <= 0) continue;
      const [nx, ny] = [x / distance, y / distance];
      const speed = Math.min(0, (b.vx - a.vx) * nx + (b.vy - a.vy) * ny) * 0.85;
      for (const [doge, side] of [[a, 1], [b, -1]]) {
        if (doge.held) continue;
        doge.x -= side * nx * overlap / 2;
        doge.y -= side * ny * overlap / 2;
        doge.vx += side * nx * speed;
        doge.vy += side * ny * speed;
      }
    }
  });
  doges = doges.filter((doge) => {
    const gone = doge.y > innerHeight + 2 * doge.r;
    if (gone) doge.element.remove();
    else doge.element.style.transform = `translate(${doge.x - doge.r}px, ${doge.y - doge.r}px) rotate(${doge.turn}rad)`;
    return !gone;
  });
  if (doges.length) requestAnimationFrame(fall);
}

/** Show a text for a moment. */
function think(text, keyframes, duration, setup) {
  if (calm.matches) return;
  const thought = document.createElement('span');
  thought.textContent = text;
  setup(thought);
  sky.append(thought);
  thought.animate(keyframes, { duration, easing: 'ease-out' }).onfinish = () => thought.remove();
}

const CLICKS = [...WORDS, 'much click', 'so finger', 'very press', 'many tap', 'such cursor', 'how pointy'];
addEventListener('click', ({ clientX, clientY, detail, target }) => {
  if (!detail || target.closest('select, input, label')) return; // from the keyboard, or busy
  if (target.closest('.tile, .rain, .face, .wheel, .hypno, .slabs, .menu')) bork();
  const text = target.querySelector?.(':scope > img[src*=grumpy]') ? 'no.' : random(CLICKS);
  const tilt = Math.random() * 40 - 20;
  think(text, [
    { transform: `translate(-50%, -50%) scale(0) rotate(${-tilt}deg)` },
    { transform: `translate(-50%, -160%) scale(1.2) rotate(${tilt}deg)`, offset: 0.25 },
    { transform: `translate(-50%, -190%) scale(1) rotate(${tilt}deg)`, opacity: 1, offset: 0.7 },
    { transform: `translate(-50%, -300%) scale(1) rotate(${tilt}deg)`, opacity: 0 },
  ], 1300, (thought) => {
    thought.style.cssText = `left: ${Math.min(Math.max(clientX, 90), innerWidth - 90)}px; top: ${clientY}px; color: ${random(COLORS)}`;
  });
});

function intensify() {
  const shake = Array.from({ length: 24 }, (_, i) => (
    { transform: `translate(${(i % 2 ? 1 : -1) * i / 2}px, ${(i % 3 - 1) * i / 3}px) scale(${1 + i / 60})` }
  ));
  think('[wow intensifies]', shake, 1800, (thought) => { thought.className = 'intense'; });
}

/** Turn the whole page around, as seen from the middle of the window. */
function barrelRoll() {
  if (calm.matches) return;
  document.body.style.transformOrigin = `50% ${scrollY + innerHeight / 2}px`;
  document.body.animate([{ transform: 'none' }, { transform: 'scale(.5) rotate(180deg)' }, { transform: 'rotate(360deg)' }],
    { duration: 1800, easing: 'ease-in-out' });
}

/* Type "doge" or "wow" anywhere */
let typed = '';
addEventListener('keydown', ({ key, target }) => {
  if (target.closest?.('select, input')) return;
  typed = (typed + key.toLowerCase()).slice(-4);
  if (typed === 'doge' || typed.endsWith('wow')) {
    typed = '';
    shades.classList.add('shades--on');
    rain(25);
    intensify();
  }
});

/* Such lonely, when you look at another tab */
const { title } = document;
document.addEventListener('visibilitychange', () => {
  document.title = document.hidden ? 'so lonely, come back' : title;
});

/* You were told not to press it: it gets worse each time */
const WARNINGS = ['Do not press', 'I said no', 'Such rebel', 'Very why', 'Fine. Wow.'];
let presses = 0;
byId('panic').addEventListener('click', () => {
  byId('panic').textContent = WARNINGS[++presses % WARNINGS.length];
  rain(presses * 6);
  if (presses > 1) intensify();
  if (presses % WARNINGS.length === WARNINGS.length - 1) barrelRoll();
  const targets = all('.word, .footer-line .word > span, main p, pre, button, .tile, .slabs div, .dominoes i, .feed-row, .play-box, .footer-links p, .counter')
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
