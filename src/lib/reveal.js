import { reducedMotion } from './device';

/**
 * Reveal props for framer-motion elements.
 * When the user asks for reduced motion, return no animation props so the
 * element renders directly in its final state (no fade, no movement).
 */
export function reveal(initial, whileInView, viewport, transition) {
  return reducedMotion ? {} : { initial, whileInView, viewport, transition };
}
