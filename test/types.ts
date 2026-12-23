// Checked by the TypeScript compiler, never run.
import { createApp } from 'vue';
import WOW, { type WowAnimation, type WOWOptions } from 'wowjs';
import { useWow } from 'wowjs/react';
import { useWow as useWowInSvelte } from 'wowjs/svelte';
import { WowPlugin, type WowSettings } from 'wowjs/vue';

const options: WOWOptions = { offset: '20%', callback: (box) => box.classList.add('seen') };
const wow: WOW = new WOW(options).init();
wow.show(document.body).click();

document.body.addEventListener('wow', (event) => event.detail satisfies null);
document.querySelector('svg')!.addEventListener('wow', (event) => event satisfies CustomEvent<null>);

useWow();
useWow({ offset: 100 });
useWowInSvelte({ offset: 100 });
useWow({ repeat: true, animation: 'zoomIn' });
useWow({ animation: 'my-own' });
createApp({}).use(WowPlugin);
createApp({}).use(WowPlugin, { offset: 100 });

const settings: WowSettings[] = [{ animation: 'fadeInUp' }, { animation: 'my-own', repeat: true, then: 'tada 5s pulse 2' }];
const animation: WowAnimation = 'heartBeat';
// @ts-expect-error only the ones of wow.css
const other: WowAnimation = 'fadeOut';

// @ts-expect-error unknown options are refused
new WOW({ ofset: 100 });
