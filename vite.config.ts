import { readdirSync, readFileSync } from 'node:fs'
import type { Plugin, ProxyOptions } from 'vite'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

/** PDF.js lädt Decoder und Schriften zur Laufzeit. Sie liegen dem Paket bei und werden nie aus dem Netz geholt. */
const pdfDateien = (): Plugin => ({
  name: 'pdf-dateien',
  generateBundle() {
    for (const o of ['wasm', 'standard_fonts', 'cmaps']) for (const f of readdirSync(`node_modules/pdfjs-dist/${o}`))
      this.emitFile({ type: 'asset', fileName: `pdfjs/${o}/${f}`, source: readFileSync(`node_modules/pdfjs-dist/${o}/${f}`) })
  },
})

// „/ki“ führt zu Basalt auf diesem Rechner. Ohne Origin gilt die Anfrage dort als lokales Programm.
const ki: Record<string, ProxyOptions> = {
  '/ki': {
    target: process.env.KORREKTOMAT_KI ?? 'http://127.0.0.1:8080', changeOrigin: true, timeout: 0, proxyTimeout: 0,
    rewrite: (p: string) => p.slice(3),
    configure: p => {
      p.on('proxyReq', r => { for (const h of ['origin', 'referer', 'sec-fetch-site', 'sec-fetch-mode', 'sec-fetch-dest']) r.removeHeader(h) })
    },
  },
}

// Der Modus „vorschau“ bündelt alles in eine einzige HTML-Datei. „lokal“ ist die Ausgabe mit Dateiimport und Modell.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode === 'vorschau' ? [viteSingleFile()] : []), ...(mode === 'lokal' ? [pdfDateien()] : [])],
  ...(mode === 'lokal' ? { preview: { host: '127.0.0.1', port: 4173, strictPort: true, proxy: ki } } : {}),
}))
