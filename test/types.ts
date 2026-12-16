// Checked by the TypeScript compiler, never run.
import { createApp } from 'vue';
import WOW, { type WOWOptions } from 'wowjs';
import { useWow } from 'wowjs/react';
import { WowPlugin } from 'wowjs/vue';

const options: WOWOptions = { offset: '20%', callback: (box) => box.classList.add('seen') };
const wow: WOW = new WOW(options).init();
wow.show(document.body).click();

document.body.addEventListener('wow', (event) => event.detail satisfies null);
document.querySelector('svg')!.addEventListener('wow', (event) => event satisfies CustomEvent<null>);

useWow();
useWow({ offset: 100 });
createApp({}).use(WowPlugin);
createApp({}).use(WowPlugin, { offset: 100 });

// @ts-expect-error unknown options are refused
new WOW({ ofset: 100 });
