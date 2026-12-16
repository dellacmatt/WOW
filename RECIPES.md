# Recipes

Complete examples to copy. They need `wow.css` and one `new WOW().init()` on the page,
as described in the [README](README.md#install).

## A grid of cards, one by one

Repeat the delays for each row. Here, that is every three cards.

```html
<style>
  .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
</style>
<div class="cards">
  <article class="wow fadeInUp">One</article>
  <article class="wow fadeInUp" data-wow-delay="0.1s">Two</article>
  <article class="wow fadeInUp" data-wow-delay="0.2s">Three</article>
  <article class="wow fadeInUp">Four</article>
  <article class="wow fadeInUp" data-wow-delay="0.1s">Five</article>
  <article class="wow fadeInUp" data-wow-delay="0.2s">Six</article>
</div>
```

In React:

```jsx
{cards.map((card, index) => (
  <article key={card.id} className="wow fadeInUp" data-wow-delay={`${(index % 3) * 0.1}s`}>
    {card.title}
  </article>
))}
```

In Vue:

```html
<article v-for="(card, index) in cards" :key="card.id"
  v-wow="{ animation: 'fadeInUp', delay: `${(index % 3) * 0.1}s` }">
  {{ card.title }}
</article>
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
