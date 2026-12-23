import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';

const path = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url));
const GAP = '<div style="height: 3000px"></div>';
const BOX = 'style="height: 100px"';

/** Load a page with the stylesheet and the library, and start it. */
async function setup(page, html, options = {}) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setContent(`<!doctype html><body style="margin: 0">${html}</body>`);
  await page.addStyleTag({ path: path('dist/wow.css') });
  await page.addScriptTag({ path: path('dist/wow.js') });
  await page.evaluate((options) => {
    window.revealed = [];
    window.wow = new WOW({ callback: (box) => window.revealed.push(box.id), ...options }).init();
  }, options);
  await settle(page);
  return errors;
}

/** Time for the observers to run. */
const settle = (page) => page.waitForTimeout(150);
const revealed = (page) => page.evaluate(() => window.revealed);
const expectRevealed = (page, ids) => expect.poll(() => revealed(page)).toEqual(ids);
const scrollTo = async (page, selector) => {
  await page.evaluate((selector) => document.querySelector(selector).scrollIntoView(), selector);
  await settle(page);
};

test.describe('revealing', () => {
  test('reveals what is on screen, and the rest after scrolling', async ({ page }) => {
    await setup(page, `<div id="a" class="wow fadeIn" ${BOX}></div>${GAP}<div id="b" class="wow fadeIn" ${BOX}></div>`);
    await expectRevealed(page, ['a']);
    await expect(page.locator('#a')).toHaveAttribute('data-wow-state', 'shown');
    await expect(page.locator('#b')).toHaveCSS('opacity', '0');

    await scrollTo(page, '#b');
    await expectRevealed(page, ['a', 'b']);
    await expect(page.locator('#b')).toHaveAttribute('data-wow-state', 'shown');
  });

  test('reveals an element only once', async ({ page }) => {
    await setup(page, `<div id="a" class="wow fadeIn" ${BOX}></div>${GAP}<div id="end"></div>`);
    await scrollTo(page, '#end');
    await scrollTo(page, '#a');
    await expectRevealed(page, ['a']);
  });

  test('leaves other elements and inline styles alone', async ({ page }) => {
    await setup(page, `<p id="p" ${BOX}></p><div id="a" class="wow fadeIn" style="height: 100px; color: red"></div>`);
    await expect(page.locator('#p')).not.toHaveClass(/animated/);
    await expect(page.locator('#a')).toHaveCSS('color', 'rgb(255, 0, 0)');
  });

  test('waits for the offset, from the options or the element', async ({ page }) => {
    await setup(page, `
      <div style="height: 450px"></div>
      <div id="a" class="wow fadeIn" ${BOX}></div>
      <div id="b" class="wow fadeIn" data-wow-offset="10" style="height: 20px"></div>${GAP}`, { offset: 200 });
    await expectRevealed(page, ['b']);
    await page.evaluate(() => window.scrollTo(0, 100));
    await settle(page);
    await expectRevealed(page, ['b', 'a']);
  });

  test('reveals elements that were not displayed at first', async ({ page }) => {
    await setup(page, `<div id="modal" style="display: none"><div id="a" class="wow fadeIn" ${BOX}></div></div>`);
    expect(await revealed(page)).toEqual([]);
    await page.evaluate(() => { document.querySelector('#modal').style.display = 'block'; });
    await settle(page);
    await expectRevealed(page, ['a']);
  });
});

test('takes the offset in percent of the window', async ({ page }) => {
  await setup(page, `
    <div style="height: 450px"></div>
    <div id="a" class="wow fadeIn" data-wow-offset="50%" ${BOX}></div>
    <div id="b" class="wow fadeIn" data-wow-offset="5%" style="height: 20px"></div>${GAP}`, { offset: '50%' });
  await expectRevealed(page, ['b']);
  await page.evaluate(() => window.scrollTo(0, 200));
  await expectRevealed(page, ['b', 'a']);
});

test.describe('access', () => {
  test('keyboards and screen readers reach what is not revealed yet', async ({ page }) => {
    await setup(page, `${GAP}<div id="a" class="wow fadeIn" data-wow-offset="9999"><p id="b" class="wow fadeIn" data-wow-offset="9999"><button>Go</button></p></div>${GAP}`);
    await expect(page.getByRole('button', { name: 'Go' })).toHaveCount(1);
    await page.getByRole('button').focus();
    await expect(page.getByRole('button')).toBeFocused();
    await expectRevealed(page, ['b', 'a']);
    await expect(page.locator('#a')).toHaveCSS('opacity', '1');
  });

  test('does not make SVG groups stop the Tab key', async ({ page }) => {
    await setup(page, '<svg width="100" height="100"><g id="a" class="wow fadeIn"><rect width="100" height="100" /></g></svg>');
    await expectRevealed(page, ['a']);
    // Chrome can focus SVG elements that listen for the focus themselves.
    await page.locator('#a').evaluate((group) => group.focus());
    expect(await page.evaluate(() => document.activeElement.id)).toBe('');
  });

  test('shows everything when the script does not load, or too late', async ({ page }) => {
    await page.setContent(`
      <style>${await readFile(path('dist/wow.css'), 'utf8')} :root { --wow-failsafe: 600ms; }</style>
      <div id="a" class="wow fadeInUp" ${BOX}></div><div id="b" class="wow fadeIn" data-wow-scrub ${BOX}></div>`);
    await expect(page.locator('#a')).toHaveCSS('opacity', '1');
    await page.addScriptTag({ path: path('dist/wow.js') });
    expect(await page.evaluate(() => {
      new WOW().init();
      return getComputedStyle(document.querySelector('#a')).opacity;
    })).toBe('1');
    await settle(page);
    await expect(page.locator('#a')).toHaveClass('wow fadeInUp');
  });

  test('does not mistake the failsafe for a late start', async ({ page }) => {
    await page.setContent(`
      <style>${await readFile(path('dist/wow.css'), 'utf8')} #a { opacity: 0.5; }</style>${GAP}<div id="a" class="wow fadeIn" ${BOX}></div>`);
    await page.addScriptTag({ path: path('dist/wow.js') });
    await page.evaluate(() => new WOW().init());
    await expect(page.locator('#a')).toHaveCSS('opacity', '0');
    await scrollTo(page, '#a');
    await expect(page.locator('#a')).toHaveCSS('opacity', '0.5');
  });

  test('prints what is not revealed yet', async ({ page }) => {
    await setup(page, `<div class="wow pulse" ${BOX} data-wow-iteration="infinite"></div>${GAP}
      <div id="a" class="wow fadeIn" ${BOX}></div><div id="b" class="wow fadeIn" data-wow-scrub ${BOX}></div>`);
    await expect(page.locator('#a')).toHaveCSS('opacity', '0');
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('#a')).toHaveCSS('opacity', '1');
    await expect(page.locator('#b')).toHaveCSS('opacity', '1');
  });
});

test.describe('animation', () => {
  test('plays with the timing of the attributes', async ({ page }) => {
    await setup(page, `<div id="a" class="wow slideInLeft" ${BOX} data-wow-duration="2s" data-wow-delay="1s" data-wow-iteration="infinite"></div>`);
    const a = page.locator('#a');
    await expect(a).toHaveClass('wow slideInLeft animated');
    await expect(a).toHaveCSS('animation-name', 'wow-slide');
    await expect(a).toHaveCSS('animation-duration', '2s');
    await expect(a).toHaveCSS('animation-delay', '1s');
    await expect(a).toHaveCSS('animation-iteration-count', 'infinite');
  });

  test('removes only its own classes at the end', async ({ page }) => {
    await setup(page, `<div id="a" class="wow fadeIn not-animated" ${BOX} data-wow-duration="50ms"></div>`, { animateClass: 'animated extra' });
    await expect(page.locator('#a')).toHaveClass('wow fadeIn not-animated');
  });

  test('ignores animations ending inside of a box', async ({ page }) => {
    const errors = await setup(page, `
      <div id="a" class="wow fadeIn" ${BOX} data-wow-duration="10s">
        <svg><rect id="rect" class="animated fadeIn" style="animation-duration: 20ms"/></svg>
      </div>`);
    await settle(page);
    expect(errors).toEqual([]);
    await expect(page.locator('#a')).toHaveClass(/animated/);
    await expect(page.locator('#rect')).toHaveClass('animated fadeIn');
  });

  test('ignores animations ending on ::before and ::after', async ({ page }) => {
    await setup(page, `
      <style>
        @keyframes mark { from { color: red; } }
        #a.animated::before { content: ''; animation: mark 20ms; }
      </style>
      <div id="a" class="wow fadeIn" ${BOX} data-wow-duration="10s"></div>`);
    await settle(page);
    await expect(page.locator('#a')).toHaveClass('wow fadeIn animated');
  });

  test('can be stopped by removing the class', async ({ page }) => {
    await setup(page, `<div id="a" class="wow pulse" ${BOX} data-wow-iteration="infinite"></div>`);
    const a = page.locator('#a');
    await expect(a).toHaveClass('wow pulse animated');
    await a.evaluate((element) => element.classList.remove('animated'));
    await settle(page);
    await a.evaluate((element) => element.classList.add('other'));
    await settle(page);
    await expect(a).toHaveClass('wow pulse other');
  });

  test('animates SVG elements', async ({ page }) => {
    const errors = await setup(page, `
      <svg width="100" height="100"><g id="a" class="wow zoomIn" data-wow-duration="10s"><rect width="50" height="50"/></g></svg>`);
    await expect(page.locator('#a')).toHaveClass('wow zoomIn animated');
    await expect(page.locator('#a')).toHaveCSS('animation-name', 'wow-zoom');
    expect(errors).toEqual([]);
  });

  test('dispatches an event named after the box class', async ({ page }) => {
    await setup(page, `${GAP}<div id="a" class="box fadeIn" ${BOX}></div>`, { boxClass: 'box' });
    const type = await page.evaluate(() => new Promise((resolve) => {
      const box = document.querySelector('#a');
      box.addEventListener('box', (event) => resolve(event.type));
      box.scrollIntoView();
    }));
    expect(type).toBe('box');
  });

  test('plays again with show()', async ({ page }) => {
    await setup(page, `<div id="a" class="wow fadeIn" ${BOX} data-wow-duration="50ms"></div>`);
    await expect(page.locator('#a')).toHaveClass('wow fadeIn');
    const plays = await page.evaluate(() => new Promise((resolve) => {
      const box = document.querySelector('#a');
      const started = [];
      box.addEventListener('animationstart', () => started.push('start'));
      box.addEventListener('animationend', () => resolve(started.length));
      setTimeout(() => resolve('never ended'), 2000);
      window.wow.show(box);
    }));
    expect(plays).toBe(1);
    await expect(page.locator('#a')).toHaveClass('wow fadeIn');
  });

  test('works with other animation libraries', async ({ page }) => {
    await setup(page, `
      <style>
        @keyframes custom { from { opacity: 0; } }
        .animate__custom { animation-name: custom; }
        .animate__animated { animation-duration: 5s; }
      </style>
      <div id="a" class="wow animate__custom" ${BOX}></div>`, { animateClass: 'animate__animated' });
    await expect(page.locator('#a')).toHaveCSS('animation-name', 'custom');
    await expect(page.locator('#a')).toHaveCSS('animation-duration', '5s');
  });
});

test.describe('data-wow-scrub', () => {
  const html = `${GAP}<div id="a" class="wow fadeIn" data-wow-scrub ${BOX}></div>${GAP}`;
  const supported = (page) => page.evaluate(() => CSS.supports('animation-timeline: view()'));
  const opacity = (page) => page.evaluate(() => Number(getComputedStyle(document.querySelector('#a')).opacity));
  const scrollUpTo = (page, y) => page.evaluate((y) => window.scrollTo(0, 3000 - y), y);

  test('follows the scroll position, or plays as usual', async ({ page }) => {
    await setup(page, html);
    if (await supported(page)) {
      await scrollUpTo(page, 500); // the box is 100px above the bottom
      await expect.poll(() => opacity(page)).toBeGreaterThan(0.1);
      expect(await opacity(page)).toBeLessThan(0.9);
      await scrollUpTo(page, 100);
      await expect.poll(() => opacity(page)).toBe(1);
      await scrollUpTo(page, 500);
      await expect.poll(() => opacity(page)).toBeLessThan(0.9);
      expect(await revealed(page)).toEqual([]);
    } else {
      await scrollTo(page, '#a');
      await expectRevealed(page, ['a']);
    }
  });

  test('respects reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setup(page, html);
    await scrollUpTo(page, 500);
    await expect.poll(() => opacity(page)).toBe(1);
    await expect(page.locator('#a')).toHaveAttribute('data-wow-state', 'shown');
  });
});

test('pauses endless animations while they are off screen', async ({ page }) => {
  await setup(page, `
    <div style="overflow: hidden"><div id="a" class="wow slideInLeft" ${BOX} data-wow-iteration="infinite"></div></div>
    <div><div id="b" class="wow fadeIn" ${BOX} data-wow-duration="60s"></div></div>${GAP}<div id="end"></div>`);
  const a = page.locator('#a');
  await settle(page);
  await expect(a).toHaveCSS('animation-play-state', 'running'); // even while it moved itself out of view
  await scrollTo(page, '#end');
  await expect(a).toHaveCSS('animation-play-state', 'paused');
  await expect(page.locator('#b')).toHaveCSS('animation-play-state', 'running');
  await scrollTo(page, '#a');
  await expect(a).toHaveCSS('animation-play-state', 'running');
  await scrollTo(page, '#end');
  await expect(a).toHaveCSS('animation-play-state', 'paused');
  await page.evaluate(() => window.wow.destroy());
  await expect(a).toHaveCSS('animation-play-state', 'running');
});

test('keeps an endless animation going when only its parent is off screen', async ({ page }) => {
  await setup(page, `
    <div style="height: 10px"><div id="a" class="wow pulse" data-wow-iteration="infinite" style="position: fixed; bottom: 0; width: 50px; height: 50px"></div></div>
    ${GAP}<div id="end"></div>`);
  await scrollTo(page, '#end');
  await expect(page.locator('#a')).toHaveCSS('animation-play-state', 'running');
});

test('plays an animation named in the style attribute', async ({ page }) => {
  await setup(page, `
    <style>@keyframes mine { from { opacity: 0; } }</style>${GAP}
    <div id="a" class="wow" style="width: 100px; height: 100px; animation-name: mine"></div>`);
  // A second instance on the same elements must not lose the name either.
  await page.evaluate(() => new window.WOW().init());
  const a = page.locator('#a');
  await expect(a).toHaveCSS('animation-name', 'none');
  await scrollTo(page, '#a');
  await expect(a).toHaveAttribute('data-wow-state', 'shown');
  await settle(page);
  await expect(a).toHaveCSS('animation-name', 'mine');
});

test('destroy() gives back an animation named in the style attribute', async ({ page }) => {
  await setup(page, `${GAP}<div id="a" class="wow" style="width: 100px; height: 100px; animation-name: mine"></div>`);
  await expect(page.locator('#a')).toHaveCSS('animation-name', 'none');
  await page.evaluate(() => window.wow.destroy());
  await expect(page.locator('#a')).toHaveCSS('animation-name', 'mine');
});

test('follows a scroll container that is added, or replaced, later', async ({ page }) => {
  await setup(page, '');
  await page.evaluate(() => {
    window.wow.destroy();
    window.mount = () => {
      document.querySelector('#box')?.remove();
      document.body.insertAdjacentHTML('beforeend', `
        <div id="box" style="height: 200px; overflow: auto">
          <div id="a" class="wow fadeIn" style="height: 100px"></div>
          <div style="height: 1000px"></div>
          <div id="b" class="wow fadeIn" style="height: 100px"></div>
        </div>`);
    };
    new window.WOW({ scrollContainer: '#box' }).init();
  });
  for (let i = 0; i < 2; i++) {
    await page.evaluate(() => window.mount());
    await expect(page.locator('#a')).toHaveAttribute('data-wow-state', 'shown');
    await expect(page.locator('#b')).toHaveCSS('opacity', '0');
    await page.evaluate(() => { document.querySelector('#box').scrollTop = 2000; });
    await expect(page.locator('#b')).toHaveAttribute('data-wow-state', 'shown');
  }
});

test('the separate stylesheets add up to the full one', async () => {
  const keyframes = (css) => [...css.matchAll(/@keyframes ([\w-]+)/g)].map((match) => match[1]).sort();
  const names = ['base', 'fade', 'slide', 'zoom', 'bounce', 'turn', 'attention'];
  const parts = await Promise.all(names.map((name) => readFile(path(`dist/css/${name}.css`), 'utf8')));
  const full = keyframes(await readFile(path('dist/wow.css'), 'utf8'));
  expect(full.length).toBeGreaterThan(20);
  expect(keyframes(parts.join('\n'))).toEqual(full);
});

test.describe('elements added later', () => {
  const add = (page) => page.evaluate(() => {
    document.body.insertAdjacentHTML('afterbegin', '<p><i id="late" class="wow fadeIn" style="display: block; height: 50px"></i></p>');
  });

  test('are picked up', async ({ page }) => {
    await setup(page, '');
    await add(page);
    await settle(page);
    await expectRevealed(page, ['late']);
  });

  test('need sync() when live is off', async ({ page }) => {
    await setup(page, '', { live: false });
    await add(page);
    await settle(page);
    expect(await revealed(page)).toEqual([]);
    await page.evaluate(() => window.wow.sync());
    await settle(page);
    await expectRevealed(page, ['late']);
  });

  test('are still revealed after being moved', async ({ page }) => {
    await setup(page, `${GAP}<div id="a" class="wow fadeIn" ${BOX}></div>`);
    await page.evaluate(() => document.body.prepend(document.querySelector('#a')));
    await settle(page);
    await expectRevealed(page, ['a']);
  });
});

test.describe('scroll container', () => {
  const feed = `${GAP}<div id="feed" style="height: 200px; overflow: auto">
    <div id="a" class="wow fadeIn" ${BOX}></div>
    <div style="height: 1000px"></div>
    <div id="b" class="wow fadeIn" ${BOX}></div>
  </div>${GAP}`;

  test('reveals when both the container and the element are in view', async ({ page }) => {
    await setup(page, feed, { scrollContainer: '#feed', offset: 20 });
    expect(await revealed(page)).toEqual([]);
    await scrollTo(page, '#feed');
    await expectRevealed(page, ['a']);
    await page.evaluate(() => { document.querySelector('#feed').scrollTop = 9999; });
    await settle(page);
    await expectRevealed(page, ['a', 'b']);
  });

  test('picks up elements added to it, and leaves the options alone', async ({ page }) => {
    await setup(page, '<div id="feed" style="height: 200px; overflow: auto"></div>', { scrollContainer: '#feed' });
    await page.evaluate(() => {
      document.querySelector('#feed').innerHTML = '<div id="late" class="wow fadeIn" style="height: 50px"></div>';
    });
    await settle(page);
    await expectRevealed(page, ['late']);
    expect(await page.evaluate(() => {
      const options = { scrollContainer: '#feed' };
      new WOW(options).init();
      new WOW(options).init();
      return options;
    })).toEqual({ scrollContainer: '#feed' });
  });
});

test('stops, shows later elements right away, and can resume', async ({ page }) => {
  await setup(page, `${GAP}<div id="a" class="wow fadeIn" ${BOX}></div>`);
  await page.evaluate(() => {
    window.wow.stop();
    document.body.insertAdjacentHTML('beforeend', '<div id="late" class="wow fadeIn" style="height: 50px"></div>');
  });
  await scrollTo(page, '#a');
  expect(await revealed(page)).toEqual([]);
  await expect(page.locator('#late')).toHaveAttribute('data-wow-state', 'shown');
  await page.evaluate(() => window.wow.start());
  await settle(page);
  await expectRevealed(page, ['a']);
});

test.describe('destroy()', () => {
  test('shows waiting elements, and ignores new ones', async ({ page }) => {
    await setup(page, `${GAP}<div id="a" class="wow fadeIn" ${BOX}></div>`);
    await page.evaluate(() => {
      window.wow.destroy();
      document.body.insertAdjacentHTML('afterbegin', '<div id="late" class="wow fadeIn" style="height: 50px"></div>');
    });
    await scrollTo(page, '#a');
    await expect(page.locator('#a')).toHaveAttribute('data-wow-state', 'shown');
    await expect(page.locator('#a')).toHaveClass('wow fadeIn');
    await expect(page.locator('#late')).toHaveCSS('opacity', '0');
    expect(await revealed(page)).toEqual([]);
  });

  test('makes room for a new instance', async ({ page }) => {
    await setup(page, `${GAP}<div id="a" class="wow fadeIn" ${BOX}></div>`);
    await page.evaluate(() => {
      window.wow.destroy();
      window.wow = new WOW({ callback: (box) => window.revealed.push(`new ${box.id}`) }).init();
    });
    await expect(page.locator('#a')).toHaveCSS('opacity', '0');
    await scrollTo(page, '#a');
    await expectRevealed(page, ['new a']);
  });

  test('cancels init() when the page is not ready yet', async ({ page }) => {
    await setup(page, '<div id="a" class="box"></div>');
    await page.evaluate(() => {
      Object.defineProperty(document, 'readyState', { value: 'loading', configurable: true });
      const wow = new WOW({ boxClass: 'box', callback: (box) => window.revealed.push(box.id) }).init();
      wow.destroy();
      document.dispatchEvent(new Event('DOMContentLoaded'));
    });
    await settle(page);
    expect(await revealed(page)).toEqual([]);
  });
});

test.describe('environments', () => {
  for (const device of ['iPhone', 'Macintosh']) {
    test.describe(device, () => {
      test.use({ userAgent: device });

      test('shows everything right away when mobile is off', async ({ page }) => {
        await page.evaluate(() => Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }));
        await setup(page, `${GAP}<div id="a" class="wow fadeIn" ${BOX}></div>`, { mobile: false });
        expect(await revealed(page)).toEqual([]);
        await expect(page.locator('#a')).toHaveAttribute('data-wow-state', 'shown');
      });
    });
  }

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('shows everything', async ({ page }) => {
      await page.setContent(`<style>${await readFile(path('dist/wow.css'), 'utf8')}</style><div class="wow">Hello</div>`);
      await expect(page.locator('.wow')).toHaveCSS('opacity', '1');
    });
  });

  test('respects reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setup(page, `<div id="a" class="wow fadeIn" ${BOX} data-wow-duration="60s" data-wow-delay="60s" data-wow-iteration="infinite"></div>`);
    await expect(page.locator('#a')).toHaveClass('wow fadeIn');
    await expect(page.locator('#a')).toHaveCSS('opacity', '1');
  });

  test('respects reduced motion with other animation libraries', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setup(page, `
      <style>
        @keyframes custom { from { opacity: 0; } }
        .custom { animation: custom 60s 60s infinite both; }
      </style>
      <div id="a" class="wow custom" ${BOX}></div>
      <div id="b" class="wow custom" ${BOX} data-wow-duration="60s" data-wow-delay="60s" data-wow-iteration="infinite"></div>`, { animateClass: 'other' });
    for (const id of ['#a', '#b']) {
      await expect(page.locator(id)).toHaveClass('wow custom');
      await expect(page.locator(id)).toHaveCSS('opacity', '1');
    }
  });

  test('can be loaded on a server, as a module or with require()', async () => {
    const module = await import('wowjs');
    const required = createRequire(import.meta.url)('wowjs');
    expect(module.default).toBe(module.WOW);
    expect(typeof new module.WOW().init).toBe('function');
    expect(typeof new required.WOW().init).toBe('function');
  });
});

test('every animation in the README exists', async ({ page }) => {
  const section = (await readFile(path('README.md'), 'utf8')).split('## Animations')[1].split('\n## ')[0];
  const names = [...section.matchAll(/`([a-zA-Z]+)`/g)].map((match) => match[1]);
  expect(names.length).toBeGreaterThan(30);
  await setup(page, names.map((name) => `<div id="${name}" class="animated ${name}" style="animation-duration: 60s"></div>`).join(''));
  const missing = await page.evaluate((names) => names.filter((name) => (
    document.getElementById(name).getAnimations().length === 0
  )), names);
  expect(missing).toEqual([]);
});

test.describe('an offset near the end', () => {
  const box = `<div id="a" class="wow fadeIn" ${BOX}></div>`;

  for (const offset of [150, '20%']) {
    test(`reveals the last element, with ${offset}`, async ({ page }) => {
      await setup(page, `${GAP}${box}`, { offset });
      expect(await revealed(page)).toEqual([]);
      await page.evaluate(() => window.scrollTo(0, 2450)); // on screen, but not at the end
      await settle(page);
      expect(await revealed(page)).toEqual([]);
      await page.evaluate(() => window.scrollTo(0, 99999));
      await expectRevealed(page, ['a']);
    });
  }

  test('reveals everything on a page that does not scroll', async ({ page }) => {
    await setup(page, `<div style="height: 480px"></div>${box}`, { offset: 150 });
    await expectRevealed(page, ['a']);
  });

  test('reveals when the window becomes high enough', async ({ page }) => {
    await setup(page, `<div style="height: 550px"></div>${box}`, { offset: 150 });
    expect(await revealed(page)).toEqual([]);
    await page.setViewportSize({ width: 800, height: 660 });
    await expectRevealed(page, ['a']);
  });

  test('works when the body has its own overflow', async ({ page }) => {
    await setup(page, `<style>html, body { height: 100%; } body { overflow-x: hidden; }</style>${GAP}${box}`, { offset: 150 });
    await page.evaluate(() => window.scrollTo(0, 99999));
    await expectRevealed(page, ['a']);
  });

  for (const scrollContainer of ['#main', null]) {
    test(`waits for the end of an inner scroller, with scrollContainer ${scrollContainer}`, async ({ page }) => {
      await setup(page, `<div id="main" style="height: 600px; overflow: auto">${GAP}${box}</div>`, { offset: 150, scrollContainer });
      await page.evaluate(() => { document.querySelector('#main').scrollTop = 2450; });
      await settle(page);
      expect(await revealed(page)).toEqual([]);
      await page.evaluate(() => { document.querySelector('#main').scrollTop = 99999; });
      await expectRevealed(page, ['a']);
    });
  }
});

test('an error in the callback does not keep other elements hidden', async ({ page }) => {
  const errors = await setup(page, `<div id="a" class="wow fadeIn" ${BOX}></div><div id="b" class="wow fadeIn" ${BOX}></div>`);
  expect(errors).toEqual([]);
  await page.evaluate(() => {
    window.wow.destroy();
    document.body.innerHTML = '<p id="c" class="wow fadeIn">C</p><p id="d" class="wow fadeIn">D</p>';
    new WOW({ callback: (box) => { throw new Error(`failed ${box.id}`); } }).init();
  });
  await expect(page.locator('#c')).toHaveAttribute('data-wow-state', 'shown');
  await expect(page.locator('#d')).toHaveAttribute('data-wow-state', 'shown');
  await expect.poll(() => errors.length).toBe(2);
  expect(errors[0]).toContain('failed c');
});

test.describe('inside of a hidden parent', () => {
  const menu = (attributes = '') => `<div id="menu" style="visibility: hidden" ${attributes}>
    <div id="a" class="wow fadeIn" ${BOX}></div><div id="b" class="wow fadeIn" ${BOX}></div></div>`;
  const style = (page, property, value) => page.evaluate(([property, value]) => {
    document.querySelector('#menu').style[property] = value;
  }, [property, value]);

  for (const [name, css] of [
    ['', ''],
    [', that fades in', '#menu { transition: visibility .2s, opacity .2s; }'],
    [', without any transitions on the page', '* { transition: none !important; }'],
  ]) {
    test(`waits until the parent is visible${name}`, async ({ page }) => {
      await setup(page, `<style>${css}</style>${menu('data-wow-stagger="0.1s"')}<div id="c" class="wow fadeIn" ${BOX}></div>`);
      await expectRevealed(page, ['c']);
      await expect(page.locator('#a')).toHaveCSS('visibility', 'hidden');
      await style(page, 'visibility', 'visible');
      await expectRevealed(page, ['c', 'a', 'b']);
      await expect(page.locator('#a')).toHaveCSS('visibility', 'visible');
      await expect(page.locator('#b')).toHaveCSS('animation-delay', '0.1s');
      expect(await page.evaluate(() => document.querySelector('#a').style.transition)).toBe('');
    });
  }

  test('leaves the transition of the element alone', async ({ page }) => {
    await setup(page, `<div id="menu" style="visibility: hidden">
      <div id="a" class="wow fadeIn" style="height: 100px; transition: color 3s"></div></div>`);
    await expect(page.locator('#a')).toHaveCSS('transition', 'color 3s');
    await style(page, 'visibility', 'visible');
    await expectRevealed(page, ['a']);
    await expect(page.locator('#a')).toHaveCSS('transition', 'color 3s');
  });

  for (const [name, open] of [
    ['with a transition', { transition: 'opacity .3s', opacity: 1 }],
    ['at once', { opacity: 1 }],
  ]) {
    test(`waits for a transparent parent further up, that opens ${name}`, async ({ page }) => {
      await setup(page, `<div id="menu" style="opacity: 0" data-wow-stagger="0.1s"><section>
        <div id="a" class="wow fadeIn" ${BOX}></div><div id="b" class="wow fadeIn" ${BOX}></div></section></div>
        <div id="c" class="wow fadeIn" ${BOX}></div>`);
      await page.waitForTimeout(300);
      expect(await revealed(page)).toEqual(['c']);
      await page.evaluate((open) => Object.assign(document.querySelector('#menu').style, open), open);
      await expectRevealed(page, ['c', 'a', 'b']);
      await expect(page.locator('#b')).toHaveCSS('animation-delay', '0.1s');
    });
  }

  test('opens while the page keeps scrolling', async ({ page }) => {
    await setup(page, `${menu()}<div style="height: 450px"></div>`);
    await page.evaluate(() => {
      window.scrolling = setInterval(() => window.scrollTo(0, scrollY ? 0 : 50), 20);
      document.querySelector('#menu').style.visibility = 'visible';
    });
    await expectRevealed(page, ['a', 'b']);
  });

  test('does not wait for other elements that are not revealed yet', async ({ page }) => {
    await setup(page, `<div id="a" class="wow fadeIn" data-wow-delay="5s"><p id="b" class="wow fadeIn">B</p></div>
      <div style="height: 450px"></div>
      <div id="c" class="wow fadeIn" data-wow-offset="5000"><p id="d" class="wow fadeIn">D</p></div>${GAP}`);
    await expectRevealed(page, ['a', 'b', 'd']);
  });

  test('stops looking when nothing waits any more', async ({ page }) => {
    await page.addInitScript(() => {
      window.timers = new Set();
      const { setInterval: start, clearInterval: stop } = window;
      window.setInterval = (...args) => { const id = start(...args); window.timers.add(id); return id; };
      window.clearInterval = (id) => { window.timers.delete(id); stop(id); };
    });
    await page.goto('about:blank');
    const timers = () => page.evaluate(() => window.timers.size);
    await setup(page, menu());
    expect(await timers()).toBe(1);
    await page.evaluate(() => document.querySelector('#a').remove());
    await style(page, 'visibility', 'visible');
    await expectRevealed(page, ['b']);
    await expect.poll(timers).toBe(0);

    await page.evaluate((html) => { document.body.innerHTML = html; }, menu());
    await expect.poll(timers).toBe(1);
    await page.evaluate(() => window.wow.destroy());
    await expect.poll(timers).toBe(0);
  });

  test('works with several instances, when one of them is destroyed', async ({ page }) => {
    const errors = await setup(page, '');
    await page.evaluate((html) => {
      window.wow.destroy();
      document.body.innerHTML = html;
      const other = new WOW().init();
      window.wow = new WOW({ callback: (box) => window.revealed.push(box.id) }).init();
      other.destroy();
    }, `${menu()}<div id="c" class="wow fadeIn" ${BOX}></div>`);
    await expectRevealed(page, ['c']);
    await style(page, 'visibility', 'visible');
    await expectRevealed(page, ['c', 'a', 'b']);
    expect(errors).toEqual([]);
  });

  test('also when it was not displayed in between', async ({ page }) => {
    await setup(page, menu());
    await style(page, 'display', 'none');
    await settle(page);
    await style(page, 'visibility', 'visible');
    await style(page, 'display', 'block');
    await expectRevealed(page, ['a', 'b']);
  });

  test('also when it is moved out of there', async ({ page }) => {
    await setup(page, menu());
    await page.evaluate(() => document.body.append(document.querySelector('#b')));
    await expectRevealed(page, ['b']);
  });

  test('also near the end of the page, and after stop()', async ({ page }) => {
    await setup(page, menu(), { offset: 550 });
    expect(await revealed(page)).toEqual([]);
    await page.evaluate(() => window.wow.stop());
    await style(page, 'visibility', 'visible');
    await settle(page);
    expect(await revealed(page)).toEqual([]);
    await page.evaluate(() => window.wow.start());
    await expectRevealed(page, ['a', 'b']);
  });

  test('stays hidden after destroy(), and in print', async ({ page }) => {
    await setup(page, menu());
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('#a')).toHaveCSS('visibility', 'hidden');
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => window.wow.destroy());
    await expect(page.locator('#a')).toHaveCSS('visibility', 'hidden');
    await style(page, 'visibility', 'visible');
    await expect(page.locator('#a')).toHaveCSS('opacity', '1');
    expect(await revealed(page)).toEqual([]);
  });

  test('does not wait for a rule from version 1 on the element itself', async ({ page }) => {
    await setup(page, `<style>.wow { visibility: hidden; }</style>
      <div id="a" class="wow fadeIn"><p id="b" class="wow fadeIn">B</p></div>`);
    await expectRevealed(page, ['a', 'b']);
    await expect(page.locator('#b')).toHaveCSS('visibility', 'visible');
  });
});

test('picks up elements in a new body', async ({ page }) => {
  await setup(page, '');
  await page.evaluate(() => {
    const body = document.createElement('body');
    body.innerHTML = '<p id="a" class="wow fadeIn">A</p>';
    document.body.replaceWith(body);
  });
  await expectRevealed(page, ['a']);
});

test('picks up elements that get the class later', async ({ page }) => {
  await setup(page, `<p id="a">A</p>${GAP}<p id="b">B</p>`);
  await page.evaluate(() => {
    for (const id of ['a', 'b']) {
      document.getElementById(id).className = 'wow fadeIn';
    }
  });
  await expectRevealed(page, ['a']);
  await expect(page.locator('#b')).toHaveAttribute('data-wow-state', 'waiting');
  await scrollTo(page, '#b');
  await expectRevealed(page, ['a', 'b']);
});

test('lets go of endless animations that are removed', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'garbage collection is not predictable elsewhere');
  await setup(page, '<div id="parent"></div>');
  await page.evaluate(() => {
    document.querySelector('#parent').innerHTML = `<p class="wow pulse" data-wow-iteration="infinite">A</p>`.repeat(5);
    window.references = [...document.querySelectorAll('.wow')].map((box) => new WeakRef(box));
  });
  await expect(page.locator('.wow.animated')).toHaveCount(5);
  await settle(page);
  await page.evaluate(() => document.querySelector('#parent').replaceChildren());
  await expect.poll(async () => {
    await page.requestGC();
    return page.evaluate(() => window.references.filter((reference) => reference.deref()).length);
  }).toBe(0);
});

test.describe('data-wow-stagger', () => {
  const item = (id, attributes = '') => `<div id="${id}" class="wow fadeIn" ${BOX} ${attributes}></div>`;
  const delays = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.wow')].map((box) => (
    [box.id, Number(parseFloat(getComputedStyle(box).animationDelay).toFixed(3))]
  ))));

  test('shows what comes into view together one by one, and starts again for the rest', async ({ page }) => {
    await setup(page, `
      <div data-wow-stagger="100ms">${item('a')}${item('b')}${item('c', 'data-wow-delay="1s"')}${GAP}${item('d')}${item('e')}</div>`);
    await expectRevealed(page, ['a', 'b', 'c']);
    expect(await delays(page)).toMatchObject({ a: 0, b: 0.1, c: 1.2 });
    await scrollTo(page, '#e');
    await expectRevealed(page, ['a', 'b', 'c', 'd', 'e']);
    expect(await delays(page)).toMatchObject({ d: 0, e: 0.1 });
  });

  test('counts each parent on its own, and leaves other elements alone', async ({ page }) => {
    await setup(page, `
      <div data-wow-stagger="0.1s">${item('a')}${item('b')}</div>
      <div data-wow-stagger="0.2s">${item('c')}${item('d')}</div>${item('e')}`);
    await expectRevealed(page, ['a', 'b', 'c', 'd', 'e']);
    expect(await delays(page)).toEqual({ a: 0, b: 0.1, c: 0, d: 0.2, e: 0 });
  });

  test('limits the wait, and ignores a value that is not a time', async ({ page }) => {
    await setup(page, `
      <div data-wow-stagger="0.4s">${item('a')}${item('b')}${item('c')}</div>
      <div data-wow-stagger="0.4s" style="--wow-stagger-max: 2s">${item('d')}${item('e')}${item('f')}</div>
      <div data-wow-stagger="100">${item('g')}${item('h')}</div>`.replaceAll('height: 100px', 'height: 20px'));
    await expect.poll(() => delays(page)).toEqual({ a: 0, b: 0.4, c: 0.5, d: 0, e: 0.4, f: 0.8, g: 0, h: 0 });
  });

  test('works for elements added later, and near the end of the page', async ({ page }) => {
    await setup(page, `<div id="list" data-wow-stagger="0.1s" style="padding-top: 400px"></div>`, { offset: 9999 });
    await page.evaluate((html) => { document.querySelector('#list').innerHTML = html; }, `${item('a')}${item('b')}`);
    await expectRevealed(page, ['a', 'b']);
    expect(await delays(page)).toEqual({ a: 0, b: 0.1 });
  });

  test('does not wait with reduced motion, or for the keyboard', async ({ page }) => {
    await setup(page, `${GAP}<div data-wow-stagger="0.1s">${item('a')}${item('b', 'tabindex="0"')}</div>${GAP}`, { offset: 9999 });
    await page.locator('#b').focus();
    await expectRevealed(page, ['b']);
    expect(await delays(page)).toMatchObject({ b: 0 });

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setup(page, `<div data-wow-stagger="0.1s">${item('a')}${item('b')}</div>`);
    await expectRevealed(page, ['a', 'b']);
    expect(await delays(page)).toEqual({ a: 0, b: 0 });
  });
});

test.describe('data-wow-repeat', () => {
  const box = (id, attributes = 'data-wow-repeat', animation = 'fadeIn') => (
    `<div id="${id}" class="wow ${animation}" ${BOX} data-wow-duration="50ms" ${attributes}></div>`
  );
  const END = `${GAP}<div id="end"></div>`;
  const state = (page, id, value) => expect(page.locator(id)).toHaveAttribute('data-wow-state', value);

  test('plays every time an element comes into view, from above and below', async ({ page }) => {
    await setup(page, `<div id="top"></div>${GAP}${box('a')}${box('b', '')}${END}`);
    for (const [away, times] of [['#end', 1], ['#top', 2], ['#end', 3]]) {
      await scrollTo(page, '#a');
      await expect.poll(async () => (await revealed(page)).filter((id) => id === 'a').length).toBe(times);
      await scrollTo(page, away);
      await state(page, '#a', 'waiting');
      await expect(page.locator('#a')).toHaveCSS('opacity', '0');
    }
    expect((await revealed(page)).filter((id) => id === 'b')).toHaveLength(1);
    await state(page, '#b', 'shown');
  });

  test('works for the whole page, except for the elements that opt out', async ({ page }) => {
    await setup(page, `${box('a', '')}${box('b', 'data-wow-repeat="false"')}${box('c', 'data-wow-scrub')}${END}`, { repeat: true });
    await scrollTo(page, '#end');
    await state(page, '#a', 'waiting');
    await state(page, '#b', 'shown');
    if (await page.evaluate(() => CSS.supports('animation-timeline: view()'))) {
      await state(page, '#c', 'shown');
    }
  });

  test('finishes an animation first, also when it moves the element off screen', async ({ page }) => {
    await setup(page, `
      <div style="overflow: hidden">
        <div id="a" class="wow slideInLeft" ${BOX} data-wow-repeat data-wow-duration="600ms"></div>
      </div>${END}`);
    await scrollTo(page, '#end');
    await state(page, '#a', 'shown');
    await state(page, '#a', 'waiting');
    await scrollTo(page, '#a');
    await page.waitForTimeout(700);
    await state(page, '#a', 'shown');
    expect(await revealed(page)).toEqual(['a', 'a']);
  });

  test('works with endless animations, and without an animation', async ({ page }) => {
    await setup(page, `
      <div>${box('a', 'data-wow-repeat data-wow-iteration="infinite"', 'pulse')}</div>
      <div id="b" class="wow" data-wow-repeat ${BOX}></div>${END}`, { animation: '' });
    for (const times of [1, 2, 3]) {
      await scrollTo(page, '#a');
      await expect.poll(async () => (await revealed(page)).length).toBe(times * 2);
      await expect(page.locator('#a')).toHaveCSS('animation-play-state', 'running');
      await scrollTo(page, '#end');
      await state(page, '#a', 'waiting');
      await state(page, '#b', 'waiting');
    }
  });

  test('staggers again, by what comes into view together', async ({ page }) => {
    await setup(page, `<div data-wow-stagger="100ms">${box('a')}<br>${box('b')}</div>${END}`);
    await expectRevealed(page, ['a', 'b']);
    await expect(page.locator('#b')).toHaveCSS('animation-delay', '0.1s');
    await scrollTo(page, '#end');
    await state(page, '#b', 'waiting');
    await scrollTo(page, '#b');
    await expectRevealed(page, ['a', 'b', 'b']);
    await expect(page.locator('#b')).toHaveCSS('animation-delay', '0s');
  });

  test('does not flicker with a negative offset, or in a container that is off screen', async ({ page }) => {
    await setup(page, `
      <div style="height: 700px"></div>${box('a', 'data-wow-repeat data-wow-offset="-300"')}${END}`);
    await page.waitForTimeout(300);
    expect(await revealed(page)).toEqual(['a']);

    await setup(page, `
      <div id="box" style="height: 200px; overflow: auto">${box('b')}<div style="height: 1000px"></div></div>${END}`, { scrollContainer: '#box' });
    await scrollTo(page, '#end');
    await page.waitForTimeout(300);
    expect(await revealed(page)).toEqual(['b']);
    await scrollTo(page, '#box');
    await page.evaluate(() => document.querySelector('#box').scrollTo(0, 1000));
    await state(page, '#b', 'waiting');
    await page.evaluate(() => document.querySelector('#box').scrollTo(0, 0));
    await expectRevealed(page, ['b', 'b']);
  });

  test('stays shown with the focus, and with reduced motion', async ({ page }) => {
    await setup(page, `<div id="a" class="wow fadeIn" data-wow-repeat data-wow-duration="50ms"><button>A</button></div>${END}`);
    await expect(page.locator('#a')).not.toHaveClass(/animated/); // the end of the animation
    await page.locator('button').focus();
    await scrollTo(page, '#end');
    await state(page, '#a', 'shown');
    await page.locator('button').blur();
    await state(page, '#a', 'waiting');

    await page.goto('about:blank');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setup(page, `${box('a')}${END}`);
    await expectRevealed(page, ['a']);
    await scrollTo(page, '#end');
    await state(page, '#a', 'shown');
  });

  test('goes on after stop() and start(), and ends with destroy()', async ({ page }) => {
    await setup(page, `${box('a')}${END}`);
    await page.evaluate(() => window.wow.stop());
    await scrollTo(page, '#end');
    await state(page, '#a', 'shown');
    await page.evaluate(() => window.wow.start());
    await state(page, '#a', 'waiting');
    await page.evaluate(() => window.wow.destroy());
    await state(page, '#a', 'shown');
    await scrollTo(page, '#a');
    await scrollTo(page, '#end');
    await state(page, '#a', 'shown');
  });
});

test.describe('data-wow-then', () => {
  const box = (then, attributes = '', classes = 'fadeIn') => (
    `<div id="a" class="wow ${classes}" ${BOX} data-wow-duration="60ms" data-wow-then="${then}" ${attributes}></div>`
  );
  /** Load a page that keeps a list of the animations that start, and how often they play. */
  async function play(page, html, options) {
    await page.goto('about:blank');
    return setup(page, `<script>
      window.played = [];
      document.addEventListener('animationstart', ({ target, animationName }) => {
        if (target.id === 'a' && target.dataset.wowState) { // not before the start
          window.played.push(animationName.replace('wow-', '') + ' ' + getComputedStyle(target).animationIterationCount);
        }
      });
    </script>${html}`, options);
  }
  const played = (page) => page.evaluate(() => window.played);
  const expectPlayed = (page, list) => expect.poll(() => played(page)).toEqual(list);

  test('plays the animations in order, with their waits and times', async ({ page }) => {
    const errors = await play(page, box('tada 300ms pulse 2 pulse', 'data-wow-delay="10ms" data-wow-iteration="2"'));
    await expectPlayed(page, ['fade 2', 'tada 1']);
    await expect(page.locator('#a')).toHaveCSS('opacity', '1'); // during the wait
    await expectPlayed(page, ['fade 2', 'tada 1', 'pulse 2', 'pulse 1']);

    // Everything is as it was, and nothing plays again.
    await expect(page.locator('#a')).toHaveAttribute('class', 'wow fadeIn');
    await page.waitForTimeout(200);
    expect(await played(page)).toHaveLength(4);
    expect(await page.evaluate(() => {
      const { animationDelay, animationIterationCount, animationFillMode, animationTimingFunction } = document.querySelector('#a').style;
      return [animationDelay, animationIterationCount, animationFillMode, animationTimingFunction];
    })).toEqual(['10ms', '2', '', '']);
    expect(await revealed(page)).toEqual(['a']);
    expect(errors).toEqual([]);
  });

  test('repeats the first animation, and keeps its class', async ({ page }) => {
    await play(page, box('100ms rubberBand', '', 'rubberBand'));
    await expectPlayed(page, ['rubber-band 1', 'rubber-band 1']);
    await expect(page.locator('#a')).toHaveAttribute('class', 'wow rubberBand');
  });

  test('uses the easing and origin of each animation, and skips names that do not exist', async ({ page }) => {
    await play(page, `<style>#a { transition: opacity 1s; }</style>${box('oops 5s swing', 'data-wow-iteration="1"', 'slideInUp')}`);
    const a = page.locator('#a');
    await expect(a).toHaveClass('wow slideInUp animated swing');
    await expect(a).toHaveCSS('animation-name', 'wow-swing');
    await expect(a).toHaveCSS('animation-timing-function', 'ease');
    expect(await a.evaluate((box) => getComputedStyle(box).transformOrigin.split(' ')[1])).toBe('0px');
  });

  test('starts from the first animation with data-wow-repeat and show()', async ({ page }) => {
    await play(page, `<div id="top"></div>${box('tada', 'data-wow-repeat')}${GAP}<div id="end"></div>`);
    await expectPlayed(page, ['fade 1', 'tada 1']);
    await expect(page.locator('#a')).not.toHaveClass(/animated/);
    await scrollTo(page, '#end');
    await expect(page.locator('#a')).toHaveAttribute('data-wow-state', 'waiting');
    await scrollTo(page, '#top');
    await expectPlayed(page, ['fade 1', 'tada 1', 'fade 1', 'tada 1']);
    await expect(page.locator('#a')).not.toHaveClass(/animated/);
    await page.evaluate(() => { window.wow.show(document.querySelector('#a')); });
    await expect.poll(async () => (await played(page)).slice(4)).toEqual(['fade 1', 'tada 1']);
  });

  test('show() starts over in the middle', async ({ page }) => {
    await play(page, box('5s tada', 'data-wow-delay="20ms"'));
    const a = page.locator('#a');
    await expect(a).toHaveClass('wow fadeIn animated tada');
    await page.evaluate(() => { window.wow.show(document.querySelector('#a')); });
    await expect(a).toHaveClass('wow fadeIn animated');
    await expect(a).toHaveCSS('animation-delay', '0.02s');
    await expectPlayed(page, ['fade 1', 'fade 1']);
    await expect(a).toHaveClass('wow fadeIn animated tada');
  });

  test('pauses an endless one off screen, and starts over with data-wow-repeat', async ({ page }) => {
    await play(page, `<div>${box('pulse infinite')}</div>${GAP}<div id="end"></div>`);
    const a = page.locator('#a');
    await expectPlayed(page, ['fade 1', 'pulse infinite']);
    await scrollTo(page, '#end');
    await expect(a).toHaveCSS('animation-play-state', 'paused');
    await scrollTo(page, '#a');
    await expect(a).toHaveCSS('animation-play-state', 'running');

    await play(page, `<div>${box('pulse infinite', 'data-wow-repeat')}</div>${GAP}<div id="end"></div>`);
    for (const times of [1, 2, 3]) {
      await scrollTo(page, '#a');
      await expectPlayed(page, Array(times).fill(['fade 1', 'pulse infinite']).flat());
      await scrollTo(page, '#end');
      await expect(a).toHaveAttribute('data-wow-state', 'waiting');
    }
  });

  test('goes on when a class changes, and with an animation from the options', async ({ page }) => {
    await play(page, box('5s tada', '', ''), { animation: 'zoomIn' });
    const a = page.locator('#a');
    await expect(a).toHaveClass('wow animated tada');
    await a.evaluate((box) => { box.className = 'wow active'; });
    await expect(a).toHaveClass('wow active animated tada');
    await expect(a).toHaveCSS('animation-name', 'wow-tada');
  });

  test('ends with destroy(), and with reduced motion', async ({ page }) => {
    await play(page, box('tada').replace('60ms', '400ms'));
    await page.evaluate(() => window.wow.destroy());
    await expect(page.locator('#a')).not.toHaveClass(/animated/);
    expect(await played(page)).toEqual(['fade 1']);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await play(page, box('tada pulse infinite'));
    await expect(page.locator('#a')).not.toHaveClass(/animated/);
    expect(await played(page)).toEqual(['fade 1']);
  });

  test('works with inline styles, and with the classes of animate.css', async ({ page }) => {
    const css = '<style>@keyframes in { from { opacity: 0; } } @keyframes out { to { opacity: .5; } } .x__in { animation-name: in; } .x__out { animation-name: out; } .x__on { animation-duration: 50ms; animation-fill-mode: both; }</style>';
    await play(page, `${css}<div id="a" class="wow x__in" style="height: 100px; opacity: .9" data-wow-then="x__out"></div>`, { animateClass: 'x__on' });
    await expectPlayed(page, ['in 1', 'out 1']);
    await expect(page.locator('#a')).toHaveAttribute('class', 'wow x__in');
    await expect(page.locator('#a')).toHaveCSS('opacity', '0.9');
  });
});

test.describe('elements without an animation', () => {
  const html = `
    <style>@keyframes mine { from { opacity: 0; } } .mine { animation-name: mine; }</style>
    <div id="a" class="wow" ${BOX}></div><div id="b" class="wow mine" ${BOX}></div>`;

  test('fade in, and do not keep the class', async ({ page }) => {
    await setup(page, html.replaceAll('<div', '<div data-wow-duration="400ms"'));
    await expect(page.locator('#a')).toHaveCSS('animation-name', 'wow-fade');
    await expect(page.locator('#b')).toHaveCSS('animation-name', 'mine');
    await expect(page.locator('#a')).toHaveAttribute('class', 'wow');
  });

  test('keep playing when a class changes', async ({ page }) => {
    await setup(page, html);
    const playing = await page.evaluate(async () => {
      const box = document.querySelector('#a');
      const [before] = box.getAnimations();
      box.className = 'wow active';
      await Promise.resolve();
      return box.getAnimations()[0] === before && box.className;
    });
    expect(playing).toBe('wow active animated fadeIn');
  });

  test('take another one from the options', async ({ page }) => {
    await setup(page, html, { animation: 'zoomIn' });
    await expect(page.locator('#a')).toHaveCSS('animation-name', 'wow-zoom');
    await expect(page.locator('#b')).toHaveCSS('animation-name', 'mine');
  });

  test('just appear when it is empty', async ({ page }) => {
    await setup(page, html, { animation: '' });
    await expect(page.locator('#a')).toHaveAttribute('data-wow-state', 'shown');
    await expect(page.locator('#a')).toHaveCSS('animation-name', 'none');
    await expect(page.locator('#a')).toHaveCSS('opacity', '1');
  });
});

test('stopping in the callback keeps the other elements waiting', async ({ page }) => {
  await setup(page, '');
  await page.evaluate(() => {
    window.wow.destroy();
    const wow = new WOW({ callback: (box) => { window.revealed.push(box.id); wow.destroy(); } });
    document.body.innerHTML = '<p id="a" class="wow fadeIn">A</p><p id="b" class="wow fadeIn">B</p>';
    wow.init();
  });
  await settle(page);
  expect(await revealed(page)).toEqual(['a']);
  await expect(page.locator('#b')).toHaveAttribute('data-wow-state', 'shown'); // without an animation
});

test('stays small', async () => {
  expect(gzipSync(await readFile(path('dist/wow.min.js'))).length).toBeLessThan(3584);
  expect(gzipSync(await readFile(path('dist/wow.min.css'))).length).toBeLessThan(2048);
});
