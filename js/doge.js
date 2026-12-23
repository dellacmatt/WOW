/* More fun for the demo, on top of demo.js: night mode, a hunt, a doge maker, a doge that walks along, and a cannon. */

/* Night mode: the doges get sleepy too */
const night = byId('night');
const isNight = () => night.getAttribute('aria-pressed') === 'true';
night.addEventListener('click', () => {
  night.setAttribute('aria-pressed', !isNight());
  document.documentElement.dataset.theme = isNight() ? 'night' : 'day';
  // On a phone the hero touches the top of the window, so the bar of the browser gets its color.
  const [phone, desktop] = document.querySelectorAll('meta[name=theme-color]');
  phone.content = isNight() ? '#2c2566' : '#ffcc35';
  desktop.content = isNight() ? '#15122e' : '#fff3cf';
  const doge = picture(isNight() ? 'sleepy.gif' : 'doge.jpg');
  document.querySelector('.portal image').setAttribute('href', doge);
  document.querySelector('.hypno img').src = doge;
  shades.classList.remove('shades--on');
});

/* The hunt: where each doge hides, and how much of it you see */
const HIDDEN = [
  ['.hero', 'left: 24%; bottom: -26px', 'puppy.gif', 12],
  ['main > .act:first-child', 'left: -30px; top: 62%', 'deal.gif', 80],
  ['.act--white', 'right: -28px; top: 42%', 'lion.jpg', -70],
  ['.act--green', 'left: 62%; bottom: -30px', 'flowers.jpg', -10],
  ['.hideout', 'right: 8%; top: -28px', 'masked.gif', 180],
  ['.road', 'right: 5%; bottom: 46px; z-index: 0', 'bread.jpg', 8],
  ['.sky', 'left: 7%; bottom: 14%; scale: .55', 'rainbow.gif', -20],
  ['.act--blue', 'left: -28px; bottom: 12%', 'sushi.gif', 60],
  ['.playground', 'right: 7%; bottom: -28px', 'many.gif', -14],
  ['.footer', 'right: -26px; top: 34%', 'sleepy.gif', -80],
];
let found = 0;
const counter = byId('counter');
for (const [place, position, file, tilt] of HIDDEN) {
  const doge = document.createElement('button');
  doge.type = 'button';
  doge.className = 'hidden-doge';
  doge.style.cssText = `${position}; --tilt: ${tilt}deg`;
  doge.setAttribute('aria-label', 'A hidden doge');
  const image = document.createElement('img');
  image.src = picture(file);
  image.alt = '';
  doge.append(image);
  doge.addEventListener('click', () => {
    poke(doge, 'tada');
    if (doge.classList.contains('hidden-doge--found')) return;
    doge.classList.add('hidden-doge--found');
    doge.setAttribute('aria-label', 'A doge that you found');
    bork();
    counter.querySelector('b').textContent = ++found;
    byId('hunt-status').textContent = `${found} of ${HIDDEN.length} doges found`;
    poke(counter, 'rubberBand');
    // It is only there for a moment on a phone.
    counter.classList.add('counter--show');
    setTimeout(() => counter.classList.remove('counter--show'), 2500);
    if (found === HIDDEN.length) {
      byId('hunt-status').textContent = 'All doges found. Such hunter, wow.';
      counter.textContent = 'all doges found, such hunter';
      rain(40);
      all('img', sky).forEach((gold) => gold.classList.add('gold'));
      intensify('[such hunter, wow]');
    }
  });
  document.querySelector(place).append(doge);
}

/* Make your own doge. It travels in the address, such as ?doge=shades&says=such+deploy&move=tada */
const maker = byId('maker-form');
const FACES = ['doge.jpg', 'shades.gif', 'deal.gif', 'puppy.gif', 'astronaut.gif', 'rainbow.gif', 'flowers.jpg',
  'sushi.gif', 'lion.jpg', 'bread.jpg', 'sleepy.gif', 'grumpy.gif'];
const nameOf = (file) => file.split('.')[0];
const MOVES = [...ATTENTION, ...ENTRANCES, 'jackInTheBox', 'bounceInDown', 'lightSpeedIn'];
const SPOTS = [['left', 'top', 5, 7, -8], ['right', 'top', 4, 19, 7], ['left', 'bottom', 4, 19, 6], ['right', 'bottom', 5, 7, -6]];
const INKS = ['pink', 'purple', 'plum', 'blue'];

for (const file of FACES) {
  const label = document.createElement('label');
  const radio = Object.assign(document.createElement('input'), { type: 'radio', name: 'doge', value: nameOf(file) });
  radio.setAttribute('aria-label', nameOf(file));
  const image = Object.assign(document.createElement('img'), { src: picture(file), alt: '' });
  label.append(radio, image);
  byId('faces').append(label);
}
maker.elements.move.append(...MOVES.map((move) => new Option(move, move, false, move === 'tada')));

const faceFile = () => FACES.find((file) => nameOf(file) === maker.elements.doge.value) ?? FACES[0];
const thoughts = () => maker.elements.says.value.split(',').map((text) => text.trim().slice(0, 26)).filter(Boolean).slice(0, 4);
/** The size of a thought, in percent of the width, so that it fits. */
const sizeOf = (text) => Math.min(9, 90 / text.length);

function makeDoge() {
  const stage = byId('maker-stage');
  const image = Object.assign(document.createElement('img'), { src: picture(faceFile()), alt: '' });
  image.className = `wow ${maker.elements.move.value}`;
  const stickers = thoughts().map((text, i) => {
    const [side, edge, x, y, tilt] = SPOTS[i];
    const sticker = document.createElement('span');
    sticker.className = 'sticker';
    sticker.style.cssText = `${side}: ${x}%; ${edge}: ${y}%; rotate: ${tilt}deg; color: var(--${INKS[i]}); --size: ${sizeOf(text)}cqw`;
    const word = document.createElement('span');
    word.className = 'wow bounceIn';
    word.dataset.wowDelay = `${0.3 + i * 0.2}s`;
    word.textContent = text;
    sticker.append(word);
    return sticker;
  });
  stage.replaceChildren(image, ...stickers);
  stage.setAttribute('aria-label', `A doge that thinks: ${thoughts().join(', ')}`);
}

MADE.maker = () => {
  const url = new URL(location.href);
  url.search = '';
  url.hash = 'maker';
  url.searchParams.set('doge', nameOf(faceFile()));
  url.searchParams.set('says', thoughts().join(','));
  url.searchParams.set('move', maker.elements.move.value);
  return url.href;
};

/** Draw the same doge on a canvas, to save as a picture. */
async function drawDoge(size = 1080) {
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const draw = canvas.getContext('2d');
  const style = getComputedStyle(document.documentElement);
  const middle = size / 2;
  draw.fillStyle = '#ffcc35';
  draw.fillRect(0, 0, size, size);
  draw.fillStyle = '#ffdc70';
  for (let i = 0; i < 20; i++) {
    const angle = (i * 18 - 90) * Math.PI / 180;
    draw.beginPath();
    draw.moveTo(middle, middle);
    draw.arc(middle, middle, size, angle, angle + Math.PI / 20);
    draw.fill();
  }
  const circle = (radius, y = 0) => {
    draw.beginPath();
    draw.arc(middle, middle + y, radius, 0, Math.PI * 2);
  };
  draw.fillStyle = 'rgb(35 31 32 / .16)';
  circle(size * 0.29, size * 0.015);
  draw.fill();
  draw.fillStyle = '#ffffff';
  circle(size * 0.29);
  draw.fill();
  const image = new Image();
  image.src = picture(faceFile());
  await image.decode();
  draw.save();
  circle(size * 0.274);
  draw.clip();
  const side = size * 0.548;
  draw.drawImage(image, middle - side / 2, middle - side / 2, side, side);
  draw.restore();
  draw.lineJoin = 'round';
  draw.textBaseline = 'middle';
  await document.fonts.load('700 40px "Comic Neue"');
  thoughts().forEach((text, i) => {
    const [across, edge, x, y, tilt] = SPOTS[i];
    const height = size * sizeOf(text) / 100;
    draw.font = `700 ${height}px ${style.getPropertyValue('--comic')}`;
    const width = draw.measureText(text).width;
    const left = across === 'left' ? size * x / 100 : size * (1 - x / 100) - width;
    const top = edge === 'top' ? size * y / 100 : size * (1 - y / 100) - height * 1.2;
    draw.save();
    draw.translate(left + width / 2, top + height * 0.6);
    draw.rotate(tilt * Math.PI / 180);
    draw.lineWidth = height * 0.32;
    draw.strokeStyle = '#ffffff';
    draw.strokeText(text, -width / 2, 0);
    draw.fillStyle = style.getPropertyValue(`--${INKS[i]}`);
    draw.fillText(text, -width / 2, 0);
    draw.restore();
  });
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))), 'image/png');
  });
}

byId('maker-save').addEventListener('click', async ({ currentTarget: button }) => {
  try {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(await drawDoge());
    link.download = 'doge.png';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  } catch {
    // Browsers don't allow it for a page that was opened from a folder.
    button.textContent = 'Not available';
    setTimeout(() => { button.textContent = 'Save picture'; }, 1500);
  }
});

byId('maker-random').addEventListener('click', () => {
  maker.elements.doge.value = nameOf(random(FACES));
  maker.elements.move.value = random(MOVES);
  const starts = ['such', 'very', 'much', 'so', 'many', 'how'];
  const things = ['deploy', 'friday', 'monday', 'meeting', 'coffee', 'pixels', 'bug', 'brave', 'nap', 'snack', 'semicolon', 'weekend'];
  const words = Array.from({ length: 3 }, () => `${starts.splice(Math.floor(Math.random() * starts.length), 1)} ${things.splice(Math.floor(Math.random() * things.length), 1)}`);
  maker.elements.says.value = [...words, 'wow'].join(', ');
  makeDoge();
});
maker.addEventListener('input', makeDoge);
maker.addEventListener('submit', (event) => {
  event.preventDefault();
  makeDoge();
});
maker.elements.doge.value = shared.get('doge');
if (!maker.elements.doge.value) maker.elements.doge.value = nameOf(FACES[1]);
if (shared.has('says')) maker.elements.says.value = shared.get('says').slice(0, 90);
if (MOVES.includes(shared.get('move'))) maker.elements.move.value = shared.get('move');
makeDoge();

/* A doge that walks along as you scroll, and naps when you don't */
const pet = document.createElement('button');
pet.type = 'button';
pet.className = 'pet';
pet.tabIndex = -1;
pet.setAttribute('aria-hidden', 'true');
pet.innerHTML = '<img alt=""><i></i><i></i><span>zzz</span>';
document.body.append(pet);
const petFace = pet.querySelector('img');
let lastY = scrollY;
let stopping;
let dozing;
function rest() {
  pet.classList.remove('pet--walking');
  clearTimeout(dozing);
  dozing = setTimeout(() => {
    petFace.src = picture('sleepy.gif');
    pet.classList.add('pet--asleep');
  }, 5000);
}
function wake() {
  clearTimeout(dozing);
  if (petFace.dataset.awake !== 'yes' || pet.classList.contains('pet--asleep')) petFace.src = picture('doge.jpg');
  petFace.dataset.awake = 'yes';
  pet.classList.remove('pet--asleep');
}
function walk() {
  const progress = Math.min(1, Math.max(0, scrollY / (document.documentElement.scrollHeight - innerHeight || 1)));
  const room = innerWidth - pet.offsetWidth - (innerWidth > 760 ? 260 : 24); // leaves the counter free
  pet.style.translate = `${12 + progress * room}px`;
}
addEventListener('scroll', () => {
  if (Math.abs(scrollY - lastY) < 2) return;
  wake();
  pet.classList.add('pet--walking');
  pet.classList.toggle('pet--left', scrollY > lastY); // the doge in the picture looks to the left
  lastY = scrollY;
  walk();
  clearTimeout(stopping);
  stopping = setTimeout(rest, 160);
}, { passive: true });
addEventListener('resize', walk);
pet.addEventListener('click', () => {
  wake();
  bork();
  pet.animate([{ transform: 'none' }, { transform: 'translateY(-150px) rotate(180deg)', easing: 'ease-in' }, { transform: 'rotate(360deg)' }],
    { duration: 700, easing: 'ease-out' });
  rest();
});
wake();
walk();
rest();

/* The cannon: hold the button to charge it, let go to fire */
const cannon = byId('panic');
const FULL = 1800; // milliseconds
let charging = 0;
let charge = 0;
function load() {
  if (!charging) return;
  charge = Math.min(1, (performance.now() - charging) / FULL);
  cannon.style.setProperty('--charge', charge);
  if (!calm.matches) cannon.style.translate = `${(Math.random() - 0.5) * charge * 14}px ${(Math.random() - 0.5) * charge * 14}px`;
  requestAnimationFrame(load);
}
function unload() {
  charging = 0;
  cannon.style.translate = '';
  cannon.style.setProperty('--charge', 0);
}
cannon.addEventListener('pointerdown', ({ button }) => {
  if (button) return;
  charge = 0;
  charging = performance.now();
  load();
});
addEventListener('pointerup', unload);
addEventListener('pointercancel', () => {
  unload();
  charge = 0;
});
cannon.addEventListener('contextmenu', (event) => event.preventDefault()); // a long press on a phone
cannon.addEventListener('click', (event) => {
  const power = event.detail ? charge : 0; // the keyboard only presses it
  charge = 0;
  if (power < 0.2) return;
  event.stopImmediatePropagation();
  cannon.textContent = power === 1 ? 'Such boom' : 'Much boom';
  bork();
  const { left, top, width } = cannon.getBoundingClientRect();
  rain(Math.round(8 + power * 30), (size) => ({
    x: left + width / 2 + (Math.random() - 0.5) * width,
    y: top - size / 2,
    vx: (Math.random() - 0.5) * 2600 * power,
    vy: -(900 + Math.random() * 1500) * (0.5 + power / 2),
  }));
  if (power === 1) intensify('[boom intensifies]');
}, { capture: true });
