# Changelog

## 2.5.2 (2026-12-23)

### Fixed

- The Tab key no longer stops at animated SVG elements in Chrome.

## 2.5.1 (2026-12-23)

### Added

- `data-wow-then` plays more animations on the same element, one after the other, with an
  optional wait and number of times, such as `tada 5s pulse 2`. `v-wow` takes `then` too.
- A recipe for shorter delays on phones.

## 2.5.0

Not published on its own: these changes are part of 2.5.1.

### Added

- `data-wow-repeat` on an element, or the `repeat` option for the whole page, plays the
  animation every time the element comes into view, instead of only once. `v-wow` takes
  `repeat` too.
- The `animation` option sets the animation of elements that do not name one.

### Changed

- **Elements with only the `wow` class now fade in.** They appeared without an animation
  before. To keep that, start with `new WOW({ animation: '' })`.

## 2.4.0 (2026-12-23)

### Added

- `useWow()` for Svelte, in `wowjs/svelte`.
- Editors suggest the names of the animations for `v-wow`. The type is `WowAnimation`.

### Changed

- Elements also wait for a parent with `opacity: 0`, such as a closed menu or the next slide.
- The script is smaller, and no longer sets a `transition` on elements that wait for a menu.

## 2.3.0 (2026-12-23)

### Changed

- Elements inside of a parent with `visibility: hidden`, such as a closed menu, wait until
  it is visible. They played their animation unseen before.

### Fixed

- `data-wow-stagger` follows the order of the page, whatever order the browser reports.
- Printing no longer shows elements inside of a hidden parent.

## 2.2.0 (2026-12-23)

### Added

- `data-wow-stagger` on a parent shows the elements inside of it one by one.

### Fixed

- Elements near the end of the page are revealed when it can not be scrolled past their
  offset. They stayed hidden before.
- An error in the `callback` no longer keeps other elements hidden. It is still reported.
- Revealed elements stay hidden inside of a parent with `visibility: hidden`.
- Elements are picked up after the `<body>` is replaced, such as by Turbo, and when they
  get the `wow` class later.
- Endless animations that are removed from the page no longer stay in memory.
- Reduced motion is respected with any `animateClass` and stylesheet.
- An animation that ends on `::before` or `::after` no longer cuts the reveal short.
- The animation keeps playing when React or Vue change a class of the element. This needs
  the `live` option, which is on by default.

## 2.1.0 (2026-12-16)

- The npm package includes a guide for AI assistants (`llms.txt`) and the recipes.

## 2.0.1 (2026-12-16)

The code is the same as in 2.0.0. This is the first version that is published from GitHub
Actions, so npm can show which commit it was built from.

## 2.0.0 (2026-12-16)

### Added

- Built-in animations in `wow.css`. WOW.js no longer depends on animate.css, but
  still works with it.
- ES module and CommonJS builds, and TypeScript types.
- Content stays visible when JavaScript is turned off, and animations are skipped
  for people who prefer reduced motion.
- `data-wow-scrub` ties an animation to the scroll position, with CSS scroll-driven
  animations.
- `destroy()` stops an instance for good and releases everything it holds.
- Endless animations pause while they are off screen.
- Separate stylesheets for each group of animations, in `wowjs/css/`.
- `useWow()` for React in `wowjs/react`, and a plugin with a `v-wow` directive for Vue
  in `wowjs/vue`.
- Offsets in percent of the window, such as `data-wow-offset="20%"`.
- Types for the `wow` event.
- The stylesheet shows everything when the script does not load in time, and in print.
- `data-wow-state` tells whether an element is `waiting` or `shown`.
- `sync()` looks for new elements when the `live` option is off.

### Changed

- Waiting elements are hidden with `opacity` instead of `visibility`, so keyboards and
  screen readers can reach them. They are revealed when they get the focus.
- Elements are watched with `IntersectionObserver`, instead of checking their
  position 20 times per second.
- The source is JavaScript instead of CoffeeScript.
- Needs a browser from 2024 or later: Chrome 120, Firefox 120 or Safari 17.
- `require('wowjs')` no longer works by loading `dist/wow.js`, which is now only
  for `<script>` tags.
- The license is now MIT, instead of the GPLv3 or a commercial license.
- The undocumented `boxes`, `all` and `util()` members of an instance are gone.

### Fixed

- Elements inside of a `scrollContainer` stayed hidden when the container was far
  down the page.
- The options object was modified, so it could not be shared by two instances.
- SVG elements never got the animation class, and threw an error at the end.
- Animations ending inside of an element changed the classes of that inner element.
- Elements that were not displayed at first, such as in a modal, are revealed when
  they appear.
- The `mobile` option ignored iPads that identify as Macs.
- Removed elements were kept in memory.

### Upgrading from 1.x

Replace the animate.css stylesheet with `wow.css`. The class names are the same. See
[how to upgrade](MIGRATING.md) for examples, also with animate.css 4.
