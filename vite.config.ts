import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // GitHub Pages serves from /loot-delve/: the Pages workflow passes --base, local stays at /
  server: {
    host: true, // reachable from a phone on the same network
    port: 5180,
    strictPort: true,
    watch: { usePolling: true }, // file changes on /mnt/c aren't seen by WSL otherwise
  },
});
