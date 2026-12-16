# WOW.js

[![Test](https://github.com/dellacmatt/WOW/actions/workflows/test.yml/badge.svg)](https://github.com/dellacmatt/WOW/actions/workflows/test.yml)
[![npm](https://img.shields.io/npm/v/wowjs.svg)](https://www.npmjs.com/package/wowjs)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Reveal CSS animations as you scroll down a page.

[![The WOW.js demo page: shapes animate into view while scrolling](assets/demo.gif)](https://dellacmatt.github.io/WOW/)

**[See the live demo](https://dellacmatt.github.io/WOW/)**

- Add a class to an element, and it animates when it comes into view.
- No dependencies. The animations are included.
- Picks up elements added to the page later.
- Respects reduced motion, and keeps your content visible without JavaScript.

## Install

Version 2 is in beta:

```bash
npm install wowjs@beta
```

```javascript
import WOW from 'wowjs';
import 'wowjs/wow.css';

new WOW().init();
```

Or without a build step:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/wowjs@beta/dist/wow.min.css">
<script src="https://cdn.jsdelivr.net/npm/wowjs@beta/dist/wow.min.js"></script>
<script>
  new WOW().init();
</script>
```

Then add the `wow` class and the name of an animation:

```html
<section class="wow slideInLeft">Hello</section>
<section class="wow slideInRight">World</section>
```

## Animations

| | |
| --- | --- |
| Fade | `fadeIn` `fadeInUp` `fadeInDown` `fadeInLeft` `fadeInRight` `blurIn` |
| Slide | `slideInUp` `slideInDown` `slideInLeft` `slideInRight` |
| Zoom | `zoomIn` `zoomInUp` `zoomInDown` `zoomInLeft` `zoomInRight` |
| Bounce | `bounceIn` `bounceInUp` `bounceInDown` `bounceInLeft` `bounceInRight` |
| Turn | `flipInX` `flipInY` `rotateIn` `rollIn` `lightSpeedIn` `jackInTheBox` |
| Attention | `bounce` `flash` `pulse` `rubberBand` `shake` `swing` `tada` `wobble` `jello` `heartBeat` |

Change all of them at once with two custom properties:

```css
:root {
  --wow-duration: 0.6s;
  --wow-distance: 24px; /* how far the fadeIn animations move */
}
```

To load less CSS, pick only the groups you use. `base.css` is always needed:

```javascript
import 'wowjs/css/base.css';
import 'wowjs/css/fade.css'; // or slide, zoom, bounce, turn, attention
```

Any other CSS animation works too. For [animate.css](https://animate.style/) 4:

```javascript
new WOW({ animateClass: 'animate__animated' }).init();
```

```html
<section class="wow animate__backInUp">Hello</section>
```

## Settings per element

| Attribute | What it does | Example |
| --- | --- | --- |
| `data-wow-duration` | How long the animation takes | `2s` |
| `data-wow-delay` | Time to wait before it starts | `0.5s` |
| `data-wow-offset` | Distance in pixels from the bottom of the window before it starts | `100` |
| `data-wow-iteration` | How often it plays. Endless animations pause while they are off screen | `3` or `infinite` |

```html
<section class="wow slideInLeft" data-wow-duration="2s" data-wow-delay="0.5s"></section>
```

### Follow the scroll position

Add `data-wow-scrub` to move the animation with the scroll position, forwards and
backwards, instead of playing it once:

```html
<section class="wow fadeInUp" data-wow-scrub></section>
```

This uses CSS scroll-driven animations, without any JavaScript. Browsers that do
not support them play the animation once, as usual. The other attributes and the
`callback` do not apply. Change when it starts and ends with the `--wow-range`
property, an [`animation-range`](https://developer.mozilla.org/docs/Web/CSS/animation-range).

An `overflow: hidden` parent counts as the scrolling element. Use
`overflow: clip` there instead.

## React, Vue and others

Start WOW.js once, where your app starts. It finds the elements your components
add later, so there is nothing to do in the components themselves:

```jsx
import { createRoot } from 'react-dom/client';
import WOW from 'wowjs';
import 'wowjs/wow.css';

new WOW().init();
createRoot(document.getElementById('root')).render(<App />);
```

```jsx
const Card = ({ title }) => <article className="wow fadeInUp">{title}</article>;
```

In Vue, do the same before `createApp(App).mount('#app')`. See the full
[React](examples/react.html) and [Vue](examples/vue.html) examples, live
[here](https://dellacmatt.github.io/WOW/examples/react.html) and
[here](https://dellacmatt.github.io/WOW/examples/vue.html).

With server-side rendering, start it in code that only runs in the browser, such
as an effect in your root layout. Clean up with `destroy()`:

```jsx
useEffect(() => {
  const wow = new WOW().init();
  return () => wow.destroy();
}, []);
```

## Options

```javascript
new WOW({ offset: 100, mobile: false }).init();
```

| Option | Default | What it does |
| --- | --- | --- |
| `boxClass` | `'wow'` | Class of the elements to reveal. `wow.css` only hides `.wow`, so hide your own class yourself |
| `animateClass` | `'animated'` | Class that starts the animation |
| `offset` | `0` | Default distance in pixels from the bottom of the window |
| `mobile` | `true` | Animate on mobile devices. When `false`, elements are shown right away |
| `live` | `true` | Watch for elements added to the page later |
| `callback` | `null` | Function called with each element when it is revealed |
| `scrollContainer` | `null` | Scrolling element to follow instead of the window, or its selector |

## Methods

| Method | What it does |
| --- | --- |
| `init()` | Starts once the page is ready |
| `stop()` | Stops animating. Elements added afterwards are shown without an animation |
| `start()` | Resumes after `stop()` |
| `show(element)` | Shows an element and plays its animation, again if it was shown before |
| `destroy()` | Stops for good and lets go of the page. Elements still waiting are shown without an animation |
| `sync()` | Looks for new elements, when `live` is off |

## Browsers

Chrome 120, Firefox 120, Safari 17 and later. For older browsers, use
[version 1.1.3](https://www.npmjs.com/package/wowjs/v/1.1.3).

## Contribute

The source is in `src/`. Do not edit the files in `dist/` by hand.

```bash
npm install
npx playwright install   # the browsers for the tests
npm test                 # build, then test in Chrome, Firefox and Safari
npm run dev              # rebuild on every change
```

Open `index.html` to try your changes. Please add a test for each fix, and report
bugs in the [issues](https://github.com/dellacmatt/WOW/issues). Changes are listed
in the [changelog](CHANGELOG.md).

Contributions are accepted under the same license as the project.

## Release

Set the version in `package.json`, then create a GitHub release with the same
version as its tag, such as `v2.0.0-beta.1`. It is published to npm after the
tests pass, as `beta` when it is marked as a pre-release.

## License

[MIT](LICENSE).

## Credits

Made by [Matt Dellac](https://dellac.io) ([@MattDellac](https://x.com/MattDellac)),
with [Attila Oláh](https://github.com/attilaolah) and
[many others](https://github.com/dellacmatt/WOW/graphs/contributors).
Version 2 covers fixes first proposed by
[Tejakshaya](https://github.com/dellacmatt/WOW/pull/387),
[gurkantuna](https://github.com/dellacmatt/WOW/pull/354),
[manuabhijit](https://github.com/dellacmatt/WOW/pull/331),
[frankdannhauer](https://github.com/dellacmatt/WOW/pull/326),
[cusspvz](https://github.com/dellacmatt/WOW/pull/249) and
[mikelambert](https://github.com/dellacmatt/WOW/pull/236).
Initiated and designed by [Vincent Le Moign](https://www.webalys.com/).
