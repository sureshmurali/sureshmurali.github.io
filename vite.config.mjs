import babel from '@rolldown/plugin-babel';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    react(),
    babel({
      include: /[\\/]src[\\/].*\.jsx$/,
      plugins: [
        ['babel-plugin-styled-components', {
          displayName: true,
          fileName: true,
          meaninglessFileNames: ['index', 'styles'],
          pure: true,
        }],
      ],
    }),
  ],
  worker: { format: 'es' },
  root: 'src',
  base: './',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  server: {
    open: true,
  },
});
