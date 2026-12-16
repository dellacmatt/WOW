import { useEffect } from 'react';
import { WOW } from 'wowjs';

/** Start WOW.js for as long as the component is mounted. Use it once, in your root component. */
export function useWow(options) {
  useEffect(() => {
    const wow = new WOW(options).init();
    return () => wow.destroy();
  }, []); // the options are only read once
}
