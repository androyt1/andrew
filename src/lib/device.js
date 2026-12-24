/**
 * One-time capability check used to scale the experience:
 * - `low`     : weak hardware, slow/limited network, or reduced-motion preference
 * - `reduced` : user asked for less motion (3D scenes are skipped entirely)
 * - `coarse`  : touch-first device (no custom cursor, no hover tilt, no magnetic pull)
 * - `mobile`  : small screen
 */
function detect() {
  if (typeof window === 'undefined') {
    return { low: false, reduced: false, coarse: false, mobile: false };
  }

  const nav = navigator;
  const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 8;
  const mem = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 8;
  const conn = nav.connection || {};
  const isReduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const coarse = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  const narrow = Math.min(window.innerWidth, window.innerHeight) < 560;
  const saveData = Boolean(conn.saveData);
  const slowNet = /(^|-)2g$/.test(conn.effectiveType || '');
  // Append ?perf=low to the URL to preview the low-end experience on any device.
  const forcedLow = new URLSearchParams(window.location.search).get('perf') === 'low';
  // Phones and small screens take the light path too: fewer particles, smaller
  // 3D canvases and a single preloaded model.
  const low = forcedLow || isReduced || saveData || slowNet || cores <= 4 || mem <= 4 || coarse || narrow;

  return { low, reduced: isReduced, coarse, mobile: coarse || narrow };
}

export const device = detect();
export const isLow = device.low;
export const reducedMotion = device.reduced;

if (typeof document !== 'undefined' && device.low) {
  document.documentElement.classList.add('perf-low');
}
