# Contributing

Bug reports and pull requests are welcome.

## Report a bug

[Open an issue](https://github.com/dellacmatt/WOW/issues/new) with the version, the
browser, and a small page that shows the problem, for example on
[CodePen](https://codepen.io/). Report security problems
[in private](SECURITY.md) instead.

## Change the code

You need Node.js 22 or later.

```bash
npm install
npx playwright install   # the browsers for the tests
npm run dev              # rebuild on every change
npm test                 # build, check the types, then test in three browsers
```

| Folder | What is in it |
| --- | --- |
| `src/` | The library, its types, and the React, Vue and Svelte helpers |
| `src/css/` | The animations, one file for each group |
| `dist/` | The built files. Commit them, but do not edit them by hand |
| `test/` | Tests for the library, the types, the helpers and the demo |
| `index.html`, `css/`, `js/` | The demo. Open `index.html` to try your changes. Merging to `main` publishes it |
| `assets/` | The pictures and fonts of the demo, and the animation in the README |

Run one test in one browser with:

```bash
npx playwright test --project=webkit -g "scroll container"
```

Before you open a pull request:

- Add a test that fails without your change.
- Add a line to the [changelog](CHANGELOG.md) when people will notice it.
- Keep it small. The tests fail when the script is larger than 3.5 KB compressed, or
  the stylesheet larger than 2 KB.

Contributions are accepted under the [MIT license](LICENSE) of the project.

## Release

For maintainers: set the version in `package.json`, then create a GitHub release with
the same version as its tag, such as `v2.0.1`. It is published to npm after the
tests pass, as `beta` when it is marked as a pre-release.
