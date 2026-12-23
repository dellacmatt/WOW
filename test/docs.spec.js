import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const guide = read('llms.txt');

/** The HTML examples that can run on their own: not the CDN setup, and not the Vue templates. */
const examples = (text) => [...text.matchAll(/^```html\n(.*?)^```/gms)]
  .map((match) => match[1])
  .filter((html) => /class="(wow|item)|id="results"/.test(html));

for (const file of ['llms.txt', 'RECIPES.md']) {
  examples(read(file)).forEach((html, i) => {
    test(`${file}: HTML example ${i + 1} reveals its elements`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.setContent(`<!doctype html><style>${read('dist/wow.css')}</style>
        <script>${read('dist/wow.js')}</script>${html}<script>new WOW().init();</script>`);
      const elements = page.locator('.wow, .item');
      await expect(elements.first()).toHaveAttribute('data-wow-state', 'shown');
      for (const element of await elements.all()) {
        await element.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await expect(element).toHaveAttribute('data-wow-state', 'shown');
        expect(await element.evaluate((el) => getComputedStyle(el).animationName)).not.toBe('none');
      }
      expect(errors).toEqual([]);
    });
  });
}

test('the guide lists exactly the animations that exist', () => {
  const table = guide.slice(guide.indexOf('| Group |'), guide.indexOf('There are no others'));
  const listed = [...table.matchAll(/`(\w+)`/g)].map((match) => match[1]).sort();
  const css = ['fade', 'slide', 'zoom', 'bounce', 'turn', 'attention'].map((name) => read(`src/css/${name}.css`)).join('');
  const existing = [...new Set([...css.replace(/\/\*.*?\*\//gs, '').matchAll(/\.([a-z]+[A-Z]?\w*)/g)].map((match) => match[1]))].sort();
  expect(listed).toEqual(existing);
});

test('the types list the same animations', () => {
  const [, union] = read('src/wow.d.ts').match(/type WowAnimation =([^;]+);/);
  const table = guide.slice(guide.indexOf('| Group |'), guide.indexOf('There are no others'));
  const names = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[1]).sort();
  expect(names(union, /'(\w+)'/g)).toEqual(names(table, /`(\w+)`/g));
});

test('the agent skill is up to date with the guide', () => {
  expect(read('skills/wowjs/SKILL.md').endsWith(guide)).toBe(true);
});
