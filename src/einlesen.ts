import { neueId } from './geometrie'
import type { ScanSeite } from './scan'
import { bildSpeichern } from './scan'

/** Längste Bildseite in Pixeln. Reicht für Handschrift und hält das Bild für das Modell klein genug. */
const MAX = 2400

async function ablegen(breite: number, hoehe: number, zeichnen: (c: HTMLCanvasElement) => unknown): Promise<ScanSeite> {
  const c = document.createElement('canvas')
  c.width = Math.round(breite); c.height = Math.round(hoehe)
  const x = c.getContext('2d')!
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height)
  await zeichnen(c)
  const blob = await new Promise<Blob | null>(f => c.toBlob(f, 'image/jpeg', .9))
  if (!blob) throw new Error('Die Seite ließ sich nicht umwandeln.')
  const bild = neueId() + neueId()
  await bildSpeichern(bild, blob)
  return { bild, b: c.width, h: c.height }
}

async function pdfSeiten(datei: File, melde: (t: string) => void): Promise<ScanSeite[]> {
  // Hält PDF.js aus der öffentlichen Demo heraus.
  if (import.meta.env.MODE !== 'lokal') throw new Error('Nur in der lokalen Version.')
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  const basis = new URL('pdfjs/', document.baseURI).href
  const auftrag = pdfjs.getDocument({ data: await datei.arrayBuffer(), wasmUrl: basis + 'wasm/', standardFontDataUrl: basis + 'standard_fonts/', cMapUrl: basis + 'cmaps/', cMapPacked: true })
  const pdf = await auftrag.promise, raus: ScanSeite[] = []
  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      melde(`${datei.name}: Seite ${i} von ${pdf.numPages}`)
      const s = await pdf.getPage(i), eins = s.getViewport({ scale: 1 })
      const v = s.getViewport({ scale: MAX / Math.max(eins.width, eins.height) })
      raus.push(await ablegen(v.width, v.height, c => s.render({ canvas: c, viewport: v }).promise))
      s.cleanup()
    }
  } finally { await auftrag.destroy() }
  return raus
}

async function fotoSeite(datei: File): Promise<ScanSeite> {
  // „from-image“ wendet die Drehung aus den Kameradaten genau einmal an.
  const b = await createImageBitmap(datei, { imageOrientation: 'from-image' })
  const f = Math.min(1, MAX / Math.max(b.width, b.height))
  try { return await ablegen(b.width * f, b.height * f, c => c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height)) } finally { b.close() }
}

export async function einlesen(dateien: File[], melde: (t: string) => void): Promise<ScanSeite[]> {
  const raus: ScanSeite[] = []
  for (const d of [...dateien].sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }))) {
    melde(d.name)
    try {
      if (d.type === 'application/pdf' || /\.pdf$/i.test(d.name)) raus.push(...await pdfSeiten(d, melde))
      else raus.push(await fotoSeite(d))
    } catch (e) { throw new Error(`${d.name} konnte nicht gelesen werden. ${e instanceof Error ? e.message : ''}`) }
  }
  return raus
}
/** Teilt den Stapel in Arbeiten zu je n Seiten. */
export const aufteilen = <T,>(seiten: T[], n: number): T[][] => Array.from({ length: Math.ceil(seiten.length / n) }, (_, i) => seiten.slice(i * n, i * n + n))
