// Builds dist/ from src/. Run with --watch to rebuild on every change.
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { context } from 'esbuild';
import { minify } from 'terser';

const { version } = JSON.parse(await readFile('package.json', 'utf8'));
const banner = `/*! WOW.js ${version} | MIT | https://github.com/dellacmatt/WOW */`;

const shared = {
  bundle: true,
  target: ['chrome120', 'firefox120', 'safari17'],
  banner: { js: banner, css: banner },
  logLevel: 'info',
};
// Makes the script about 4% smaller than esbuild does on its own.
const terser = {
  name: 'terser',
  setup({ initialOptions, onEnd }) {
    initialOptions.write = false;
    onEnd(async ({ outputFiles }) => {
      if (outputFiles?.length) {
        const { code } = await minify(outputFiles[0].text, { ecma: 2022, compress: { passes: 4 }, format: { comments: /^!/ } });
        await mkdir('dist', { recursive: true });
        await writeFile(initialOptions.outfile, `${code}\n`);
      }
    });
  },
};
const builds = [
  { entryPoints: ['src/wow.js'], outfile: 'dist/wow.mjs', format: 'esm' },
  { entryPoints: ['src/wow.js'], outfile: 'dist/wow.cjs', format: 'cjs' },
  ...['react', 'vue'].flatMap((name) => [['mjs', 'esm'], ['cjs', 'cjs']].map(([extension, format]) => ({
    entryPoints: [`src/${name}.js`],
    outfile: `dist/${name}.${extension}`,
    format,
    packages: 'external',
    // Next.js and others only run hooks in files that start with this.
    ...(name === 'react' && { banner: { js: `'use client';\n${banner}` } }),
  }))),
  // Svelte itself has no CommonJS version.
  { entryPoints: ['src/svelte.js'], outfile: 'dist/svelte.mjs', format: 'esm', packages: 'external' },
  { entryPoints: ['src/browser.js'], outfile: 'dist/wow.js', format: 'iife' },
  { entryPoints: ['src/browser.js'], outfile: 'dist/wow.min.js', format: 'iife', minify: true, plugins: [terser] },
  { entryPoints: ['src/wow.css'], outfile: 'dist/wow.css' },
  { entryPoints: ['src/wow.css'], outfile: 'dist/wow.min.css', minify: true },
  { entryPoints: ['src/css/*.css'], outdir: 'dist/css', minify: true },
];

await rm('dist', { recursive: true, force: true });
const contexts = await Promise.all(builds.map((build) => context({ ...shared, ...build })));
await Promise.all(contexts.map((ctx) => ctx.rebuild()));
for (const name of ['wow', 'react', 'vue']) {
  await copyFile(`src/${name}.d.ts`, `dist/${name}.d.mts`);
  await copyFile(`src/${name}.d.ts`, `dist/${name}.d.cts`);
}
await copyFile('src/svelte.d.ts', 'dist/svelte.d.mts');

// The agent skill is the AI guide, with a description of when to use it.
const guide = await readFile('llms.txt', 'utf8');
await mkdir('skills/wowjs', { recursive: true });
await writeFile('skills/wowjs/SKILL.md', `---
name: wowjs
description: Add scroll animations to a web page with WOW.js 2 (npm package wowjs). Use when the user wants elements to fade, slide, zoom or otherwise animate into view on scroll, follow the scroll position, or when a project already uses WOW.js or wowjs.
license: MIT
---

${guide}`);

if (process.argv.includes('--watch')) {
  await Promise.all(contexts.map((ctx) => ctx.watch()));
} else {
  await Promise.all(contexts.map((ctx) => ctx.dispose()));
}
