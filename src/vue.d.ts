import type { ObjectDirective, Plugin } from 'vue';
import type { WowAnimation, WOWOptions } from 'wowjs';

/** One of the animations in `wow.css`, or the class of your own. */
type AnimationName = WowAnimation | (string & {}); // still suggests the names

export interface WowSettings {
  /** Name of the animation. Default: the `animation` option, which is `'fadeIn'` */
  animation?: AnimationName;
  /** How long it takes, such as `'2s'`. */
  duration?: string;
  /** Time to wait before it starts, such as `'0.5s'`. */
  delay?: string;
  /** Distance from the bottom of the window, in pixels or such as `'20%'`. */
  offset?: number | string;
  /** How often it plays: a number or `'infinite'`. */
  iteration?: number | string;
  /** Animations that follow, with an optional wait and number of times, such as `'tada 5s pulse 2'`. */
  then?: string;
  /** Play it every time the element comes into view. Default: the `repeat` option */
  repeat?: boolean;
  /** Follow the scroll position. */
  scrub?: boolean;
}

/** Starts WOW.js with the app, and adds the `v-wow` directive. */
export declare const WowPlugin: Plugin<[options?: WOWOptions]>;

declare module 'vue' {
  interface GlobalDirectives {
    vWow: ObjectDirective<HTMLElement | SVGElement, AnimationName | WowSettings | undefined>;
  }
}

export default WowPlugin;
