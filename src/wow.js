/**
 * WOW.js: reveal CSS animations as you scroll down a page.
 * https://github.com/dellacmatt/WOW
 * License: MIT, see LICENSE
 */

const DEFAULTS = {
  boxClass: 'wow',
  animateClass: 'animated',
  animation: 'fadeIn',
  offset: 0,
  mobile: true,
  live: true,
  repeat: false,
  callback: null,
  scrollContainer: null,
};

const TIMING_ATTRIBUTES = {
  'data-wow-duration': 'animationDuration',
  'data-wow-delay': 'animationDelay',
  'data-wow-iteration': 'animationIterationCount',
};

const STATE = 'data-wow-state';

// A step of data-wow-then, such as `tada`, `5s tada` or `5s tada 2`: wait, animation, times.
const STEP = /([\d.]+m?s\s+)?(\S+)(?:\s+(\d+|infinite)(?!\S))?/g;

// What the style attributes said before WOW.js changed them. Shared, because
// several instances may hide the same box.
const originalStyles = new WeakMap();

function holdAnimation(box) {
  const { animationName, opacity } = box.style;
  if (!originalStyles.has(box) || animationName !== 'none') {
    originalStyles.set(box, { animationName, opacity });
  }
  box.style.animationName = 'none';
}

/** Hide a box with its opacity: keyboards and screen readers can still reach it. */
function hide(box) {
  holdAnimation(box);
  box.style.opacity = 0;
  box.setAttribute(STATE, 'waiting');
}

function unhide(box) {
  // Undoes a `visibility: hidden` for version 1, but stays hidden inside of a hidden parent.
  Object.assign(box.style, originalStyles.get(box), { visibility: 'inherit' });
  originalStyles.delete(box);
  box.setAttribute(STATE, 'shown');
}

/** Whether a parent hides this box with its visibility or opacity, such as a closed menu. */
function isParentHidden(box) {
  let parent = box.parentElement;
  let hidden = parent && getComputedStyle(parent).visibility !== 'visible';
  for (; parent && !hidden; parent = parent.parentElement) {
    // Boxes around this one are also transparent while they wait, or start to fade in.
    hidden = !parent.hasAttribute(STATE) && getComputedStyle(parent).opacity === '0';
  }
  return hidden;
}

/** Whether the stylesheet has shown this box already, because the script took too long. */
function isTooLate(box) {
  return box.getAnimations().some(({ animationName, playState }) => (
    animationName === 'wow-failsafe' && playState === 'finished'
  ));
}

/** Whether an animation of this box still has to finish. Endless ones are paused off screen. */
function isPlaying(box) {
  return box.getAnimations().some(({ animationName, playState }) => animationName && playState === 'running');
}

/** The style that a class for an animation sets. Other classes of a box may set theirs instead. */
function styleOf(classes) {
  const probe = document.createElement('i');
  probe.className = classes;
  document.documentElement.append(probe); // removed again before the browser paints
  const { animationName, animationTimingFunction } = getComputedStyle(probe);
  const style = { animationName, animationTimingFunction }; // a copy: the original is live
  probe.remove();
  return style;
}

const wantsLessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function isMobile() {
  // iPads identify as Macs, but no Mac has a touch screen.
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

/** Whether the stylesheet ties the animation of this box to the scroll position. */
function isScrubbed(box) {
  return box.hasAttribute('data-wow-scrub') && CSS.supports('animation-timeline: view()');
}

const pageScroller = () => document.scrollingElement ?? document.documentElement;

/** Whether there is more to see further down in a scrolling element. */
function hasMore(element) {
  // Mobile browsers make the window higher, but not the page, when they hide their toolbar.
  const height = Math.max(element.clientHeight, element === pageScroller() ? innerHeight : 0);
  return element.scrollHeight - element.scrollTop - height > 2; // positions may be fractions
}

/** Whether scrolling, up to and including `root`, can not move this box further up. */
function isAtEnd(box, root) {
  for (let parent = box.parentElement; parent; parent = parent === root ? null : parent.parentElement) {
    const scrolls = parent === pageScroller() || (
      /auto|scroll/.test(getComputedStyle(parent).overflowY) &&
      // The window takes over the overflow of the body, unless the root element has its own.
      (parent !== document.body || getComputedStyle(document.documentElement).overflowY !== 'visible')
    );
    if (scrolls && hasMore(parent)) {
      return false;
    }
  }
  return true;
}

export class WOW {
  #boxObservers = new Map(); // one IntersectionObserver per purpose, offset and root
  #watchedContainer = null;
  #containerObserver = null;
  #mutationObserver = null;
  #pauseObserver = null;
  #endObserver = null;
  #endless = new Set(); // weak references to the endless boxes, so that removed ones are freed
  #watched = new WeakMap(); // the elements that keep each endless box going
  #onScreen = new WeakSet();
  #tracked = new WeakSet();
  #shown = new WeakSet();
  #added = new WeakMap(); // the class of an animation that is not one of the box itself
  #chains = new WeakMap(); // the steps of data-wow-then that follow, and the styles from before
  #inHidden = new Set(); // on screen, but inside of a hidden parent
  #timer = 0;
  #running = false;
  #destroyed = false;
  #containerSeen = false;
  #onReady = () => this.start();
  #onScroll = ({ type, target }) => {
    if (type === 'resize' || !hasMore(target === document ? pageScroller() : target)) {
      this.#revealAtEnd();
    }
  };
  // On the document: Chrome lets the Tab key stop at SVG elements that listen for the focus.
  #onFocus = ({ type, target }) => {
    for (let box = target; box; box = box.parentElement) {
      if (type === 'focusout') {
        this.#repeat(box); // it may have left the screen while it had the focus
      } else if (this.#isWaiting(box)) {
        this.show(box);
      }
    }
  };

  #onEnd = ({ type, target, currentTarget: box, pseudoElement }) => {
    // Animation events bubble: ignore the ones from inside of the box.
    if (type === 'animationend' && target === box && !pseudoElement && !this.#playNext(box)) {
      this.#endChain(box);
      box.classList.remove(...this.#classes(box));
      box.removeEventListener('animationend', this.#onEnd);
    }
    this.#repeat(box); // it may have left the screen while it played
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
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', this.#onReady, { once: true });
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
    document.addEventListener('focusin', this.#onFocus);
    document.addEventListener('focusout', this.#onFocus);
    addEventListener('scroll', this.#onScroll, true);
    addEventListener('resize', this.#onScroll);

    if (this.config.live && !this.#mutationObserver) {
      this.#mutationObserver = new MutationObserver((records) => this.#onMutation(records));
      this.#mutationObserver.observe(document.documentElement, { // the body may be replaced
        childList: true,
        subtree: true,
        attributeFilter: ['class'],
        attributeOldValue: true,
      });
    }

    this.sync();
    this.#find(document).forEach((box) => this.#repeat(box)); // those shown before stop()
  }

  /**
   * Stop animating. Elements added to the page later are shown without an
   * animation, instead of staying hidden by the stylesheet.
   */
  stop() {
    document.removeEventListener('DOMContentLoaded', this.#onReady);
    removeEventListener('scroll', this.#onScroll, true);
    removeEventListener('resize', this.#onScroll);
    this.#inHidden.clear(); // which also ends the timer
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
    document.removeEventListener('focusin', this.#onFocus);
    document.removeEventListener('focusout', this.#onFocus);
    this.#mutationObserver?.disconnect();
    this.#mutationObserver = null;
    this.#pauseObserver?.disconnect();
    this.#pauseObserver = null;
    for (const box of this.#find(document)) {
      box.style.animationPlayState = '';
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
    return typeof scrollContainer === 'string'
      ? document.querySelector(scrollContainer)
      : scrollContainer;
  }

  /** Wait for the container itself to be on screen. It may be added, or replaced, later. */
  #watchContainer() {
    const container = this.#container();
    if (!container || container === this.#watchedContainer) {
      return;
    }
    this.#containerObserver?.disconnect();
    for (const [key, observer] of this.#boxObservers) {
      if (key.endsWith('container')) {
        observer.disconnect();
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
    const parents = new Set();
    for (const { type, target, addedNodes, oldValue } of records) {
      if (type === 'attributes') {
        if (target.parentNode && this.#isNew(target)) {
          parents.add(target.parentNode);
        }
        this.#keepPlaying(target, oldValue ?? '');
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
    return `${this.config.animateClass} ${this.#added.get(box) ?? ''}`.match(/\S+/g) ?? [];
  }

  /** React and Vue replace all classes when one of them changes: put ours back. */
  #keepPlaying(box, oldValue) {
    const classes = this.#classes(box);
    const before = oldValue.match(/\S+/g) ?? [];
    const others = (names) => names.filter((name) => !classes.includes(name)).sort().join();
    if (
      this.#shown.has(box) && this.#isBox(box) && classes.every((name) => before.includes(name)) &&
      others(before) !== others([...box.classList]) // or somebody only removed ours, to stop it
    ) {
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
    const tooLate = new Set(boxes.filter(isTooLate)); // before changing any styles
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
    const offset = box.getAttribute('data-wow-offset') ?? this.config.offset;
    return -(parseFloat(offset) || 0) + (/%\s*$/.test(offset) ? '%' : 'px');
  }

  #watch(box) {
    this.#observe(box, 'reveal', this.#margin(box), this.#inHidden.delete(box), (entries, observer) => {
      const boxes = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target);
      boxes.forEach((box) => observer.unobserve(box));
      this.#reveal(boxes);
      this.#revealAtEnd();
    });
  }

  #observe(box, purpose, margin, again, callback) {
    const container = this.#container();
    const root = container?.contains(box) ? container : null;
    const key = `${purpose} ${margin} ${root ? 'container' : 'window'}`;
    let observer = this.#boxObservers.get(key);
    if (!observer) {
      observer = new IntersectionObserver(callback, { root, rootMargin: `0px 0px ${margin} 0px` });
      this.#boxObservers.set(key, observer);
    }
    if (again) {
      observer.unobserve(box); // to look again
    }
    observer.observe(box);
  }

  /** Hide a box that repeats once it is off screen, to reveal it again the next time. */
  #repeat(box) {
    const repeat = `${box.getAttribute('data-wow-repeat') ?? this.config.repeat}`;
    if (
      repeat === 'false' || !this.#running || !this.#shown.has(box) || !this.#tracked.has(box) ||
      wantsLessMotion() // a box that only appears needs no second time
    ) {
      return;
    }
    // A negative offset reveals before the box is on screen: do not hide it there.
    this.#observe(box, 'repeat', this.#margin(box).replace(/^-.*/, '0px'), true, (entries, observer) => {
      for (const { target, isIntersecting } of entries) {
        // The animation may move the box off screen. #onEnd looks again, and #onFocus after the focus.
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
    const counts = new Map();
    // Browsers do not always report them in the order of the page.
    boxes.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING ? 1 : -1));
    for (const box of boxes) {
      if (!this.#isWaiting(box)) {
        continue; // the callback may have shown it, or stopped everything
      }
      if (isParentHidden(box)) {
        this.#waitForParent(box);
        continue;
      }
      const parent = box.parentElement?.closest('[data-wow-stagger]');
      if (parent) {
        const index = counts.get(parent) ?? 0;
        counts.set(parent, index + 1);
        if (index || box.style.animationDelay.includes('min')) { // from its turn the last time
          const delay = box.getAttribute('data-wow-delay') || '0s';
          box.style.animationDelay = `calc(${delay} + min(${index} * ${parent.getAttribute('data-wow-stagger')}, var(--wow-stagger-max, 0.5s)))`;
        }
      }
      this.show(box);
    }
  }

  /** There is no event for this, so look every now and then, only for as long as a box waits. */
  #waitForParent(box) {
    this.#inHidden.add(box);
    this.#timer ||= setInterval(() => {
      for (const box of this.#inHidden) {
        if (!box.isConnected || !this.#isWaiting(box)) {
          this.#inHidden.delete(box);
        } else if (!isParentHidden(box)) {
          this.#watch(box);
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
      boxes.forEach((box) => this.#endObserver?.unobserve(box)); // only look once, until the next call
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
        steps: [...(box.getAttribute('data-wow-then') ?? '').matchAll(STEP)],
        before: { animationDelay, animationFillMode, animationIterationCount, animationTimingFunction },
      });
    }
    const { steps } = this.#chains.get(box);
    while (steps.length) {
      const [, wait, name, times] = steps.shift();
      const next = styleOf(`${this.config.animateClass} ${name}`);
      if (next.animationName === 'none') {
        continue; // a typo should not end the others
      }
      if (!originalStyles.has(box)) {
        holdAnimation(box);
      }
      style.animationName = 'none';
      box.classList.remove(...this.#classes(box));
      this.#added.set(box, box.classList.contains(name) ? '' : name);
      box.classList.add(...this.#classes(box));
      box.getBoundingClientRect(); // so that the same animation can play twice
      Object.assign(style, next, {
        animationDelay: wait ?? '0s',
        animationFillMode: 'forwards', // stay visible during the wait
        animationIterationCount: times ?? 1,
      });
      if (times === 'infinite') {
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
      // The name comes back with the next reveal: now it would play the first animation again.
      Object.assign(box.style, chain.before, { animationName: 'none' });
    }
  }

  /** Pause an endless animation while it is off screen. */
  #pauseOffScreen(box) {
    // Watch the parent too: the animation may move the box itself off screen.
    let parent = box.parentElement;
    while (parent && !parent.getClientRects().length) {
      parent = parent.parentElement;
    }
    this.#pauseObserver ??= new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        this.#onScreen[isIntersecting ? 'add' : 'delete'](target);
      }
      for (const reference of this.#endless) {
        const endless = reference.deref();
        if (endless) {
          const isOnScreen = this.#watched.get(endless).some((element) => this.#onScreen.has(element));
          endless.style.animationPlayState = isOnScreen ? '' : 'paused';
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
      box.getBoundingClientRect(); // makes the browser forget the last animation
    }
    this.#shown.add(box);
    unhide(box);
    if (wantsLessMotion()) {
      // Skip to the end, also with other stylesheets than ours.
      box.style.cssText += ';animation-duration:1ms!important;animation-delay:0s!important;animation-iteration-count:1!important';
    }
    box.classList.remove(...this.#classes(box));
    this.#added.delete(box); // it may have its own animation by now
    box.classList.add(...this.#classes(box));
    if (getComputedStyle(box).animationName === 'none') {
      this.#added.set(box, this.config.animation);
      box.classList.add(...this.#classes(box));
    }

    box.addEventListener('animationend', this.#onEnd);
    box.addEventListener('animationcancel', this.#onEnd);
    if (getComputedStyle(box).animationIterationCount.includes('infinite')) {
      this.#pauseOffScreen(box);
    }

    try {
      this.config.callback?.(box);
    } catch (error) {
      reportError(error); // and go on with the other boxes
    }
    box.dispatchEvent(new CustomEvent(this.config.boxClass));
    this.#repeat(box);
    return box;
  }
}

export default WOW;
