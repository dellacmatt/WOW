# Recipes

Complete examples to copy. They need `wow.css` and one `new WOW().init()` on the page,
as described in the [README](README.md#install).

## A grid of cards, one by one

Cards that come into view together appear one by one, however many fit in a row.

```html
<style>
  .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
</style>
<div class="cards" data-wow-stagger="0.1s">
  <article class="wow fadeInUp">One</article>
  <article class="wow fadeInUp">Two</article>
  <article class="wow fadeInUp">Three</article>
  <article class="wow fadeInUp">Four</article>
  <article class="wow fadeInUp">Five</article>
  <article class="wow fadeInUp">Six</article>
</div>
```

In React:

```jsx
<div className="cards" data-wow-stagger="0.1s">
  {cards.map((card) => <article key={card.id} className="wow fadeInUp">{card.title}</article>)}
</div>
```

In Vue:

```html
<div class="cards" data-wow-stagger="0.1s">
  <article v-for="card in cards" :key="card.id" v-wow="'fadeInUp'">{{ card.title }}</article>
</div>
```

## Text and image from both sides

`overflow: clip` prevents a horizontal scrollbar while they slide in.

```html
<section style="display: flex; gap: 48px; overflow: clip">
  <div class="wow slideInLeft">
    <h2>Made by hand</h2>
    <p>One wheel, and a leaky shed.</p>
  </div>
  <div class="wow slideInRight" style="width: 300px; height: 200px; background: teal"></div>
</section>
```

## A bar that fills as you scroll

```html
<style>
  .fill { animation-name: fill; animation-timing-function: linear; transform-origin: left; }
  @keyframes fill { from { transform: scaleX(0); } }
</style>
<div class="wow fill" data-wow-scrub style="--wow-range: entry 0% cover 60%; height: 12px; background: teal"></div>
```

Is it near the end of the page? Then end it sooner, for example with `cover 20%`, because
there is not enough left to scroll.

## Count up when a number appears

```html
<p><strong id="count" class="wow fadeIn">1200</strong> pots sold</p>
<script>
  const number = document.querySelector('#count');
  number.addEventListener('wow', () => {
    const total = Number(number.textContent);
    const start = performance.now();
    requestAnimationFrame(function step(now) {
      const progress = Math.min(1, Math.max(0, (now - start) / 1000));
      number.textContent = Math.round(total * progress);
      if (progress < 1) requestAnimationFrame(step);
    });
  });
</script>
```

Screen readers could read a number halfway. Give it an `aria-label` with the total when
it matters.

## Run code when an animation ends

The browser has an event for this. Animations inside of the element report theirs too, so
check where it comes from.

```html
<section id="offer" class="wow fadeInUp">
  <h2>Spring sale</h2>
  <p id="status">Wait for it</p>
</section>
<script>
  const offer = document.querySelector('#offer');
  offer.addEventListener('animationend', (event) => {
    if (event.target !== offer || event.pseudoElement) return;
    document.querySelector('#status').textContent = 'Everything is 20% off';
  });
</script>
```

With `data-wow-then` it runs after each animation. It also runs with reduced motion, right away. With `data-wow-repeat` it runs every time. It
never does for an animation that is endless. To run code when the animation starts, listen
to the `wow` event instead.

## Animate every time

```html
<section class="wow zoomIn" data-wow-repeat>Scroll away, and come back</section>
```

## Several animations on one element

This one comes in, waits 2 seconds, and then keeps asking for attention:

```html
<a href="#sale" class="wow bounceIn" data-wow-then="2s pulse infinite" style="display: inline-block">Sale</a>
```

To play an animation several times with a pause in between, name it again:

```html
<h2 class="wow rubberBand" data-wow-then="3s rubberBand 3s rubberBand">Hello</h2>
```

## Shorter delays on phones

The attributes for the time take a custom property, which can depend on the screen:

```html
<style>
  :root { --later: 0.6s; }
  @media (width < 600px) { :root { --later: 0.1s; } }
</style>
<p class="wow fadeInUp">First</p>
<p class="wow fadeInUp" data-wow-delay="var(--later)">Second</p>
```

In the same place, `--wow-duration` changes how long all animations take, and
`--wow-stagger-max` the longest wait of `data-wow-stagger`.

## A button that asks for attention

```html
<a href="#buy" class="wow pulse" data-wow-iteration="infinite" data-wow-duration="2s" style="display: inline-block">Buy now</a>
```

It pauses while it is off screen. Use it for one element at most.

## Elements that scroll in their own box

```html
<div id="list" style="height: 200px; overflow: auto">
  <p class="item fadeInLeft" style="height: 120px">One</p>
  <p class="item fadeInLeft" style="height: 120px">Two</p>
  <p class="item fadeInLeft" style="height: 120px">Three</p>
</div>
<style>.item:not([data-wow-state]) { opacity: 0; }</style>
<script>
  addEventListener('load', () => new WOW({ boxClass: 'item', scrollContainer: '#list' }).init());
</script>
```

With its own `boxClass`, it works next to the instance for the rest of the page.

## Content that is loaded later

There is nothing to do. Add it to the page with the same classes:

```html
<div id="results"></div>
<script>
  setTimeout(() => {
    document.querySelector('#results').innerHTML = '<p class="wow fadeInUp">Loaded later</p>';
  }, 100);
</script>
```

## Next.js

With the App Router, start WOW.js from a client component in the root layout. Your pages
can stay server components.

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

```jsx
// app/page.jsx
export default function Page() {
  return <h2 className="wow fadeInUp">Hello</h2>;
}
```
