# Upgrade to version 2

Most pages only need a new stylesheet. The `wow` class, the `data-wow-*` attributes
and the options still work the same.

Version 2 needs Chrome 120, Firefox 120, Safari 17 or later. Stay on
[1.1.3](https://www.npmjs.com/package/wowjs/v/1.1.3) if you support older browsers.

## With animate.css 3

The class names are the same, so replace the stylesheet.

Before:

```html
<link rel="stylesheet" href="css/animate.css">
<script src="js/wow.min.js"></script>
<script>new WOW().init();</script>

<section class="wow bounceInUp">Hello</section>
```

After:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/wowjs@2/dist/wow.min.css">
<script src="https://cdn.jsdelivr.net/npm/wowjs@2/dist/wow.min.js"></script>
<script>new WOW().init();</script>

<section class="wow bounceInUp">Hello</section>
```

These are our own versions of the animations, so they can look a little different.
Some are not included, such as `hinge` and those that make an element leave. See the
[full list](README.md#animations), or keep animate.css as described below.

## With animate.css 4

You can keep it. Load only `base.css` from WOW.js, which hides the elements until
they are revealed.

Before:

```css
.wow { visibility: hidden; }
```

```javascript
import 'animate.css';
import { WOW } from 'wowjs';

new WOW({ animateClass: 'animate__animated' }).init();
```

After:

```javascript
import 'animate.css';
import 'wowjs/css/base.css';
import WOW from 'wowjs';

new WOW({ animateClass: 'animate__animated' }).init();
```

```html
<section class="wow animate__backInUp">Hello</section>
```

To use our animations instead, replace both stylesheets with `wowjs/wow.css`, remove
the `animateClass` option, and the `animate__` in front of each name.

## Remove your own `visibility: hidden`

Many pages have this rule, to hide elements before version 1 started:

```css
.wow { visibility: hidden; }
```

It still works, but remove it: keyboards and screen readers skip these elements, and
they stay hidden when the script does not load. `wow.css` and `base.css` hide them in
a better way. For your own `boxClass`, use:

```css
.my-box:not([data-wow-state]) { opacity: 0; }
```

## Elements without an animation

Since version 2.5, an element with only the `wow` class fades in. To show it without an
animation, as before, for example because your own CSS or `callback` does the work:

```javascript
new WOW({ animation: '' }).init();
```

## In JavaScript

| Before | After |
| --- | --- |
| `const { WOW } = require('wowjs')` | The same, or `import WOW from 'wowjs'` |
| `require('wowjs/dist/wow.js')` | `require('wowjs')` |
| `new WOW.WOW()` | `new WOW()` |
| `wow.sync(element)` | `wow.sync()` |
| `wow.boxes`, `wow.all`, `wow.util()` | Gone. Use the `callback` option to follow what is revealed |
| Checking `element.style.visibility` | Checking `element.dataset.wowState`: `'waiting'` or `'shown'` |

In React and Vue, you can now use [`useWow()` and `v-wow`](README.md#react-vue-and-others).
