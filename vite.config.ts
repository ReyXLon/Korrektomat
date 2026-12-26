import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Der Modus „vorschau“ bündelt alles in eine einzige HTML-Datei.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode === 'vorschau' ? [viteSingleFile()] : [])],
}))
