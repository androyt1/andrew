export const scrollState = {
  y: 0,
  progress: 0,
  hero: 0,
  velocity: 0,
};

export const fx = {
  burst: 0,
  heroReady: false,
};

let lenisInstance = null;

export function setLenis(lenis) {
  lenisInstance = lenis;
}

export function scrollTo(target) {
  if (lenisInstance) {
    lenisInstance.scrollTo(target, { duration: 1.6 });
  } else {
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    el?.scrollIntoView({ behavior: 'smooth' });
  }
}

export const pointer = { x: 0, y: 0 };

if (typeof window !== 'undefined') {
  window.addEventListener(
    'pointermove',
    (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    },
    { passive: true },
  );
}
