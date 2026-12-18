"use client";

import { useEffect, useRef } from "react";

type Ease = (t: number) => number;

/**
 * gsap's elastic.out: a decaying sine that overshoots past 1 and rings back.
 * `period` controls how tight the wobble is - smaller is snappier.
 */
function elasticOut(period: number): Ease {
  const tau = Math.PI * 2;
  const shift = period / 4;

  return (t) =>
    t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin(((t - shift) * tau) / period) + 1;
}

/** gsap's back.out: a single overshoot with no ringing. */
function backOut(overshoot: number): Ease {
  return (t) => {
    const u = t - 1;

    return u * u * ((overshoot + 1) * u + overshoot) + 1;
  };
}

/**
 * CSS can express cubic-beziers but not elastic curves, so sample the function
 * into a `linear()` easing. Elastic needs a dense sample count or the ringing
 * turns into visible steps.
 */
function toLinearEasing(ease: Ease, steps: number): string {
  const points: string[] = [];

  for (let i = 0; i <= steps; i++) {
    points.push(ease(i / steps).toFixed(4));
  }

  return `linear(${points.join(",")})`;
}

/**
 * Safari <17.2 and Firefox <112 ignore `linear()` and fall back to `linear`,
 * which makes the wobble read as a stutter. Degrade to ease-out there.
 */
const SUPPORTS_LINEAR_EASING =
  typeof CSS !== "undefined" &&
  typeof CSS.supports === "function" &&
  CSS.supports("animation-timing-function", "linear(0, 1)");

function easing(ease: Ease, steps: number): string {
  return SUPPORTS_LINEAR_EASING ? toLinearEasing(ease, steps) : "ease-out";
}

/** gsap power2 is cubic, so power2.out is the standard easeOutCubic. */
const POWER2_OUT = "cubic-bezier(0.215, 0.61, 0.355, 1)";
const BACK_OUT = easing(backOut(2.2), 24);
const ELASTIC_SETTLE = easing(elasticOut(0.55), 48);
const ELASTIC_RELEASE = easing(elasticOut(0.5), 48);

/** One leg of a timeline: scale to reach, how long, and how to get there. */
type Phase = { x: number; y: number; duration: number; ease: string };

const PRESS: Phase[] = [{ x: 1.08, y: 0.9, duration: 80, ease: POWER2_OUT }];

const HOVER: Phase[] = [
  { x: 1.045, y: 0.96, duration: 80, ease: POWER2_OUT },
  { x: 1.015, y: 1.015, duration: 160, ease: BACK_OUT },
];

const LEAVE: Phase[] = [
  { x: 0.985, y: 1.025, duration: 70, ease: POWER2_OUT },
  { x: 1, y: 1, duration: 180, ease: ELASTIC_SETTLE },
];

const SETTLE: Phase[] = [{ x: 1, y: 1, duration: 180, ease: ELASTIC_SETTLE }];

/** The resting scale while hovered - the tail of the HOVER timeline. */
const HOVER_SCALE = 1.015;

/** The release bounce, ending wherever the pointer left the element. */
function releasePhases(restingScale: number): Phase[] {
  return [
    { x: 0.95, y: 1.08, duration: 80, ease: POWER2_OUT },
    { x: 1.045, y: 0.97, duration: 80, ease: POWER2_OUT },
    { x: 0.985, y: 1.025, duration: 70, ease: POWER2_OUT },
    { x: restingScale, y: restingScale, duration: 200, ease: ELASTIC_RELEASE },
  ];
}

/**
 * Read the scale the element is currently rendering at, so an interrupted
 * timeline continues from where it was instead of snapping back to rest.
 */
function currentScale(element: HTMLElement): [number, number] {
  const { transform } = getComputedStyle(element);

  if (!transform || transform === "none") {
    return [1, 1];
  }

  try {
    const matrix = new DOMMatrixReadOnly(transform);

    return [matrix.a, matrix.d];
  } catch {
    return [1, 1];
  }
}

/**
 * Compile phases into one Animation. Per-keyframe `easing` in WAAPI applies to
 * the segment *starting* at that keyframe, so each frame carries the easing of
 * the phase it begins.
 */
function runPhases(element: HTMLElement, phases: Phase[]): Animation {
  const [startX, startY] = currentScale(element);
  const total = phases.reduce((sum, phase) => sum + phase.duration, 0);

  const frames: Keyframe[] = [
    {
      offset: 0,
      transform: `scale(${startX}, ${startY})`,
      easing: phases[0].ease,
    },
  ];

  let elapsed = 0;

  for (const [index, phase] of phases.entries()) {
    elapsed += phase.duration;
    frames.push({
      offset: elapsed / total,
      transform: `scale(${phase.x}, ${phase.y})`,
      // Undefined on the final frame - there is no following segment.
      easing: phases[index + 1]?.ease,
    });
  }

  return element.animate(frames, { duration: total, fill: "forwards" });
}

/**
 * Anchors activate on Enter only; Space scrolls the page instead. Buttons take
 * both. Reading the tag beats a prop the caller can get wrong.
 */
function activationKeys(element: HTMLElement): string[] {
  return element.tagName === "A" ? ["Enter"] : ["Enter", " "];
}

/** Anchors have no `disabled`, so cover both spellings. */
function isDisabled(element: HTMLElement): boolean {
  return (
    (element as HTMLButtonElement).disabled === true ||
    element.getAttribute("aria-disabled") === "true"
  );
}

export type SpringPressHandlers<T extends HTMLElement> = {
  onPointerEnter: React.PointerEventHandler<T>;
  onPointerLeave: React.PointerEventHandler<T>;
  onPointerDown: React.PointerEventHandler<T>;
  onPointerUp: React.PointerEventHandler<T>;
  onPointerCancel: React.PointerEventHandler<T>;
  onKeyDown: React.KeyboardEventHandler<T>;
  onKeyUp: React.KeyboardEventHandler<T>;
  onBlur: React.FocusEventHandler<T>;
};

/**
 * Returns a ref and a full set of handlers to spread onto the element. Any
 * handlers passed in are called first, so the effect never swallows a caller's
 * own behaviour. Spread the result *after* the caller's props so the merged
 * versions win:
 *
 *     const spring = useSpringPress<HTMLAnchorElement>(props, ref);
 *     <a {...props} {...spring} />
 */
export function useSpringPress<T extends HTMLElement>(
  source: Partial<SpringPressHandlers<T>> = {},
  forwardedRef?: React.Ref<T>,
): SpringPressHandlers<T> & { ref: (node: T | null) => void } {
  const nodeRef = useRef<T | null>(null);
  const animationRef = useRef<Animation | null>(null);
  const isHoveredRef = useRef(false);
  const isPressedRef = useRef(false);
  const reduceMotionRef = useRef(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      reduceMotionRef.current = query.matches;

      // Turning the preference on mid-flight would otherwise leave a
      // fill:forwards animation holding the element squashed forever.
      if (query.matches) {
        animationRef.current?.cancel();
        animationRef.current = null;
      }
    };

    sync();
    query.addEventListener("change", sync);

    return () => {
      query.removeEventListener("change", sync);
      animationRef.current?.cancel();
    };
  }, []);

  const setRef = (node: T | null) => {
    nodeRef.current = node;

    if (typeof forwardedRef === "function") {
      forwardedRef(node);
    } else if (forwardedRef) {
      // oxlint-disable-next-line react/immutability -- a ref object is the caller's to fill
      forwardedRef.current = node;
    }
  };

  const play = (phases: Phase[]) => {
    const node = nodeRef.current;

    if (!node || reduceMotionRef.current || isDisabled(node)) {
      return;
    }

    // Sample the live transform before cancelling - cancel() resets it.
    const next = runPhases(node, phases);

    animationRef.current?.cancel();
    animationRef.current = next;
  };

  const press = () => {
    isPressedRef.current = true;
    play(PRESS);
  };

  const release = () => {
    if (!isPressedRef.current) {
      return;
    }

    isPressedRef.current = false;
    play(releasePhases(isHoveredRef.current ? HOVER_SCALE : 1));
  };

  return {
    ref: setRef,

    onPointerEnter: (event) => {
      source.onPointerEnter?.(event);

      // Touch fires enter immediately before down; only mice get the lean-in.
      if (event.pointerType !== "mouse" || isPressedRef.current) {
        return;
      }

      isHoveredRef.current = true;
      play(HOVER);
    },

    onPointerLeave: (event) => {
      source.onPointerLeave?.(event);
      isHoveredRef.current = false;

      // Dragging off the element still counts as letting go.
      if (isPressedRef.current) {
        release();

        return;
      }

      if (event.pointerType === "mouse") {
        play(LEAVE);
      }
    },

    onPointerDown: (event) => {
      source.onPointerDown?.(event);

      if (event.button !== 0) {
        return;
      }

      press();
    },

    onPointerUp: (event) => {
      source.onPointerUp?.(event);
      release();
    },

    onPointerCancel: (event) => {
      source.onPointerCancel?.(event);
      release();
    },

    onKeyDown: (event) => {
      source.onKeyDown?.(event);
      const node = nodeRef.current;

      // Ignore auto-repeat or the element pulses while the key is held.
      if (!node || event.repeat) {
        return;
      }

      if (!activationKeys(node).includes(event.key)) {
        return;
      }

      press();
    },

    onKeyUp: (event) => {
      source.onKeyUp?.(event);
      const node = nodeRef.current;

      if (!node || !activationKeys(node).includes(event.key)) {
        return;
      }

      release();
    },

    onBlur: (event) => {
      source.onBlur?.(event);
      isHoveredRef.current = false;
      // Focus can leave mid-press (a click that navigates or opens a dialog);
      // settle flat rather than leaving the element stuck squashed.
      isPressedRef.current = false;
      play(SETTLE);
    },
  };
}
