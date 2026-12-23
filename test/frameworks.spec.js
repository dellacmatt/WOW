import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { build } from 'esbuild';
import { compile } from 'svelte/compiler';

const root = fileURLToPath(new URL('..', import.meta.url));
const GAP = 'div', TALL = { style: { height: '3000px' } };

/** Lets esbuild import a component from its source. */
const svelte = (source, generate = 'client') => ({
  name: 'svelte',
  setup({ onResolve, onLoad }) {
    onResolve({ filter: /^App\.svelte$/ }, ({ path }) => ({ path, namespace: 'svelte' }));
    onLoad({ filter: /.*/, namespace: 'svelte' }, () => ({ contents: compile(source, { generate }).js.code, resolveDir: root }));
  },
});

/** Bundle some code with the published files, and run it in an empty page. */
async function run(page, contents, plugins = []) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => ['error', 'warning'].includes(message.type()) && errors.push(message.text()));
  const { outputFiles } = await build({
    stdin: { contents: `const GAP = '${GAP}', TALL = ${JSON.stringify(TALL)};${contents}`, resolveDir: root },
    bundle: true,
    write: false,
    format: 'iife',
    plugins,
    conditions: ['browser'],
    define: {
      'process.env.NODE_ENV': '"development"',
      __VUE_OPTIONS_API__: 'true',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
    },
  });
  await page.setContent('<!doctype html><div id="app"></div>');
  await page.addStyleTag({ path: `${root}dist/wow.css` });
  await page.addScriptTag({ content: outputFiles[0].text });
  return errors;
}

const scrollTo = (page, selector) => page.locator(selector).evaluate((element) => element.scrollIntoView());

test('useWow() runs while the component is mounted, also in strict mode', async ({ page }) => {
  const errors = await run(page, `
    import { createElement as h, StrictMode } from 'react';
    import { createRoot } from 'react-dom/client';
    import { useWow } from 'wowjs/react';
    window.revealed = [];
    function App() {
      useWow({ callback: (box) => window.revealed.push(box.id) });
      return [
        h('p', { key: 1, id: 'a', className: 'wow fadeIn' }, 'A'), h(GAP, { key: 2, ...TALL }),
        h('p', { key: 3, id: 'b', className: 'wow fadeIn' }, 'B'), h(GAP, { key: 4, ...TALL }),
      ];
    }
    const root = createRoot(document.getElementById('app'));
    root.render(h(StrictMode, null, h(App)));
    window.unmount = () => root.unmount();
  `);
  await expect.poll(() => page.evaluate(() => window.revealed)).toEqual(['a']);
  await expect(page.locator('#b')).toHaveCSS('opacity', '0');
  await scrollTo(page, '#b');
  await expect.poll(() => page.evaluate(() => window.revealed)).toEqual(['a', 'b']);

  await page.evaluate(() => {
    window.unmount();
    document.body.insertAdjacentHTML('afterbegin', '<p id="late" class="wow fadeIn">Late</p>');
    scrollTo(0, 0);
  });
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.revealed)).toEqual(['a', 'b']);
  expect(errors.filter((text) => !text.includes('React DevTools'))).toEqual([]);
});

test('useWow() keeps playing when a class changes', async ({ page }) => {
  const errors = await run(page, `
    import { createElement as h, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { useWow } from 'wowjs/react';
    function App() {
      const [active, setActive] = useState('');
      useWow();
      window.change = () => setActive('active ');
      return h('p', { id: 'a', className: active + 'wow fadeIn', 'data-wow-duration': '10s' }, 'A');
    }
    createRoot(document.getElementById('app')).render(h(App));
  `);
  const a = page.locator('#a');
  await expect(a).toHaveClass('wow fadeIn animated');
  await a.evaluate((element) => { [window.animation] = element.getAnimations(); });
  await page.evaluate(() => window.change());
  await expect(a).toHaveClass('active wow fadeIn animated');
  expect(await a.evaluate((element) => element.getAnimations()[0] === window.animation)).toBe(true); // not started again
  expect(errors.filter((text) => !text.includes('React DevTools'))).toEqual([]);
});

test('v-wow sets the animation, and survives a changing class', async ({ page }) => {
  const errors = await run(page, `
    import { createApp, h, ref, resolveDirective, withDirectives } from 'vue';
    import { WowPlugin } from 'wowjs/vue';
    const active = ref(false);
    const value = ref({ animation: 'zoomIn', delay: '10ms', offset: '10%', iteration: 1, then: 'tada', repeat: false });
    window.change = () => { active.value = true; value.value = 'fadeInUp'; };
    const app = createApp({
      render() {
        const wow = resolveDirective('wow');
        return [
          withDirectives(h('p', { id: 'a', class: { active: active.value } }, 'A'), [[wow, value.value]]),
          h(GAP, TALL),
          withDirectives(h('p', { id: 'b' }, 'B'), [[wow]]),
        ];
      },
    });
    app.use(WowPlugin, { offset: 5, animation: 'blurIn' }).mount('#app');
    window.unmount = () => app.unmount();
  `);
  const a = page.locator('#a');
  await expect(a).toHaveAttribute('data-wow-state', 'shown');
  await expect(a).toHaveAttribute('data-wow-offset', '10%');
  await expect(a).toHaveAttribute('data-wow-repeat', 'false');
  await expect(a).toHaveAttribute('data-wow-then', 'tada');
  await expect(a).toHaveClass('wow zoomIn');
  await page.evaluate(() => window.change());
  await expect(a).toHaveClass('active wow fadeInUp');
  await expect(a).not.toHaveAttribute('data-wow-offset');
  await expect(a).toHaveCSS('opacity', '1');

  await expect(page.locator('#b')).toHaveCSS('opacity', '0');
  await expect(page.locator('#b')).toHaveClass('wow blurIn');
  await scrollTo(page, '#b');
  await expect(page.locator('#b')).toHaveAttribute('data-wow-state', 'shown');
  await page.evaluate(() => window.unmount());
  expect(errors).toEqual([]);
});

for (const animateClass of [undefined, 'one two']) {
  test(`v-wow keeps playing when a class changes, with animateClass ${animateClass}`, async ({ page }) => {
    const errors = await run(page, `
      import { createApp, h, ref, resolveDirective, withDirectives } from 'vue';
      import { WowPlugin } from 'wowjs/vue';
      const active = ref(false);
      window.change = () => { active.value = true; };
      createApp({
        render: () => withDirectives(
          h('p', { id: 'a', class: { active: active.value } }, 'A'),
          [[resolveDirective('wow'), { animation: 'fadeIn', duration: '10s' }]],
        ),
      }).use(WowPlugin, { animateClass: ${JSON.stringify(animateClass)} }).mount('#app');
    `);
    const a = page.locator('#a');
    const names = animateClass ?? 'animated';
    await expect(a).toHaveClass(`wow fadeIn ${names}`);
    await a.evaluate((element) => { [window.animation] = element.getAnimations(); });
    await page.evaluate(() => window.change());
    await expect(a).toHaveClass(`active wow fadeIn ${names}`);
    expect(await a.evaluate((element) => element.getAnimations()[0] === window.animation)).toBe(true); // not started again
    expect(errors).toEqual([]);
  });
}

const COMPONENT = `
  <script>
    import { useWow } from 'wowjs/svelte';
    let { options } = $props();
    let active = $state(false);
    useWow(options);
  </script>
  <button onclick={() => { active = true; }}>Change</button>
  <p id="a" class={['wow fadeIn', active && 'active']} data-wow-duration="10s">A</p>
  <div style="height: 3000px"></div>
  {#if active}<p id="b" class="wow fadeIn">B</p>{/if}`;

test('useWow() works in Svelte', async ({ page }) => {
  const errors = await run(page, `
    import { mount, unmount } from 'svelte';
    import App from 'App.svelte';
    window.revealed = [];
    const options = { callback: (box) => window.revealed.push(box.id) };
    const app = mount(App, { target: document.getElementById('app'), props: { options } });
    window.leave = () => unmount(app);
  `, [svelte(COMPONENT)]);
  const revealed = () => page.evaluate(() => window.revealed);
  await expect.poll(revealed).toEqual(['a']);
  await page.click('button');
  await expect(page.locator('#a')).toHaveClass('wow fadeIn active animated');
  await expect(page.locator('#b')).toHaveCSS('opacity', '0');
  await scrollTo(page, '#b');
  await expect.poll(revealed).toEqual(['a', 'b']);

  await page.evaluate(() => {
    window.leave();
    document.body.insertAdjacentHTML('afterbegin', '<p class="wow fadeIn" id="late">Late</p>');
    scrollTo(0, 0);
  });
  await page.waitForTimeout(150);
  expect(await revealed()).toEqual(['a', 'b']);
  expect(errors).toEqual([]);
});

test('useWow() works in Svelte on a server', async () => {
  const { outputFiles } = await build({
    stdin: { contents: `import { render } from 'svelte/server'; import App from 'App.svelte'; export const { body } = render(App);`, resolveDir: root },
    bundle: true, write: false, format: 'esm', platform: 'node', plugins: [svelte(COMPONENT, 'server')],
  });
  const { body } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);
  expect(body).toContain('<p id="a" class="wow fadeIn"');
});

test('React and Vue work on a server', async () => {
  const { createElement } = await import('react');
  const { renderToString } = await import('react-dom/server');
  const { useWow } = await import('wowjs/react');
  function App() {
    useWow();
    return createElement('p', { className: 'wow fadeIn' });
  }
  expect(renderToString(createElement(App))).toBe('<p class="wow fadeIn"></p>');

  const vue = await import('vue');
  const server = await import('vue/server-renderer');
  const { WowPlugin } = await import('wowjs/vue');
  const app = vue.createSSRApp({
    render: () => vue.withDirectives(vue.h('p', { class: 'card' }), [[vue.resolveDirective('wow'), { animation: 'zoomIn', scrub: true }]]),
  }).use(WowPlugin);
  expect(await server.renderToString(app)).toBe('<p class="card wow zoomIn" data-wow-scrub></p>');

  const require = createRequire(import.meta.url);
  expect(typeof require('wowjs/react').useWow).toBe('function');
  expect(typeof require('wowjs/vue').WowPlugin.install).toBe('function');
});
