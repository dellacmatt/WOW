'use client';
/*! WOW.js 2.0.0-beta.1 | MIT | https://github.com/dellacmatt/WOW */

// src/react.js
import { useEffect } from "react";
import { WOW } from "wowjs";
function useWow(options) {
  useEffect(() => {
    const wow = new WOW(options).init();
    return () => wow.destroy();
  }, []);
}
export {
  useWow
};
