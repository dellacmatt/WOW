# WOW.js

[![Test](https://github.com/dellacmatt/WOW/actions/workflows/test.yml/badge.svg)](https://github.com/dellacmatt/WOW/actions/workflows/test.yml)
[![npm](https://img.shields.io/npm/v/wowjs.svg)](https://www.npmjs.com/package/wowjs)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Reveal CSS animations as you scroll down a page. Much scroll, very reveal.

[![The WOW.js demo page: the word WOW with a doge for an O, then doges that slide, roll and bounce into view while scrolling](assets/demo.gif)](https://dellacmatt.github.io/WOW/)

**[See the live demo](https://dellacmatt.github.io/WOW/)**, with the doges of the first one from 2014. Try every
animation in its [playground](https://dellacmatt.github.io/WOW/#playground), [make your own doge](https://dellacmatt.github.io/WOW/#maker), find the ten hidden
ones, and do not press the button at the end.

- Add a class to an element, and it animates when it comes into view.
- No dependencies. The animations are included.
- Picks up elements added to the page later.
- Works with keyboards and screen readers, and respects reduced motion.
- About 3.4 KB of JavaScript, compressed. React, Vue and Svelte helpers are included.

## Install

Coming from version 1? See [how to upgrade](MIGRATING.md).

```bash
npm install wowjs
```

```javascript
import WOW from 'wowjs';
import 'wowjs/wow.css';

new WOW().init();
```

Or without a build step:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/wowjs@2/dist/wow.min.css">
<script src="https://cdn.jsdelivr.net/npm/wowjs@2/dist/wow.min.js"></script>
<script>
  new WOW().init();
</script>
```

Then add the `wow` class and the name of an animation:

```html
<section class="wow slideInLeft">Hello</section>
<section class="wow slideInRight">World</section>
```

Or start from a template on StackBlitz: [plain HTML](https://stackblitz.com/github/dellacmatt/WOW/tree/main/starters/html),
[React](https://stackblitz.com/github/dellacmatt/WOW/tree/main/starters/react),
[Vue](https://stackblitz.com/github/dellacmatt/WOW/tree/main/starters/vue) or
[Svelte](https://stackblitz.com/github/dellacmatt/WOW/tree/main/starters/svelte). The [recipes](RECIPES.md) have
complete examples to copy.

### With an AI assistant

Most AI models remember version 1. Give yours the [guide for version 2](https://dellacmatt.github.io/WOW/llms.txt),
or use the "Copy prompt for AI" button on the [demo page](https://dellacmatt.github.io/WOW/).
Coding agents can install it as a skill:

```bash
npx skills add dellacmatt/WOW
```

The guide is also in the npm package, as `node_modules/wowjs/llms.txt`.

## Animations

| | |
| --- | --- |
| Fade | `fadeIn` `fadeInUp` `fadeInDown` `fadeInLeft` `fadeInRight` `blurIn` |
| Slide | `slideInUp` `slideInDown` `slideInLeft` `slideInRight` |
| Zoom | `zoomIn` `zoomInUp` `zoomInDown` `zoomInLeft` `zoomInRight` |
| Bounce | `bounceIn` `bounceInUp` `bounceInDown` `bounceInLeft` `bounceInRight` |
| Turn | `flipInX` `flipInY` `rotateIn` `rollIn` `lightSpeedIn` `jackInTheBox` |
| Attention | `bounce` `flash` `pulse` `rubberBand` `shake` `swing` `tada` `wobble` `jello` `heartBeat` |

An element with only the `wow` class uses `fadeIn` (version 2.5 and later). Choose another
one for the whole page with the [option for it](#options), or `''` to show these elements without
an animation:

```javascript
new WOW({ animation: 'fadeInUp' }).init();
```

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

Any other CSS animation works too, with `base.css`. For [animate.css](https://animate.style/) 4:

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
| `data-wow-offset` | Distance from the bottom of the window before it starts, in pixels or percent | `100` or `20%` |
| `data-wow-iteration` | How often it plays. Endless animations pause while they are off screen | `3` or `infinite` |

```html
<section class="wow slideInLeft" data-wow-duration="2s" data-wow-delay="0.5s"></section>
```

### One by one

Add `data-wow-stagger` to a parent, with the time between two elements:

```html
<ul data-wow-stagger="0.1s">
  <li class="wow fadeInUp">First</li>
  <li class="wow fadeInUp">Second</li>
  <li class="wow fadeInUp">Third</li>
</ul>
```

Only elements that come into view together wait for each other, so this works for long
lists and grids too. It adds 0.5 seconds at most. Change that with the
`--wow-stagger-max` property. A `data-wow-delay` is added to it.

This also works in a menu or dialog that is closed with `visibility: hidden`,
`opacity: 0` or `display: none`. The elements wait until it opens.

### One after the other

Play more animations on the same element with `data-wow-then` (version 2.5.1 and later).
This fades in, does a tada, waits 5 seconds, and then pulses twice:

```html
<h2 class="wow fadeInUp" data-wow-then="tada 5s pulse 2">Hello</h2>
```

Write a time before an animation to wait first, and a number after it to play it more
than once. The last one can be `infinite`. All of them take the `data-wow-duration`. The
other attributes are for the first animation, and nothing follows when that one is endless.

Your own animations work too, as a class that sets the `animation-name` by itself. People
who prefer reduced motion do not see the ones that follow. The `callback` and the `wow`
event run once, at the start.

### Every time

Elements animate once. Add `data-wow-repeat` to play the animation again each time the
element comes back into view, from below or from above (version 2.5 and later):

```html
<section class="wow fadeInUp" data-wow-repeat>Hello</section>
```

Or do it for the whole page with `new WOW({ repeat: true }).init()`, and leave an element
out with `data-wow-repeat="false"`.

An element hides again once it is entirely off screen and its animation is over. It stays
as it is while it has the focus, and for people who prefer reduced motion. The `callback`
and the `wow` event run every time.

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

## React, Vue, Svelte and others

### React

Call `useWow()` once, in your root component. It finds the elements your other
components add later:

```jsx
import { useWow } from 'wowjs/react';
import 'wowjs/wow.css';

function App() {
  useWow({ offset: 100 }); // the options are optional
  return <Card title="Hello" />;
}

const Card = ({ title }) => <article className="wow fadeInUp">{title}</article>;
```

### Vue

The plugin starts WOW.js with your app, and adds the `v-wow` directive:

```javascript
import { WowPlugin } from 'wowjs/vue';
import 'wowjs/wow.css';

createApp(App).use(WowPlugin, { offset: 100 }).mount('#app');
```

```html
<article v-wow="'fadeInUp'">Hello</article>
<article v-wow="{ animation: 'zoomIn', delay: '0.5s' }">World</article>
```

The object takes `animation`, `duration`, `delay`, `offset`, `iteration`, `then`,
`repeat` and `scrub`.

Your editor suggests the names of the animations.

React and Vue also work with server-side rendering. See them live in
[React](https://dellacmatt.github.io/WOW/examples/react.html) and
[Vue](https://dellacmatt.github.io/WOW/examples/vue.html), with the source in
[`examples/`](examples).

### Svelte

Call `useWow()` once, in your root layout or component (version 2.4 and later):

```svelte
<script>
  import { useWow } from 'wowjs/svelte';
  import 'wowjs/wow.css';

  useWow({ offset: 100 }); // the options are optional
</script>

<article class="wow fadeInUp">Hello</article>
```

In SvelteKit, that is `src/routes/+layout.svelte`. It works with server-side rendering.

### Anything else

Start WOW.js once, in code that runs in the browser, and clean up with `destroy()`:

```javascript
const wow = new WOW().init();
// when your app goes away:
wow.destroy();
```

## Accessibility

- Elements that are not revealed yet can still be reached with a keyboard or a
  screen reader. They are revealed when something inside of them gets the focus.
- Animations are skipped for people who prefer reduced motion.
- Everything is visible without JavaScript, and in print.
- If the script does not load, the stylesheet shows everything after 4 seconds.
  Change that with the `--wow-failsafe` property.

## TypeScript

The types are included, also for the event that is dispatched on each element:

```typescript
element.addEventListener('wow', (event) => console.log(event.target));
```

## Options

```javascript
new WOW({ offset: 100, mobile: false }).init();
```

| Option | Default | What it does |
| --- | --- | --- |
| `boxClass` | `'wow'` | Class of the elements to reveal. `wow.css` only hides `.wow`, so [hide your own class](MIGRATING.md#remove-your-own-visibility-hidden) yourself |
| `animateClass` | `'animated'` | Class that starts the animation |
| `animation` | `'fadeIn'` | Animation of elements that do not name one. `''` shows them without an animation |
| `offset` | `0` | Default distance from the bottom of the window, in pixels or such as `'20%'` |
| `mobile` | `true` | Animate on mobile devices. When `false`, elements are shown right away |
| `live` | `true` | Watch for elements added to the page later |
| `repeat` | `false` | Animate every time an element comes into view, instead of once |
| `callback` | `null` | Function called with each element when it is revealed, every time with `repeat` |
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

See [how to contribute](CONTRIBUTING.md), what is in the [changelog](CHANGELOG.md),
and how to [report a security problem](SECURITY.md).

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

The demo uses the [Comic Neue](https://github.com/crozynski/comicneue) font, under the
[SIL Open Font License](assets/fonts/LICENSE.txt). The doge and cat pictures in `assets/doge/` are memes that belong to
their owners. They are not covered by the MIT license, and are not in the npm package.
