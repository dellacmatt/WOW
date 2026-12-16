# Changelog

## 2.0.0-beta.1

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
- React and Vue examples.
- `sync()` looks for new elements when the `live` option is off.

### Changed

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

Replace the animate.css stylesheet with `wow.css`. The class names are the same.
To keep animate.css 3, leave it in place and add `.wow { visibility: hidden; }`.
