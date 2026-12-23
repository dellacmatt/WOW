export interface WOWOptions {
  /** Class of the elements to reveal. Default: `'wow'` */
  boxClass?: string;
  /** Class, or classes, that start the animation. Default: `'animated'` */
  animateClass?: string;
  /**
   * Animation for elements without one: a name of `wow.css`, or the class of your own.
   * `''` shows them without an animation. Default: `'fadeIn'`
   */
  animation?: WowAnimation | (string & {});
  /** Distance from the bottom of the window, in pixels or such as `'20%'`. Default: `0` */
  offset?: number | string;
  /** Animate on mobile devices. Default: `true` */
  mobile?: boolean;
  /** Watch for elements added to the page later. Default: `true` */
  live?: boolean;
  /** Animate every time an element comes into view, instead of once. Default: `false` */
  repeat?: boolean;
  /** Called with each element when it is revealed, every time with `repeat`. */
  callback?: ((box: HTMLElement | SVGElement) => void) | null;
  /** Scrolling element to follow instead of the window, or its selector. */
  scrollContainer?: string | Element | null;
}

/** The animations in `wow.css`. */
export type WowAnimation =
  | 'fadeIn' | 'fadeInUp' | 'fadeInDown' | 'fadeInLeft' | 'fadeInRight' | 'blurIn'
  | 'slideInUp' | 'slideInDown' | 'slideInLeft' | 'slideInRight'
  | 'zoomIn' | 'zoomInUp' | 'zoomInDown' | 'zoomInLeft' | 'zoomInRight'
  | 'bounceIn' | 'bounceInUp' | 'bounceInDown' | 'bounceInLeft' | 'bounceInRight'
  | 'flipInX' | 'flipInY' | 'rotateIn' | 'rollIn' | 'lightSpeedIn' | 'jackInTheBox'
  | 'bounce' | 'flash' | 'pulse' | 'rubberBand' | 'shake' | 'swing' | 'tada' | 'wobble' | 'jello' | 'heartBeat';

export declare class WOW {
  constructor(options?: WOWOptions);
  readonly config: Required<WOWOptions>;
  /** Start once the page is ready. */
  init(): this;
  /** Start right away. Also resumes after `stop()`. */
  start(): void;
  /** Stop animating. Elements added later are shown without an animation. */
  stop(): void;
  /** Stop for good and let go of the page. Waiting elements are shown without an animation. */
  destroy(): void;
  /** Look for new elements. Only needed when `live` is off. */
  sync(): void;
  /** Show an element and play its animation, again if it was shown before. */
  show<T extends HTMLElement | SVGElement>(box: T): T;
}

declare global {
  interface ElementEventMap {
    /** Dispatched on an element when WOW.js reveals it. Named after `boxClass`. */
    wow: CustomEvent<null>;
  }
}

export default WOW;
