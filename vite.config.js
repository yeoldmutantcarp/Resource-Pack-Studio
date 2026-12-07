import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves this repository from a subpath; Vercel serves from the domain root.
// The Electron build overrides this with --base=./.
const base = process.env.GITHUB_ACTIONS ? '/Resource-Pack-Studio/' : '/';

export default defineConfig({
  plugins: [react()],
  base
});
