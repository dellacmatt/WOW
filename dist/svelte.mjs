/*! WOW.js 2.5.1 | MIT | https://github.com/dellacmatt/WOW */

// src/svelte.js
import { onMount } from "svelte";
import { WOW } from "wowjs";
function useWow(options) {
  onMount(() => {
    const wow = new WOW(options).init();
    return () => wow.destroy();
  });
}
export {
  useWow
};
