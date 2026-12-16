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

// src/vue.js
var vue_exports = {};
__export(vue_exports, {
  WowPlugin: () => WowPlugin,
  default: () => vue_default
});
module.exports = __toCommonJS(vue_exports);
var import_wowjs = require("wowjs");
var SETTINGS = ["duration", "delay", "offset", "iteration"];
function toProps(value, boxClass = "wow") {
  const settings = typeof value === "object" ? { ...value } : { animation: value };
  const props = { class: `${boxClass} ${settings.animation ?? "fadeIn"}` };
  for (const name of SETTINGS) {
    if (settings[name] != null) {
      props[`data-wow-${name}`] = String(settings[name]);
    }
  }
  if (settings.scrub) {
    props["data-wow-scrub"] = "";
  }
  return props;
}
var WowPlugin = {
  install(app, options = {}) {
    const boxClass = options.boxClass ?? void 0;
    const apply = (element, { value, oldValue }) => {
      const { class: names, ...attributes } = toProps(value, boxClass);
      const old = toProps(oldValue, boxClass);
      element.classList.remove(...old.class.split(" ").filter((name) => !names.split(" ").includes(name)));
      element.classList.add(...names.split(" "));
      for (const name of Object.keys(old)) {
        if (name !== "class" && !(name in attributes)) {
          element.removeAttribute(name);
        }
      }
      for (const [name, attribute] of Object.entries(attributes)) {
        element.setAttribute(name, attribute);
      }
    };
    app.directive("wow", {
      beforeMount: apply,
      // after Vue has set the classes of the element
      updated: apply,
      // Vue replaces all classes when a bound class changes
      getSSRProps: ({ value }) => toProps(value, boxClass)
    });
    if (typeof document !== "undefined") {
      const wow = new import_wowjs.WOW(options).init();
      app.onUnmount?.(() => wow.destroy());
    }
  }
};
var vue_default = WowPlugin;
