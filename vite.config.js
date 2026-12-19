import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base so the build works on GitHub Pages under /<repo>/.
// A single entry: the classic labyrinth and the Rorschach paintings share one page.
export default defineConfig({
  plugins: [react()],
  base: './',
})
