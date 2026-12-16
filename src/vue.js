import { WOW } from 'wowjs';

const SETTINGS = ['duration', 'delay', 'offset', 'iteration'];

/** The class and attributes for a `v-wow` value: the name of an animation, or an object. */
function toProps(value, boxClass = 'wow') {
  const settings = typeof value === 'object' ? { ...value } : { animation: value };
  const props = { class: `${boxClass} ${settings.animation ?? 'fadeIn'}` };
  for (const name of SETTINGS) {
    if (settings[name] != null) {
      props[`data-wow-${name}`] = String(settings[name]);
    }
  }
  if (settings.scrub) {
    props['data-wow-scrub'] = '';
  }
  return props;
}

/** Starts WOW.js with the app, and adds the `v-wow` directive. */
export const WowPlugin = {
  install(app, options = {}) {
    const boxClass = options.boxClass ?? undefined;
    const apply = (element, { value, oldValue }) => {
      const { class: names, ...attributes } = toProps(value, boxClass);
      const old = toProps(oldValue, boxClass);
      element.classList.remove(...old.class.split(' ').filter((name) => !names.split(' ').includes(name)));
      element.classList.add(...names.split(' '));
      for (const name of Object.keys(old)) {
        if (name !== 'class' && !(name in attributes)) {
          element.removeAttribute(name);
        }
      }
      for (const [name, attribute] of Object.entries(attributes)) {
        element.setAttribute(name, attribute);
      }
    };
    app.directive('wow', {
      beforeMount: apply, // after Vue has set the classes of the element
      updated: apply, // Vue replaces all classes when a bound class changes
      getSSRProps: ({ value }) => toProps(value, boxClass),
    });

    if (typeof document !== 'undefined') {
      const wow = new WOW(options).init();
      app.onUnmount?.(() => wow.destroy()); // Vue 3.5 and later
    }
  },
};

export default WowPlugin;
