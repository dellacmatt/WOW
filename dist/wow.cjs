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

// src/wow.js
var wow_exports = {};
__export(wow_exports, {
  WOW: () => WOW,
  default: () => wow_default
});
module.exports = __toCommonJS(wow_exports);
var DEFAULTS = {
  boxClass: "wow",
  animateClass: "animated",
  offset: 0,
  mobile: true,
  live: true,
  callback: null,
  scrollContainer: null
};
var TIMING_ATTRIBUTES = {
  "data-wow-duration": "animationDuration",
  "data-wow-delay": "animationDelay",
  "data-wow-iteration": "animationIterationCount"
};
var STATE = "data-wow-state";
var originalStyles = /* @__PURE__ */ new WeakMap();
function holdAnimation(box) {
  const { animationName, opacity } = box.style;
  if (!originalStyles.has(box) || animationName !== "none") {
    originalStyles.set(box, { animationName, opacity });
  }
  box.style.animationName = "none";
}
function hide(box) {
  holdAnimation(box);
  box.style.opacity = 0;
  box.setAttribute(STATE, "waiting");
}
function unhide(box) {
  Object.assign(box.style, originalStyles.get(box), { visibility: "visible" });
  originalStyles.delete(box);
  box.setAttribute(STATE, "shown");
}
function isTooLate(box) {
  return box.getAnimations().some(({ animationName, playState }) => animationName === "wow-failsafe" && playState === "finished");
}
function isMobile() {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
}
function isScrubbed(box) {
  return box.hasAttribute("data-wow-scrub") && CSS.supports("animation-timeline: view()");
}
var WOW = class {
  #boxObservers = /* @__PURE__ */ new Map();
  // one IntersectionObserver per offset and root
  #watchedContainer = null;
  #containerObserver = null;
  #mutationObserver = null;
  #pauseObserver = null;
  #endless = /* @__PURE__ */ new WeakMap();
  // the endless boxes to update for each watched element
  #onScreen = /* @__PURE__ */ new WeakSet();
  #tracked = /* @__PURE__ */ new WeakSet();
  #shown = /* @__PURE__ */ new WeakSet();
  #running = false;
  #containerSeen = false;
  #onReady = () => this.start();
  #onFocus = ({ target }) => {
    for (let box = target; box; box = box.parentElement) {
      if (this.#tracked.has(box) && !this.#shown.has(box)) {
        this.show(box);
      }
    }
  };
  constructor(options = {}) {
    this.config = { ...DEFAULTS };
    for (const [name, value] of Object.entries(options)) {
      if (value != null) {
        this.config[name] = value;
      }
    }
  }
  /** Start once the page is ready. */
  init() {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", this.#onReady, { once: true });
    } else {
      this.start();
    }
    return this;
  }
  /** Start right away. Also resumes after stop(). */
  start() {
    if (this.#running) {
      return;
    }
    this.#running = true;
    document.addEventListener("focusin", this.#onFocus);
    if (this.config.live && !this.#mutationObserver) {
      this.#mutationObserver = new MutationObserver((records) => this.#onMutation(records));
      this.#mutationObserver.observe(document.body, { childList: true, subtree: true });
    }
    this.sync();
  }
  /**
   * Stop animating. Elements added to the page later are shown without an
   * animation, instead of staying hidden by the stylesheet.
   */
  stop() {
    document.removeEventListener("DOMContentLoaded", this.#onReady);
    this.#running = false;
    this.#containerObserver?.disconnect();
    this.#watchedContainer = null;
    this.#boxObservers.forEach((observer) => observer.disconnect());
    this.#boxObservers.clear();
  }
  /**
   * Stop for good and let go of the page. Elements still waiting to be revealed
   * are shown without an animation.
   */
  destroy() {
    this.stop();
    document.removeEventListener("focusin", this.#onFocus);
    this.#mutationObserver?.disconnect();
    this.#mutationObserver = null;
    this.#pauseObserver?.disconnect();
    this.#pauseObserver = null;
    for (const box of this.#find(document)) {
      box.style.animationPlayState = "";
      if (this.#tracked.has(box) && !this.#shown.has(box)) {
        this.#shown.add(box);
        unhide(box);
      }
    }
  }
  /** Look for new elements. Only needed when the `live` option is off. */
  sync() {
    this.#track(document);
  }
  #container() {
    const { scrollContainer } = this.config;
    return typeof scrollContainer === "string" ? document.querySelector(scrollContainer) : scrollContainer;
  }
  /** Wait for the container itself to be on screen. It may be added, or replaced, later. */
  #watchContainer() {
    const container = this.#container();
    if (!container || container === this.#watchedContainer) {
      return;
    }
    this.#containerObserver?.disconnect();
    for (const [key, observer2] of this.#boxObservers) {
      if (key.endsWith("container")) {
        observer2.disconnect();
        this.#boxObservers.delete(key);
      }
    }
    this.#watchedContainer = container;
    this.#containerSeen = false;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        this.#containerSeen = true;
        this.sync();
      }
    });
    observer.observe(container);
    this.#containerObserver = observer;
  }
  #disabled() {
    return !this.config.mobile && isMobile();
  }
  #find(parent) {
    return parent.querySelectorAll(`.${this.config.boxClass}`);
  }
  #onMutation(records) {
    const parents = /* @__PURE__ */ new Set();
    for (const { target, addedNodes } of records) {
      if ([...addedNodes].some((node) => node.nodeType === Node.ELEMENT_NODE)) {
        parents.add(target);
      }
    }
    parents.forEach((parent) => this.#track(parent));
  }
  /** Hide the new boxes inside of `parent`, and wait for them to be on screen. */
  #track(parent) {
    if (this.#running && !this.#disabled()) {
      this.#watchContainer();
    }
    const boxes = [...this.#find(parent)].filter((box) => !this.#shown.has(box));
    const tooLate = new Set(boxes.filter(isTooLate));
    for (const box of boxes) {
      if (isScrubbed(box) || tooLate.has(box)) {
        this.#shown.add(box);
        unhide(box);
        continue;
      }
      if (!this.#running || this.#disabled()) {
        if (!this.#tracked.has(box)) {
          this.#shown.add(box);
          unhide(box);
        }
        continue;
      }
      if (!this.#tracked.has(box)) {
        this.#tracked.add(box);
        hide(box);
        for (const [attribute, property] of Object.entries(TIMING_ATTRIBUTES)) {
          const value = box.getAttribute(attribute);
          if (value) {
            box.style[property] = value;
          }
        }
      }
      if (this.#containerSeen || !this.#container()?.contains(box)) {
        this.#watch(box);
      }
    }
  }
  #watch(box) {
    const offset = box.getAttribute("data-wow-offset") ?? this.config.offset;
    const margin = -(parseFloat(offset) || 0) + (/%\s*$/.test(offset) ? "%" : "px");
    const container = this.#container();
    const root = container?.contains(box) ? container : null;
    const key = `${margin} ${root ? "container" : "window"}`;
    let observer = this.#boxObservers.get(key);
    if (!observer) {
      observer = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) {
            observer.unobserve(target);
            if (!this.#shown.has(target)) {
              this.show(target);
            }
          }
        }
      }, {
        root,
        rootMargin: `0px 0px ${margin} 0px`
      });
      this.#boxObservers.set(key, observer);
    }
    observer.observe(box);
  }
  /** Pause an endless animation while it is off screen. */
  #pauseOffScreen(box) {
    let parent = box.parentElement;
    while (parent && !parent.getClientRects().length) {
      parent = parent.parentElement;
    }
    this.#pauseObserver ??= new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        this.#onScreen[isIntersecting ? "add" : "delete"](target);
      }
      for (const { target } of entries) {
        this.#endless.get(target).forEach((update2) => update2());
      }
    });
    const watched = parent ? [box, parent] : [box];
    const update = () => {
      box.style.animationPlayState = watched.some((element) => this.#onScreen.has(element)) ? "" : "paused";
    };
    for (const element of watched) {
      if (!this.#endless.has(element)) {
        this.#endless.set(element, /* @__PURE__ */ new Map());
      }
      this.#endless.get(element).set(box, update);
      this.#pauseObserver.observe(element);
    }
  }
  /** Show an element and play its animation, again if it was shown before. */
  show(box) {
    const classes = this.config.animateClass.split(/\s+/).filter(Boolean);
    if (this.#shown.has(box)) {
      holdAnimation(box);
      box.getBoundingClientRect();
    }
    this.#shown.add(box);
    unhide(box);
    box.classList.add(...classes);
    const onEnd = (event) => {
      if (event.target === box) {
        box.classList.remove(...classes);
        box.removeEventListener("animationend", onEnd);
      }
    };
    box.addEventListener("animationend", onEnd);
    if (getComputedStyle(box).animationIterationCount.includes("infinite")) {
      this.#pauseOffScreen(box);
    }
    this.config.callback?.(box);
    box.dispatchEvent(new CustomEvent(this.config.boxClass));
    return box;
  }
};
var wow_default = WOW;
