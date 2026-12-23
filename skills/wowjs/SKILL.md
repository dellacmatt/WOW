---
name: wowjs
description: Add scroll animations to a web page with WOW.js 2 (npm package wowjs). Use when the user wants elements to fade, slide, zoom or otherwise animate into view on scroll, follow the scroll position, or when a project already uses WOW.js or wowjs.
license: MIT
---

# WOW.js

> Reveals elements with CSS animations as you scroll. Add two classes to an element, and it animates when it comes into view. About 3.4 KB, no dependencies, with helpers for React, Vue and Svelte. MIT license.

This guide is for version 2. Most examples on the web, and most of what AI models remember, are for version 1. Where they disagree, follow this page.

- The npm package is `wowjs`, with `"wowjs": "^2.2.0"` in `package.json`. The package `wow.js` is not this project.
- Do not add animate.css. The animations are included in `wow.css`.
- Do not write `.wow { visibility: hidden; }`. The stylesheet hides elements in a way that keyboards and screen readers can handle.
- Do not add jQuery, scroll listeners or your own IntersectionObserver.

## Set up with npm

```bash
npm install wowjs
```

```javascript
import WOW from 'wowjs';
import 'wowjs/wow.css';

new WOW().init();
```

Call this once for the whole page. Elements added later are found automatically.

## Set up without a build step

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/wowjs@2/dist/wow.min.css">
<script src="https://cdn.jsdelivr.net/npm/wowjs@2/dist/wow.min.js"></script>
<script>new WOW().init();</script>
```

## Set up in React

Call `useWow()` once, in the root component. Do not call it in every component. It cleans up after itself, also in Strict Mode.

```jsx
import { useWow } from 'wowjs/react';
import 'wowjs/wow.css';

export default function App() {
  useWow();
  return <h1 className="wow fadeInUp">Hello</h1>;
}
```

In Next.js with the App Router, put the hook in a client component and render it in the root layout:

```jsx
// app/wow.jsx
'use client';
import { useWow } from 'wowjs/react';

export default function Wow() {
  useWow();
  return null;
}
```

```jsx
// app/layout.jsx
import 'wowjs/wow.css';
import Wow from './wow';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}<Wow /></body>
    </html>
  );
}
```

## Set up in Vue

```javascript
import { createApp } from 'vue';
import { WowPlugin } from 'wowjs/vue';
import 'wowjs/wow.css';
import App from './App.vue';

createApp(App).use(WowPlugin).mount('#app');
```

```html
<article v-wow="'fadeInUp'">Hello</article>
<article v-wow="{ animation: 'zoomIn', delay: '0.2s' }">World</article>
```

## Set up in Svelte

Version 2.4 and later. Call `useWow()` once, in the root component, or in `src/routes/+layout.svelte` with SvelteKit:

```svelte
<script>
  import { useWow } from 'wowjs/svelte';
  import 'wowjs/wow.css';
  let { children } = $props();

  useWow();
</script>

{@render children()}
```

Every component can then use the classes: `<article class="wow fadeInUp">`.

## Animate an element

Add `wow` and exactly one animation. For more, see `data-wow-then` below:

```html
<section class="wow fadeInUp">Hello</section>
```

| Group | Names |
| --- | --- |
| Fade | `fadeIn` `fadeInUp` `fadeInDown` `fadeInLeft` `fadeInRight` `blurIn` |
| Slide | `slideInUp` `slideInDown` `slideInLeft` `slideInRight` |
| Zoom | `zoomIn` `zoomInUp` `zoomInDown` `zoomInLeft` `zoomInRight` |
| Bounce | `bounceIn` `bounceInUp` `bounceInDown` `bounceInLeft` `bounceInRight` |
| Turn | `flipInX` `flipInY` `rotateIn` `rollIn` `lightSpeedIn` `jackInTheBox` |
| Attention | `bounce` `flash` `pulse` `rubberBand` `shake` `swing` `tada` `wobble` `jello` `heartBeat` |

There are no others, and none that make an element leave. A class with your own animation, as described below, takes the place of one of these.

| Attribute | What it does | Example |
| --- | --- | --- |
| `data-wow-duration` | How long it takes, with a unit | `0.6s` |
| `data-wow-delay` | Time to wait first, with a unit | `0.2s` |
| `data-wow-offset` | Distance from the bottom of the window before it starts | `100` or `20%` |
| `data-wow-iteration` | How often it plays | `2` or `infinite` |
| `data-wow-then` | Animations that follow on the same element. A time before a name waits first, a number or `infinite` after it is how often it plays. Version 2.5.1 and later | `tada 5s pulse 2` |
| `data-wow-repeat` | Plays again every time the element comes back into view. No value. Version 2.5 and later | |
| `data-wow-scrub` | Follows the scroll position, forwards and backwards. No value. The other attributes do not apply | |

Show items one after the other with `data-wow-stagger` on their parent, the time between two items with a unit (version 2.2 and later):

```html
<ul data-wow-stagger="0.1s">
  <li class="wow fadeInUp">First</li>
  <li class="wow fadeInUp">Second</li>
  <li class="wow fadeInUp">Third</li>
</ul>
```

This works for grids and long lists too: only items that come into view together wait for each other, for 0.5 seconds at most. Do not calculate a `data-wow-delay` for each item.

Change every animation at once with CSS:

```css
:root {
  --wow-duration: 0.6s;
  --wow-distance: 24px; /* how far the fadeIn animations move */
}
```

An element with only the `wow` class uses `fadeIn` (version 2.5 and later).

## Use your own animation

Write the keyframes, and a class that only sets `animation-name`. Leave out the end state, so that the element ends where your CSS puts it:

```html
<style>
  .grow { animation-name: grow; transform-origin: left; }
  @keyframes grow { from { transform: scaleX(0); } }
</style>
<div class="wow grow" style="height: 12px; background: teal"></div>
```

## Follow the scroll position

```html
<style>
  .fill { animation-name: fill; animation-timing-function: linear; transform-origin: left; }
  @keyframes fill { from { transform: scaleX(0); } }
</style>
<div class="wow fill" data-wow-scrub style="height: 12px; background: teal"></div>
```

Set when it starts and ends with the CSS property `--wow-range`, which is an `animation-range`. The default is `entry 0% cover 40%`. Near the end of the page there is not enough left to scroll, and the animation would stop halfway. End it sooner there: `style="--wow-range: entry 0% cover 20%"`. Browsers without scroll-driven animations play it once. Use `overflow: clip` instead of `overflow: hidden` on the parents.

## Options and methods

```javascript
const wow = new WOW({
  animation: 'fadeInUp',  // for elements that do not name one, default 'fadeIn' (2.5 and later)
  offset: 100,            // or '20%'
  mobile: true,           // false shows everything right away on mobile devices
  live: true,             // watch for elements added later
  repeat: false,          // true animates every time an element comes into view (2.5 and later)
  scrollContainer: null,  // scrolling element, or its selector, instead of the window
  callback: (element) => {}, // when an element is revealed
}).init();

wow.show(element); // play it, again if it was shown before
wow.destroy();     // clean up
```

Each element also gets a `wow` event when it is revealed. To run code when the animation ends, listen to `animationend` and check that `event.target` is the element. `element.dataset.wowState` is `waiting` or `shown`.

## Good taste

- Animate headings, cards and images. Leave long texts, navigation and forms alone.
- Pick one or two animations for the whole page. `fadeInUp` suits most of them.
- Let elements animate once. Use `data-wow-repeat` only when somebody asks for it.
- Keep the duration under 1 second, and the longest delay under about 0.5 seconds.
- Do not animate the main heading or image at the top of the page when loading speed matters, because they are shown a little later.
- Put an element with its own `transform` inside of the animated one.
- Reduced motion, printing and a script that does not load are taken care of. Do not add code for them.

## More

- [Recipes](https://github.com/dellacmatt/WOW/blob/main/RECIPES.md): complete examples to copy
- [Documentation](https://github.com/dellacmatt/WOW#readme)
- [Upgrade from version 1](https://github.com/dellacmatt/WOW/blob/main/MIGRATING.md)
- [Demo](https://dellacmatt.github.io/WOW/)
