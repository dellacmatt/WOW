'use client';
/*! WOW.js 2.0.0-beta.1 | MIT | https://github.com/dellacmatt/WOW */
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/react.js
var react_exports = {};
__export(react_exports, {
  useWow: () => useWow
});
module.exports = __toCommonJS(react_exports);
var import_react = require("react");
var import_wowjs = require("wowjs");
function useWow(options) {
  (0, import_react.useEffect)(() => {
    const wow = new import_wowjs.WOW(options).init();
    return () => wow.destroy();
  }, []);
}
