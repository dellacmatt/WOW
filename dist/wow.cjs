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
var inlineNames = /* @__PURE__ */ new WeakMap();
function holdAnimation(box) {
  if (!inlineNames.has(box) || box.style.animationName !== "none") {
    inlineNames.set(box, box.style.animationName);
  }
  box.style.animationName = "none";
}
function releaseAnimation(box) {
  if (inlineNames.has(box)) {
    box.style.animationName = inlineNames.get(box);
  }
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
  // the endless boxes of each parent
  #tracked = /* @__PURE__ */ new WeakSet();
  #shown = /* @__PURE__ */ new WeakSet();
  #running = false;
  #containerSeen = false;
  #onReady = () => this.start();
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
    this.#mutationObserver?.disconnect();
    this.#mutationObserver = null;
    this.#pauseObserver?.disconnect();
    this.#pauseObserver = null;
    for (const box of this.#find(document)) {
      box.style.animationPlayState = "";
      if (this.#tracked.has(box) && !this.#shown.has(box)) {
        this.#shown.add(box);
        box.style.visibility = "visible";
        releaseAnimation(box);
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
    for (const box of this.#find(parent)) {
      if (this.#shown.has(box)) {
        continue;
      }
      if (isScrubbed(box)) {
        this.#shown.add(box);
        box.style.visibility = "visible";
        continue;
      }
      if (!this.#running || this.#disabled()) {
        if (!this.#tracked.has(box)) {
          this.#shown.add(box);
          box.style.visibility = "visible";
        }
        continue;
      }
      if (!this.#tracked.has(box)) {
        this.#tracked.add(box);
        box.style.visibility = "hidden";
        holdAnimation(box);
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
    const offset = parseFloat(box.getAttribute("data-wow-offset") ?? this.config.offset) || 0;
    const container = this.#container();
    const root = container?.contains(box) ? container : null;
    const key = `${offset} ${root ? "container" : "window"}`;
    let observer = this.#boxObservers.get(key);
    if (!observer) {
      observer = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) {
            observer.unobserve(target);
            this.show(target);
          }
        }
      }, {
        root,
        rootMargin: `0px 0px ${-offset}px 0px`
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
    if (!parent) {
      return;
    }
    this.#pauseObserver ??= new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        for (const endless of this.#endless.get(target)) {
          endless.style.animationPlayState = isIntersecting ? "" : "paused";
        }
      }
    });
    if (!this.#endless.has(parent)) {
      this.#endless.set(parent, /* @__PURE__ */ new Set());
    }
    this.#endless.get(parent).add(box);
    this.#pauseObserver.observe(parent);
  }
  /** Show an element and play its animation, again if it was shown before. */
  show(box) {
    const classes = this.config.animateClass.split(/\s+/).filter(Boolean);
    if (this.#shown.has(box)) {
      holdAnimation(box);
      box.getBoundingClientRect();
    }
    this.#shown.add(box);
    box.style.visibility = "visible";
    releaseAnimation(box);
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
