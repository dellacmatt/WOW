/*! WOW.js 2.3.0 | MIT | https://github.com/dellacmatt/WOW */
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
var originalTransitions = /* @__PURE__ */ new WeakMap();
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
  Object.assign(box.style, originalStyles.get(box), { visibility: "inherit" });
  originalStyles.delete(box);
  if (originalTransitions.has(box)) {
    box.style.transition = "";
    originalTransitions.get(box).forEach((declaration) => box.style.setProperty(...declaration));
    originalTransitions.delete(box);
  }
  box.setAttribute(STATE, "shown");
}
function isParentHidden(box) {
  return box.parentElement && getComputedStyle(box.parentElement).visibility !== "visible";
}
function isTooLate(box) {
  return box.getAnimations().some(({ animationName, playState }) => animationName === "wow-failsafe" && playState === "finished");
}
function isMobile() {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
}
function isScrubbed(box) {
  return box.hasAttribute("data-wow-scrub") && CSS.supports("animation-timeline: view()");
}
var pageScroller = () => document.scrollingElement ?? document.documentElement;
function hasMore(element) {
  const height = Math.max(element.clientHeight, element === pageScroller() ? innerHeight : 0);
  return element.scrollHeight - element.scrollTop - height > 2;
}
function isAtEnd(box, root) {
  for (let parent = box.parentElement; parent; parent = parent === root ? null : parent.parentElement) {
    const scrolls = parent === pageScroller() || /auto|scroll/.test(getComputedStyle(parent).overflowY) && // The window takes over the overflow of the body, unless the root element has its own.
    (parent !== document.body || getComputedStyle(document.documentElement).overflowY !== "visible");
    if (scrolls && hasMore(parent)) {
      return false;
    }
  }
  return true;
}
var WOW = class {
  #boxObservers = /* @__PURE__ */ new Map();
  // one IntersectionObserver per offset and root
  #watchedContainer = null;
  #containerObserver = null;
  #mutationObserver = null;
  #pauseObserver = null;
  #endObserver = null;
  #endless = /* @__PURE__ */ new Set();
  // weak references to the endless boxes, so that removed ones are freed
  #watched = /* @__PURE__ */ new WeakMap();
  // the elements that keep each endless box going
  #onScreen = /* @__PURE__ */ new WeakSet();
  #tracked = /* @__PURE__ */ new WeakSet();
  #shown = /* @__PURE__ */ new WeakSet();
  #inHidden = /* @__PURE__ */ new WeakSet();
  // on screen, but inside of a hidden parent
  #running = false;
  #containerSeen = false;
  #onReady = () => this.start();
  #onScroll = ({ type, target }) => {
    if (type === "resize" || !hasMore(target === document ? pageScroller() : target)) {
      this.#revealAtEnd();
    }
  };
  #onVisible = ({ target }) => {
    if (this.#inHidden.has(target)) {
      this.#watch(target);
    }
  };
  #onFocus = ({ target }) => {
    for (let box = target; box; box = box.parentElement) {
      if (this.#isWaiting(box)) {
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
    addEventListener("scroll", this.#onScroll, true);
    addEventListener("transitionrun", this.#onVisible);
    addEventListener("resize", this.#onScroll);
    if (this.config.live && !this.#mutationObserver) {
      this.#mutationObserver = new MutationObserver((records) => this.#onMutation(records));
      this.#mutationObserver.observe(document.documentElement, {
        // the body may be replaced
        childList: true,
        subtree: true,
        attributeFilter: ["class"],
        attributeOldValue: true
      });
    }
    this.sync();
  }
  /**
   * Stop animating. Elements added to the page later are shown without an
   * animation, instead of staying hidden by the stylesheet.
   */
  stop() {
    document.removeEventListener("DOMContentLoaded", this.#onReady);
    removeEventListener("scroll", this.#onScroll, true);
    removeEventListener("transitionrun", this.#onVisible);
    removeEventListener("resize", this.#onScroll);
    this.#running = false;
    this.#endObserver?.disconnect();
    this.#endObserver = null;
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
      if (this.#isWaiting(box)) {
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
    for (const { type, target, addedNodes, oldValue } of records) {
      if (type === "attributes") {
        if (target.parentNode && this.#isNew(target)) {
          parents.add(target.parentNode);
        }
        this.#keepPlaying(target, oldValue ?? "");
      } else if ([...addedNodes].some((node) => node.nodeType === Node.ELEMENT_NODE)) {
        parents.add(target);
      }
    }
    parents.forEach((parent) => this.#track(parent));
  }
  #isBox(element) {
    return element.matches(`.${this.config.boxClass}`);
  }
  #isNew(element) {
    return this.#isBox(element) && !this.#tracked.has(element) && !this.#shown.has(element);
  }
  #isWaiting(box) {
    return this.#tracked.has(box) && !this.#shown.has(box);
  }
  #animateClasses() {
    return this.config.animateClass.split(/\s+/).filter(Boolean);
  }
  /** React and Vue replace all classes when one of them changes: put ours back. */
  #keepPlaying(box, oldValue) {
    const classes = this.#animateClasses();
    const before = oldValue.split(/\s+/);
    const others = (names) => names.filter((name) => name && !classes.includes(name)).sort().join();
    if (this.#shown.has(box) && this.#isBox(box) && classes.every((name) => before.includes(name)) && others(before) !== others([...box.classList])) {
      box.classList.add(...classes);
    }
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
        const boxes = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target);
        this.#reveal(boxes);
        boxes.forEach((box2) => this.#inHidden.has(box2) || observer.unobserve(box2));
        this.#revealAtEnd();
      }, {
        root,
        rootMargin: `0px 0px ${margin} 0px`
      });
      this.#boxObservers.set(key, observer);
    }
    if (this.#inHidden.has(box)) {
      observer.unobserve(box);
    }
    observer.observe(box);
  }
  /** Show the boxes that came into view together, one after the other if a parent asks for it. */
  #reveal(boxes) {
    const counts = /* @__PURE__ */ new Map();
    boxes.sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING ? 1 : -1);
    for (const box of boxes) {
      if (!this.#isWaiting(box)) {
        continue;
      }
      if (isParentHidden(box)) {
        this.#waitForParent(box);
        continue;
      }
      this.#inHidden.delete(box);
      const parent = box.parentElement?.closest("[data-wow-stagger]");
      if (parent) {
        const index = counts.get(parent) ?? 0;
        counts.set(parent, index + 1);
        if (index) {
          const delay = box.getAttribute("data-wow-delay") || "0s";
          box.style.animationDelay = `calc(${delay} + min(${index} * ${parent.getAttribute("data-wow-stagger")}, var(--wow-stagger-max, 0.5s)))`;
        }
      }
      this.show(box);
    }
  }
  /** The box inherits its visibility. With a transition on that, there is an event when it changes. */
  #waitForParent(box) {
    this.#inHidden.add(box);
    if (!originalTransitions.has(box)) {
      const { style } = box;
      originalTransitions.set(box, ["transition", ...style].filter((name) => name.startsWith("transition") && style.getPropertyValue(name)).map((name) => [name, style.getPropertyValue(name), style.getPropertyPriority(name)]));
    }
    box.style.visibility = "inherit";
    box.style.setProperty("transition", "visibility 1ms", "important");
  }
  /** Reveal what is on screen, but can not be scrolled past its offset. */
  #revealAtEnd() {
    if (!this.#running) {
      return;
    }
    this.#endObserver ??= new IntersectionObserver((entries) => {
      const container = this.#container();
      const boxes = entries.map((entry) => entry.target);
      boxes.forEach((box) => this.#endObserver?.unobserve(box));
      this.#reveal(boxes.filter((box, i) => entries[i].isIntersecting && isAtEnd(box, container)));
    });
    for (const box of this.#find(document)) {
      if (this.#isWaiting(box)) {
        this.#endObserver.observe(box);
      }
    }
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
      for (const reference of this.#endless) {
        const endless = reference.deref();
        if (endless) {
          const isOnScreen = this.#watched.get(endless).some((element) => this.#onScreen.has(element));
          endless.style.animationPlayState = isOnScreen ? "" : "paused";
        } else {
          this.#endless.delete(reference);
        }
      }
    });
    if (!this.#watched.has(box)) {
      this.#endless.add(new WeakRef(box));
    }
    const watched = parent ? [box, parent] : [box];
    this.#watched.set(box, watched);
    watched.forEach((element) => this.#pauseObserver.observe(element));
  }
  /** Show an element and play its animation, again if it was shown before. */
  show(box) {
    const classes = this.#animateClasses();
    if (this.#shown.has(box)) {
      holdAnimation(box);
      box.getBoundingClientRect();
    }
    this.#shown.add(box);
    unhide(box);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      box.style.cssText += ";animation-duration:1ms!important;animation-delay:0s!important;animation-iteration-count:1!important";
    }
    box.classList.add(...classes);
    const onEnd = (event) => {
      if (event.target === box && !event.pseudoElement) {
        box.classList.remove(...classes);
        box.removeEventListener("animationend", onEnd);
      }
    };
    box.addEventListener("animationend", onEnd);
    if (getComputedStyle(box).animationIterationCount.includes("infinite")) {
      this.#pauseOffScreen(box);
    }
    try {
      this.config.callback?.(box);
    } catch (error) {
      reportError(error);
    }
    box.dispatchEvent(new CustomEvent(this.config.boxClass));
    return box;
  }
};
var wow_default = WOW;
