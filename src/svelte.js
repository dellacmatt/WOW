import { onMount } from 'svelte';
import { WOW } from 'wowjs';

/** Start WOW.js for as long as the component is mounted. Use it once, in your root layout. */
export function useWow(options) {
  onMount(() => {
    const wow = new WOW(options).init();
    return () => wow.destroy();
  });
}
