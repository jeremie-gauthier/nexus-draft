import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ command }) => ({
  plugins: [react()],
  // GitHub Pages serves the repository under /nexus-draft/; the dev server stays at the root.
  base: command === 'build' ? '/nexus-draft/' : '/',
}))
