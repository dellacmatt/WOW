import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

const url = new URL('../index.html', import.meta.url).href;

/** Elements that take up space, but were never revealed. */
const forgotten = (page) => page.evaluate(() => (
  [...document.querySelectorAll('main .wow, header .wow, footer .wow')]
    .filter((element) => element.getClientRects().length && element.dataset.wowState !== 'shown')
    .map((element) => element.outerHTML.slice(0, 80))
));

async function open(page, query = '', start = '.letter') {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto(url + query);
  await expect(page.locator(start).first()).toHaveAttribute('data-wow-state', 'shown');
  return errors;
}

async function scrollThrough(page) {
  const { height, step } = await page.evaluate(() => ({ height: document.body.scrollHeight, step: innerHeight / 2 }));
  for (let y = 0; y <= height + step; y += step) {
    // Wait until it is drawn: a busy machine could skip a part of the page.
    await page.evaluate((y) => new Promise((resolve) => {
      scrollTo(0, y);
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    }), y);
    await page.waitForTimeout(150);
  }
}

for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
  test(`the demo reveals everything on a ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors = await open(page);
    await scrollThrough(page);
    expect(errors).toEqual([]);
    await page.click('#menu-button');
    await page.locator('#menu').evaluate((menu) => menu.scrollIntoView({ block: 'end' }));
    await expect.poll(() => forgotten(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.click('#panic');
    await expect(page.locator('#panic')).toHaveText('I said no');
    expect(errors).toEqual([]);
  });
}

test('the demo copies the prompt for AI assistants', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => { window.copied = text; } } });
  });
  await open(page);
  await page.click('[data-copy=ai-prompt]');
  await expect(page.locator('[data-copy=ai-prompt]')).toHaveText('Copied');
  expect(await page.evaluate(() => window.copied)).toContain('npm install wowjs');
});

test('the demo works with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await open(page);
  await scrollThrough(page);
  await page.click('#menu-button');
  await page.locator('#menu').evaluate((menu) => menu.scrollIntoView({ block: 'end' }));
  await expect.poll(() => forgotten(page)).toEqual([]);
  await expect(page.locator('.less-motion')).toBeVisible();
  expect(errors).toEqual([]);
});

test('the result stays in sight on a phone while the settings change', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  // The longest snippet
  await open(page, '?animation=fadeInRight&duration=2&delay=1&iteration=3&stagger=0.2&distance=200');
  await expect(page.locator('.less-motion')).toBeHidden();
  await expect(page.locator('#counter')).toBeHidden();
  expect((await page.locator('.play-result').boundingBox()).height).toBeLessThanOrEqual(300);
  for (const control of ['[name=animation]', '[name=distance]', '#controls [type=submit]']) {
    await page.locator(control).evaluate((element) => element.scrollIntoView({ block: 'end' }));
    await expect(page.locator(control)).toBeInViewport({ ratio: 0.95 });
    await expect(page.locator('#stage')).toBeInViewport({ ratio: 0.95 });
  }
});

test('the full example works on its own', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => { window.copied = text; } } });
  });
  await open(page, '?animation=tada&duration=2&stagger=0.2');
  await page.click('[data-copy=example]');
  await expect(page.locator('[data-copy=example]')).toHaveText('Copied');
  const html = await page.evaluate(() => window.copied);
  expect(html.split('<div class="wow tada" data-wow-duration="2s">Hello</div>')).toHaveLength(4);

  const example = await page.context().newPage();
  await example.route('https://cdn.jsdelivr.net/npm/wowjs@2/**', (route) => (
    route.fulfill({ path: fileURLToPath(new URL(`../dist/${route.request().url().split('/').pop()}`, import.meta.url)) })
  ));
  await example.setContent(html);
  const box = example.locator('.wow').last();
  await expect(box).toHaveAttribute('data-wow-state', 'waiting');
  await box.scrollIntoViewIfNeeded();
  await expect(box).toHaveAttribute('data-wow-state', 'shown');
});

test('the menu reveals its items when it opens, each time', async ({ page }) => {
  const errors = await open(page);
  const items = page.locator('#menu li');
  const button = page.locator('#menu-button');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.locator('#menu').evaluate((menu) => menu.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(300);
  await expect(items.first()).toHaveAttribute('data-wow-state', 'waiting');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(items.last()).toHaveAttribute('data-wow-state', 'shown');
  await expect(items.last()).toHaveCSS('animation-delay', '0.32s');
  await expect(items.last()).not.toHaveClass(/animated/); // the end of the animation
  await button.click();
  await expect(items.last()).toBeHidden();
  await button.click();
  await expect(items.last()).toHaveClass(/animated/);
  expect(errors).toEqual([]);
});

test('the playground shows its settings, and reads them from a link', async ({ page }) => {
  const errors = await open(page, '?animation=fadeInRight&distance=200&scrub=1#playground', '.playground .wow');
  await expect(page.locator('#snippet')).toHaveText('<div class="wow fadeInRight" data-wow-scrub style="--wow-distance: 200px;"></div>');
  await page.uncheck('[name=scrub]');
  await page.selectOption('[name=animation]', 'tada');
  await expect(page.locator('#snippet')).toHaveText('<div class="wow tada"></div>');
  expect(errors).toEqual([]);
});

test('the playground staggers three elements', async ({ page }) => {
  const errors = await open(page, '?animation=zoomIn&stagger=0.2#playground', '.playground .wow');
  const line = '  <div class="wow zoomIn"></div>\n';
  expect(await page.locator('#snippet').textContent()).toBe(`<div data-wow-stagger="0.2s">\n${line.repeat(3)}</div>`);
  const boxes = page.locator('#stage .wow');
  await expect(boxes).toHaveCount(3);
  await page.locator('#stage').scrollIntoViewIfNeeded();
  await expect(boxes.nth(2)).toHaveCSS('animation-delay', '0.4s');
  const stage = await page.locator('#stage').boundingBox();
  const last = await boxes.nth(2).evaluate((box) => { box.style.animation = 'none'; return box.getBoundingClientRect().right; });
  expect(last).toBeLessThanOrEqual(stage.x + stage.width);
  await page.check('[name=scrub]');
  await expect(boxes).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('the playground plays a second animation', async ({ page }) => {
  const errors = await open(page, '?animation=zoomIn&then=tada&duration=0.2#playground', '.playground .wow');
  await expect(page.locator('#snippet')).toHaveText('<div class="wow zoomIn" data-wow-duration="0.2s" data-wow-then="tada"></div>');
  await expect(page.locator('#stage .wow')).toHaveCSS('animation-name', 'wow-tada');
  await page.check('[name=scrub]');
  await expect(page.locator('[name=then]')).toBeDisabled();
  await expect(page.locator('#snippet')).not.toContainText('then');
  expect(errors).toEqual([]);
});

test('the playground repeats when you scroll in it', async ({ page }) => {
  const errors = await open(page, '?animation=zoomIn&duration=0.2&repeat=1');
  await expect(page.locator('#snippet')).toHaveText('<div class="wow zoomIn" data-wow-duration="0.2s" data-wow-repeat></div>');
  const box = page.locator('#stage .wow');
  for (let i = 0; i < 2; i++) {
    await box.evaluate((element) => element.scrollIntoView({ block: 'center' }));
    await expect(box).toHaveAttribute('data-wow-state', 'shown');
    await page.locator('#stage').evaluate((stage) => stage.scrollTo(0, 0));
    await expect(box).toHaveAttribute('data-wow-state', 'waiting');
  }
  await page.check('[name=scrub]');
  await expect(page.locator('[name=repeat]')).toBeDisabled();
  await expect(page.locator('#snippet')).not.toContainText('repeat');
  expect(errors).toEqual([]);
});

test('the demo adds tiles, and lists every animation', async ({ page }) => {
  await open(page);
  const tiles = page.locator('#mosaic .tile');
  await expect(tiles).toHaveCount(32);
  await page.click('#more');
  await expect(tiles).toHaveCount(48);
  const missing = await page.evaluate(() => {
    const box = document.createElement('div');
    document.body.append(box);
    return [...document.querySelectorAll('[name=animation] option')].map((option) => option.value).filter((name) => {
      box.className = `animated ${name}`;
      return box.getAnimations().length === 0;
    });
  });
  expect(missing).toEqual([]);
});

test('the doges fall when you press the button, can be thrown, and leave', async ({ page }) => {
  test.slow();
  const errors = await open(page);
  await page.locator('#panic').evaluate((button) => button.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(300);
  await page.click('#panic');
  const doges = page.locator('.rain img');
  await expect(doges).toHaveCount(6);
  await page.waitForTimeout(2500);
  // They still roll, so a busy machine may press next to one: then try again.
  await expect(async () => {
    await page.mouse.up();
    const doge = await page.evaluateHandle(() => [...document.querySelectorAll('.rain img')].find((image) => {
      const { x, y, width, height } = image.getBoundingClientRect();
      return document.elementFromPoint(x + width / 2, y + height / 2) === image; // nothing covers it
    }));
    const box = await doge.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(400, 200, { steps: 5 });
    await page.waitForTimeout(100); // it moves with the next frame
    const held = await doge.boundingBox();
    expect(Math.abs(held.x + held.width / 2 - 400)).toBeLessThan(5);
    expect(Math.abs(held.y + held.height / 2 - 200)).toBeLessThan(5);
  }).toPass({ timeout: 6000 });
  await page.mouse.up();
  await expect(doges).toHaveCount(0, { timeout: 25000 });
  await expect(page.locator('.rain > *')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('no doges fall with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.click('#panic');
  await expect(page.locator('#panic')).toHaveText('I said no');
  await expect(page.locator('.rain > *')).toHaveCount(0);
});

test('the doge puts on sunglasses when you click it', async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator('.portal .letter')).toHaveAttribute('data-wow-state', 'shown');
  await page.waitForTimeout(2000); // the end of its entrance
  const { width } = page.viewportSize();
  const doge = await page.locator('.portal image').boundingBox();
  await page.mouse.click(width / 2, doge.y + doge.height / 2);
  await expect(page.locator('.shades')).toHaveClass(/shades--on/);
  await page.mouse.move(0, 0);
  await expect(page.locator('.shades')).toHaveCSS('opacity', '1');
  expect(errors).toEqual([]);
});

test('the hunt counts each hidden doge once', async ({ page }) => {
  const errors = await open(page);
  const hidden = page.locator('.hidden-doge');
  await expect(hidden).toHaveCount(10);
  await hidden.first().focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(page.locator('#counter')).toHaveText('1 of 10 doges found');
  for (const doge of (await hidden.all()).slice(1)) await doge.evaluate((button) => button.click());
  await expect(page.locator('#hunt-status')).toHaveText('All doges found. Such hunter, wow.');
  await expect(page.locator('.rain .gold').first()).toBeAttached();
  expect(errors).toEqual([]);
});

test('every hidden doge can be clicked', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' }); // so that nothing moves in front of them
  await open(page);
  for (const doge of await page.locator('.hidden-doge').all()) await doge.click();
  await expect(page.locator('#counter')).toHaveText('all doges found, such hunter');
});

test('a doge of your own travels in a link', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => { window.copied = text; } } });
  });
  const errors = await open(page, '?doge=lion&says=such+<b>test</b>,very+link&move=swing#maker', '#maker-stage .wow');
  const stage = page.locator('#maker-stage');
  await expect(stage.locator('.sticker')).toHaveText(['such <b>test</b>', 'very link']);
  await expect(stage.locator('img')).toHaveAttribute('src', /lion/);
  await expect(stage.locator('img')).toHaveClass(/swing/);
  await page.fill('[name=says]', 'one, two, three, four, five');
  await expect(stage.locator('.sticker')).toHaveCount(4);
  await page.click('[data-copy=maker]');
  await expect(page.locator('[data-copy=maker]')).toHaveText('Copied');
  const link = new URL(await page.evaluate(() => window.copied));
  expect(Object.fromEntries(link.searchParams)).toEqual({ doge: 'lion', says: 'one,two,three,four', move: 'swing' });
  expect(link.hash).toBe('#maker');
  expect(errors).toEqual([]);
});

test('the button fires doges when you hold it', async ({ page }) => {
  const errors = await open(page);
  const button = page.locator('#panic');
  await button.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(300);
  const box = await button.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(2000);
  await page.mouse.up();
  await expect(button).toHaveText('Such boom');
  expect(await page.locator('.rain img').count()).toBeGreaterThan(20);
  expect(errors).toEqual([]);
});

test('night mode turns on and off', async ({ page }) => {
  const errors = await open(page);
  const button = page.getByRole('button', { name: 'Night mode' });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('body')).toHaveCSS('color', 'rgb(255, 255, 255)');
  await button.click();
  await expect(page.locator('body')).toHaveCSS('color', 'rgb(35, 31, 32)');
  expect(errors).toEqual([]);
});

test('the name of the author stays in the corner', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page);
  const by = page.getByRole('link', { name: 'such work by Matt Dellac' });
  await expect(by).toHaveAttribute('href', 'https://dellac.io');
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await expect(by).toBeInViewport({ ratio: 0.99 }); // not 1, because the browser rounds the tilted box
  await page.waitForTimeout(500);
  const [pet, name] = [await page.locator('.pet').boundingBox(), await by.boundingBox()];
  expect(pet.x + pet.width).toBeLessThan(name.x + 8); // the doge stops before it
});
