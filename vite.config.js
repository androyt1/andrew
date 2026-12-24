import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site at /andrew/. Vercel serves it at the root.
// The dev server stays at the root too.
const buildBase = process.env.VERCEL ? '/' : '/andrew/';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? buildBase : '/',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5173 },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 950,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('@react-three')) return 'r3f';
          if (id.includes('/three')) return 'three';
          if (id.includes('gsap')) return 'gsap';
          if (id.includes('framer-motion') || id.includes('motion-dom') || id.includes('motion-utils')) return 'motion';
          if (id.includes('lenis')) return 'lenis';
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/react-is/') || id.includes('/scheduler/')) return 'react';
          return 'vendor';
        },
      },
    },
  },
}));
