// Builds dist/ from src/. Run with --watch to rebuild on every change.
import { copyFile, readFile, rm } from 'node:fs/promises';
import { context } from 'esbuild';

const { version } = JSON.parse(await readFile('package.json', 'utf8'));
const banner = `/*! WOW.js ${version} | MIT | https://github.com/dellacmatt/WOW */`;

const shared = {
  bundle: true,
  target: ['chrome120', 'firefox120', 'safari17'],
  banner: { js: banner, css: banner },
  logLevel: 'info',
};
const builds = [
  { entryPoints: ['src/wow.js'], outfile: 'dist/wow.mjs', format: 'esm' },
  { entryPoints: ['src/wow.js'], outfile: 'dist/wow.cjs', format: 'cjs' },
  { entryPoints: ['src/browser.js'], outfile: 'dist/wow.js', format: 'iife' },
  { entryPoints: ['src/browser.js'], outfile: 'dist/wow.min.js', format: 'iife', minify: true },
  { entryPoints: ['src/wow.css'], outfile: 'dist/wow.css' },
  { entryPoints: ['src/wow.css'], outfile: 'dist/wow.min.css', minify: true },
  { entryPoints: ['src/css/*.css'], outdir: 'dist/css', minify: true },
];

await rm('dist', { recursive: true, force: true });
const contexts = await Promise.all(builds.map((build) => context({ ...shared, ...build })));
await Promise.all(contexts.map((ctx) => ctx.rebuild()));
await copyFile('src/wow.d.ts', 'dist/wow.d.mts');
await copyFile('src/wow.d.ts', 'dist/wow.d.cts');

if (process.argv.includes('--watch')) {
  await Promise.all(contexts.map((ctx) => ctx.watch()));
} else {
  await Promise.all(contexts.map((ctx) => ctx.dispose()));
}
