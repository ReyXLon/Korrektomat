import type { Muster } from './muster'
import type { Wort } from './geometrie'
import { BREITE, HOEHE, messer } from './geometrie'

/** Eine gelesene Textzeile. Der Kasten liegt im Raum des Blatts. */
export interface Zeile { text: string; x: number; y: number; w: number; h: number; unsicher?: boolean }
export interface ScanSeite { bild: string; b: number; h: number; zeilen?: Zeile[] }
export type Kasten = [number, number, number, number]
export interface RohZeile { text: string; box: number[]; unsicher?: boolean }

export const scanVorlage = (scan: ScanSeite[], aufgabe = ''): Muster => ({ papier: 'linien', aufgabe, seiten: scan.map(() => ''), v: [], scan })

/** Lage des Scans auf dem A4-Blatt: ganz sichtbar, Seitenverhältnis unverändert. */
export function einpassen(b: number, h: number) {
  const f = Math.min(BREITE / b, HOEHE / h)
  return { x: (BREITE - b * f) / 2, y: (HOEHE - h * f) / 2, w: b * f, h: h * f }
}

/** Rechnet Modellkoordinaten (0 bis 1000 je Achse) ins Blatt um. Unbrauchbare Kästen werden gleichmäßig verteilt und als unsicher markiert. */
export function zeilenAusModell(roh: RohZeile[], b: number, h: number): Zeile[] {
  const r = einpassen(b, h), grenze = (n: number) => Math.max(0, Math.min(1000, n))
  const sauber = roh.map(z => ({ ...z, text: z.text.replace(/\s+/g, ' ').trim() })).filter(z => z.text)
  return sauber.map((z, i) => {
    const gut = z.box?.length === 4 && z.box.every(Number.isFinite) && grenze(z.box[2]) - grenze(z.box[0]) >= 5 && grenze(z.box[3]) - grenze(z.box[1]) >= 3
    const [x1, y1, x2, y2] = gut ? z.box.map(grenze) : [80, 100 + i * 800 / sauber.length, 800, 100 + (i + .8) * 800 / sauber.length]
    return {
      text: z.text, x: r.x + x1 / 1000 * r.w, y: r.y + y1 / 1000 * r.h, w: (x2 - x1) / 1000 * r.w, h: (y2 - y1) / 1000 * r.h,
      ...(z.unsicher || !gut ? { unsicher: true } : {}),
    }
  })
}

/** Verteilt die Wörter einer Zeile nach ihrer geschätzten Schriftbreite über den Zeilenkasten. */
export function woerterAusZeilen(zeilen: Zeile[], messen: (t: string) => number = messer('400 23px "Patrick Hand"')): Wort[] {
  return zeilen.flatMap((z, zeile) => {
    const teile = z.text.split(' ').filter(Boolean), leer = messen(' ')
    const f = z.w / (teile.reduce((s, t) => s + messen(t), 0) + leer * (teile.length - 1) || 1)
    let x = z.x
    return teile.map(t => {
      const w = messen(t) * f, wort = { t, x, y: z.y + z.h * .78, w, zeile }
      x += w + leer * f
      return wort
    })
  })
}

// Bilder liegen in IndexedDB, weil localStorage für Scans zu klein ist.
const db = () => new Promise<IDBDatabase>((ja, nein) => {
  const r = indexedDB.open('korrektomat', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('bilder')
  r.onsuccess = () => ja(r.result)
  r.onerror = () => nein(r.error)
})
async function mitBildern<T>(modus: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db()
  try {
    return await new Promise((ja, nein) => {
      const t = d.transaction('bilder', modus), r = f(t.objectStore('bilder'))
      t.oncomplete = () => ja(r.result)
      t.onerror = t.onabort = () => nein(t.error)
    })
  } finally { d.close() }
}
export const bildSpeichern = (id: string, b: Blob) => mitBildern('readwrite', s => s.put(b, id))
export const bildLaden = (id: string) => mitBildern<Blob | undefined>('readonly', s => s.get(id))
/** Löscht Bilder, zu denen es keine Arbeit mehr gibt. */
export async function aufraeumen(behalten: Set<string>) {
  for (const k of await mitBildern('readonly', s => s.getAllKeys())) if (!behalten.has(String(k))) await mitBildern('readwrite', s => s.delete(k))
}

const adressen = new Map<string, Promise<string>>()
export function bildAdresse(id: string): Promise<string> {
  if (!adressen.has(id)) adressen.set(id, bildLaden(id).then(b => { if (!b) throw new Error('Das Seitenbild fehlt.'); return URL.createObjectURL(b) }))
  return adressen.get(id)!
}
