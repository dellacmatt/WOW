/*! WOW.js 2.5.1 | MIT | https://github.com/dellacmatt/WOW */

// src/vue.js
import { WOW } from "wowjs";
var SETTINGS = ["duration", "delay", "offset", "iteration", "then", "repeat"];
function toProps(value, { boxClass, animation }) {
  const settings = typeof value === "object" ? { ...value } : { animation: value };
  const props = { class: `${boxClass ?? "wow"} ${settings.animation ?? animation ?? "fadeIn"}`.trim() };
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
    const apply = (element, { value, oldValue }) => {
      const { class: names, ...attributes } = toProps(value, options);
      const old = toProps(oldValue, options);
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
      getSSRProps: ({ value }) => toProps(value, options)
    });
    if (typeof document !== "undefined") {
      const wow = new WOW(options).init();
      app.onUnmount?.(() => wow.destroy());
    }
  }
};
var vue_default = WowPlugin;
export {
  WowPlugin,
  vue_default as default
};
