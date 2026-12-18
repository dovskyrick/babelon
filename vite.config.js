import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

// Relative base so the build works on GitHub Pages under /<repo>/.
// Two entries: the classic game (index.html) and the Rorschach edition
// (roshach/index.html → served at /<repo>/roshach/).
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        roshach: fileURLToPath(new URL('./roshach/index.html', import.meta.url)),
      },
    },
  },
})
