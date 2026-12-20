import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      onwarn(warning, warn) {
        // Motion's client directives are intended for server-component bundlers.
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE' && warning.id?.includes('node_modules/framer-motion/')) return;
        warn(warning);
      },
    },
  },
});
