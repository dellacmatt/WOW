/*! WOW.js 2.5.2 | MIT | https://github.com/dellacmatt/WOW */
(() => {
  // src/wow.js
  var DEFAULTS = {
    boxClass: "wow",
    animateClass: "animated",
    animation: "fadeIn",
    offset: 0,
    mobile: true,
    live: true,
    repeat: false,
    callback: null,
    scrollContainer: null
  };
  var TIMING_ATTRIBUTES = {
    "data-wow-duration": "animationDuration",
    "data-wow-delay": "animationDelay",
    "data-wow-iteration": "animationIterationCount"
  };
  var STATE = "data-wow-state";
  var STEP = /([\d.]+m?s\s+)?(\S+)(?:\s+(\d+|infinite)(?!\S))?/g;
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
    Object.assign(box.style, originalStyles.get(box), { visibility: "inherit" });
    originalStyles.delete(box);
    box.setAttribute(STATE, "shown");
  }
  function isParentHidden(box) {
    let parent = box.parentElement;
    let hidden = parent && getComputedStyle(parent).visibility !== "visible";
    for (; parent && !hidden; parent = parent.parentElement) {
      hidden = !parent.hasAttribute(STATE) && getComputedStyle(parent).opacity === "0";
    }
    return hidden;
  }
  function isTooLate(box) {
    return box.getAnimations().some(({ animationName, playState }) => animationName === "wow-failsafe" && playState === "finished");
  }
  function isPlaying(box) {
    return box.getAnimations().some(({ animationName, playState }) => animationName && playState === "running");
  }
  function styleOf(classes) {
    const probe = document.createElement("i");
    probe.className = classes;
    document.documentElement.append(probe);
    const { animationName, animationTimingFunction } = getComputedStyle(probe);
    const style = { animationName, animationTimingFunction };
    probe.remove();
    return style;
  }
  var wantsLessMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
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
    // one IntersectionObserver per purpose, offset and root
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
    #added = /* @__PURE__ */ new WeakMap();
    // the class of an animation that is not one of the box itself
    #chains = /* @__PURE__ */ new WeakMap();
    // the steps of data-wow-then that follow, and the styles from before
    #inHidden = /* @__PURE__ */ new Set();
    // on screen, but inside of a hidden parent
    #timer = 0;
    #running = false;
    #destroyed = false;
    #containerSeen = false;
    #onReady = () => this.start();
    #onScroll = ({ type, target }) => {
      if (type === "resize" || !hasMore(target === document ? pageScroller() : target)) {
        this.#revealAtEnd();
      }
    };
    // On the document: Chrome lets the Tab key stop at SVG elements that listen for the focus.
    #onFocus = ({ type, target }) => {
      for (let box = target; box; box = box.parentElement) {
        if (type === "focusout") {
          this.#repeat(box);
        } else if (this.#isWaiting(box)) {
          this.show(box);
        }
      }
    };
    #onEnd = ({ type, target, currentTarget: box, pseudoElement }) => {
      if (type === "animationend" && target === box && !pseudoElement && !this.#playNext(box)) {
        this.#endChain(box);
        box.classList.remove(...this.#classes(box));
        box.removeEventListener("animationend", this.#onEnd);
      }
      this.#repeat(box);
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
      this.#destroyed = false;
      document.addEventListener("focusin", this.#onFocus);
      document.addEventListener("focusout", this.#onFocus);
      addEventListener("scroll", this.#onScroll, true);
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
      this.#find(document).forEach((box) => this.#repeat(box));
    }
    /**
     * Stop animating. Elements added to the page later are shown without an
     * animation, instead of staying hidden by the stylesheet.
     */
    stop() {
      document.removeEventListener("DOMContentLoaded", this.#onReady);
      removeEventListener("scroll", this.#onScroll, true);
      removeEventListener("resize", this.#onScroll);
      this.#inHidden.clear();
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
      this.#destroyed = true;
      document.removeEventListener("focusin", this.#onFocus);
      document.removeEventListener("focusout", this.#onFocus);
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
    /** The classes that WOW.js adds to a box while its animation plays. */
    #classes(box) {
      return `${this.config.animateClass} ${this.#added.get(box) ?? ""}`.match(/\S+/g) ?? [];
    }
    /** React and Vue replace all classes when one of them changes: put ours back. */
    #keepPlaying(box, oldValue) {
      const classes = this.#classes(box);
      const before = oldValue.match(/\S+/g) ?? [];
      const others = (names) => names.filter((name) => !classes.includes(name)).sort().join();
      if (this.#shown.has(box) && this.#isBox(box) && classes.every((name) => before.includes(name)) && others(before) !== others([...box.classList])) {
        box.classList.add(...classes);
      }
    }
    /** Hide the new boxes inside of `parent`, and wait for them to be on screen. */
    #track(parent) {
      const active = this.#running && (this.config.mobile || !isMobile());
      if (active) {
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
        if (!active) {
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
    #margin(box) {
      const offset = box.getAttribute("data-wow-offset") ?? this.config.offset;
      return -(parseFloat(offset) || 0) + (/%\s*$/.test(offset) ? "%" : "px");
    }
    #watch(box) {
      this.#observe(box, "reveal", this.#margin(box), this.#inHidden.delete(box), (entries, observer) => {
        const boxes = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target);
        boxes.forEach((box2) => observer.unobserve(box2));
        this.#reveal(boxes);
        this.#revealAtEnd();
      });
    }
    #observe(box, purpose, margin, again, callback) {
      const container = this.#container();
      const root = container?.contains(box) ? container : null;
      const key = `${purpose} ${margin} ${root ? "container" : "window"}`;
      let observer = this.#boxObservers.get(key);
      if (!observer) {
        observer = new IntersectionObserver(callback, { root, rootMargin: `0px 0px ${margin} 0px` });
        this.#boxObservers.set(key, observer);
      }
      if (again) {
        observer.unobserve(box);
      }
      observer.observe(box);
    }
    /** Hide a box that repeats once it is off screen, to reveal it again the next time. */
    #repeat(box) {
      const repeat = `${box.getAttribute("data-wow-repeat") ?? this.config.repeat}`;
      if (repeat === "false" || !this.#running || !this.#shown.has(box) || !this.#tracked.has(box) || wantsLessMotion()) {
        return;
      }
      this.#observe(box, "repeat", this.#margin(box).replace(/^-.*/, "0px"), true, (entries, observer) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting && !isPlaying(target) && !target.contains(document.activeElement)) {
            observer.unobserve(target);
            this.#shown.delete(target);
            this.#endChain(target);
            target.classList.remove(...this.#classes(target));
            hide(target);
            this.#watch(target);
          }
        }
      });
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
        const parent = box.parentElement?.closest("[data-wow-stagger]");
        if (parent) {
          const index = counts.get(parent) ?? 0;
          counts.set(parent, index + 1);
          if (index || box.style.animationDelay.includes("min")) {
            const delay = box.getAttribute("data-wow-delay") || "0s";
            box.style.animationDelay = `calc(${delay} + min(${index} * ${parent.getAttribute("data-wow-stagger")}, var(--wow-stagger-max, 0.5s)))`;
          }
        }
        this.show(box);
      }
    }
    /** There is no event for this, so look every now and then, only for as long as a box waits. */
    #waitForParent(box) {
      this.#inHidden.add(box);
      this.#timer ||= setInterval(() => {
        for (const box2 of this.#inHidden) {
          if (!box2.isConnected || !this.#isWaiting(box2)) {
            this.#inHidden.delete(box2);
          } else if (!isParentHidden(box2)) {
            this.#watch(box2);
          }
        }
        if (!this.#inHidden.size) {
          clearInterval(this.#timer);
          this.#timer = 0;
        }
      }, 100);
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
    /** Play the next animation of `data-wow-then`. Returns false when there is none. */
    #playNext(box) {
      if (this.#destroyed || wantsLessMotion()) {
        return false;
      }
      const { style } = box;
      if (!this.#chains.has(box)) {
        const { animationDelay, animationFillMode, animationIterationCount, animationTimingFunction } = style;
        this.#chains.set(box, {
          steps: [...(box.getAttribute("data-wow-then") ?? "").matchAll(STEP)],
          before: { animationDelay, animationFillMode, animationIterationCount, animationTimingFunction }
        });
      }
      const { steps } = this.#chains.get(box);
      while (steps.length) {
        const [, wait, name, times] = steps.shift();
        const next = styleOf(`${this.config.animateClass} ${name}`);
        if (next.animationName === "none") {
          continue;
        }
        if (!originalStyles.has(box)) {
          holdAnimation(box);
        }
        style.animationName = "none";
        box.classList.remove(...this.#classes(box));
        this.#added.set(box, box.classList.contains(name) ? "" : name);
        box.classList.add(...this.#classes(box));
        box.getBoundingClientRect();
        Object.assign(style, next, {
          animationDelay: wait ?? "0s",
          animationFillMode: "forwards",
          // stay visible during the wait
          animationIterationCount: times ?? 1
        });
        if (times === "infinite") {
          this.#pauseOffScreen(box);
        }
        return true;
      }
      return false;
    }
    /** Put the styles back as they were before the steps of `data-wow-then`. */
    #endChain(box) {
      const chain = this.#chains.get(box);
      this.#chains.delete(box);
      if (chain && originalStyles.has(box)) {
        Object.assign(box.style, chain.before, { animationName: "none" });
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
            this.#repeat(endless);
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
      this.#endChain(box);
      if (this.#shown.has(box)) {
        holdAnimation(box);
        box.getBoundingClientRect();
      }
      this.#shown.add(box);
      unhide(box);
      if (wantsLessMotion()) {
        box.style.cssText += ";animation-duration:1ms!important;animation-delay:0s!important;animation-iteration-count:1!important";
      }
      box.classList.remove(...this.#classes(box));
      this.#added.delete(box);
      box.classList.add(...this.#classes(box));
      if (getComputedStyle(box).animationName === "none") {
        this.#added.set(box, this.config.animation);
        box.classList.add(...this.#classes(box));
      }
      box.addEventListener("animationend", this.#onEnd);
      box.addEventListener("animationcancel", this.#onEnd);
      if (getComputedStyle(box).animationIterationCount.includes("infinite")) {
        this.#pauseOffScreen(box);
      }
      try {
        this.config.callback?.(box);
      } catch (error) {
        reportError(error);
      }
      box.dispatchEvent(new CustomEvent(this.config.boxClass));
      this.#repeat(box);
      return box;
    }
  };

  // src/browser.js
  window.WOW = WOW;
})();
