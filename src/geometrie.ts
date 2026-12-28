import type { Regelwerk, Stil } from './regeln'
import { kuerzel, zeichenVon } from './regeln'
import type { Muster } from './muster'
import type { Zeile } from './scan'
import { woerterAusZeilen } from './scan'

/** A4 bei 96 dpi. Alle Koordinaten liegen im Raum des Blatts und sind vom Zoom unabhängig. */
export const BREITE = 794, HOEHE = 1123
export const LINKS = 58, TEXTENDE = 604, RAND = 626, ZEILE = 38, ERSTE = 214

export const SCHRIFTEN = [
  { css: '500 29px "Caveat"', familie: 'Caveat', groesse: 29, gewicht: 500 },
  { css: '400 23px "Patrick Hand"', familie: 'Patrick Hand', groesse: 23, gewicht: 400 },
  { css: '400 21px "Kalam"', familie: 'Kalam', groesse: 21, gewicht: 400 },
]
export interface Wort { t: string; x: number; y: number; w: number; zeile: number }
export interface Seg { x1: number; y1: number; x2: number; y2: number }
export type Punkt = [number, number]

export interface Marke {
  id: string
  seite: number
  art: 'zeichen' | 'linie' | 'stift' | 'text'
  stil: Stil
  segs: Seg[]
  striche?: Punkt[][]
  regel?: string
  code?: string
  wdh?: boolean
  pm?: '+' | '–'
  /** Position des Randkürzels oder Textfelds. */
  lx?: number
  ly?: number
  breite?: number
  text?: string
  notiz?: string
  notizDrucken?: boolean
  farbe: string
  staerke: number
  /** Vom lokalen Modell vorgeschlagen. */
  ki?: boolean
  /** Vorschlag, noch nicht übernommen. Erscheint nie im Druck. */
  entwurf?: boolean
}

type Messen = (t: string) => number
export function umbrechen(text: string, messen: Messen, breite = TEXTENDE - LINKS): Wort[] {
  const raus: Wort[] = []
  const leer = messen(' ')
  let zeile = 0
  for (const absatz of text.split('\n')) {
    let x = 0
    for (const t of absatz.split(' ').filter(Boolean)) {
      const w = messen(t)
      if (x > 0 && x + w > breite) { zeile++; x = 0 }
      raus.push({ t, x: LINKS + x, y: ERSTE + zeile * ZEILE, w, zeile })
      x += w + leer
    }
    zeile++
  }
  return raus
}

let ctx: CanvasRenderingContext2D | null = null
export function messer(font: string): Messen {
  ctx ??= document.createElement('canvas').getContext('2d')!
  return t => { ctx!.font = font; return ctx!.measureText(t).width }
}
const speicher = new Map<string, Wort[]>()
const gelesen = new WeakMap<Zeile[], Wort[]>(), LEER: Wort[] = []
export function woerter(m: Muster, seite: number, schrift: number): Wort[] {
  if (m.scan) {
    const z = m.scan[seite]?.zeilen
    if (!z) return LEER
    if (!gelesen.has(z)) gelesen.set(z, woerterAusZeilen(z))
    return gelesen.get(z)!
  }
  const k = `${schrift}|${m.seiten[seite]}`
  if (!speicher.has(k)) speicher.set(k, umbrechen(m.seiten[seite], messer(SCHRIFTEN[schrift].css)))
  return speicher.get(k)!
}

const abstand = (w: Wort, x: number, y: number) =>
  Math.hypot(Math.max(w.x - x, 0, x - w.x - w.w), Math.max(w.y - 24 - y, 0, y - w.y - 10))
export function naechstesWort(ws: Wort[], x: number, y: number, max = 14): number {
  let best = -1, d = max
  ws.forEach((w, i) => { const e = abstand(w, x, y); if (e < d) { d = e; best = i } })
  return best
}

/** Eine Linie je Zeile unter den Wörtern von a bis b. */
export function segsFuerWoerter(ws: Wort[], a: number, b: number, stil: Stil): Seg[] {
  const [i, j] = a < b ? [a, b] : [b, a]
  const zeilen = new Map<number, Wort[]>()
  for (const w of ws.slice(i, j + 1)) zeilen.set(w.zeile, [...(zeilen.get(w.zeile) ?? []), w])
  return [...zeilen.values()].map(z => {
    const y = z[0].y + (stil === 'streichung' || stil === 'klammer' ? -7 : 7)
    const l = z[z.length - 1]
    return { x1: z[0].x, y1: y, x2: l.x + l.w, y2: y }
  })
}

/** Rechnet eine Zeigerbewegung in Linien um. Mit Einrasten an Wörtern, sonst frei. */
export function segsAusZug(ws: Wort[], a: Punkt, b: Punkt, stil: Stil, einrasten: boolean): Seg[] {
  if (stil === 'ohne') return []
  if (stil === 'rand') {
    const [o, u] = a[1] < b[1] ? [a[1], b[1]] : [b[1], a[1]]
    const mitte = u - o < 20
    return [{ x1: RAND - 9, y1: mitte ? o - 22 : o, x2: RAND - 9, y2: mitte ? o + 22 : u }]
  }
  const i = naechstesWort(ws, ...a, 22)
  if (stil === 'einfuegung') {
    if (i < 0 || !einrasten) return [{ x1: b[0], y1: b[1], x2: b[0], y2: b[1] }]
    const w = ws[i], x = a[0] < w.x + w.w / 2 ? w.x - 4 : w.x + w.w + 4
    return [{ x1: x, y1: w.y + 6, x2: x, y2: w.y + 6 }]
  }
  const zug = Math.hypot(b[0] - a[0], b[1] - a[1]) > 6
  if (einrasten && i >= 0) {
    const j = zug ? naechstesWort(ws, ...b, 60) : i
    return segsFuerWoerter(ws, i, j < 0 ? i : j, stil)
  }
  const y = a[1]
  const [l, r] = zug ? (a[0] < b[0] ? [a[0], b[0]] : [b[0], a[0]]) : [a[0] - 28, a[0] + 28]
  return [{ x1: l, y1: y, x2: r, y2: y }]
}

export const beschriftung = (m: Marke) =>
  m.art === 'zeichen' && m.regel && m.code ? kuerzel(m.regel, m.code, m) : ''
/** Einfügung und Klammer stehen im Text und brauchen kein zusätzliches Randkürzel. */
export const hatKuerzel = (m: Marke) =>
  m.art === 'zeichen' && m.lx !== undefined && beschriftung(m) !== ''

export const kuerzelBreite = (t: string) => t.length * 11 + 6

/** Freier Platz am Korrekturrand auf Höhe y: erst nach rechts, dann nach unten. */
export function randplatz(marken: Marke[], seite: number, y: number, text: string): Punkt {
  const b = kuerzelBreite(text)
  const belegt = marken.filter(m => m.seite === seite && m.lx !== undefined)
  for (let r = 0; r < 12; r++) {
    for (let x = RAND + 12; x + b < BREITE - 12; x += 8) {
      const yy = y + r * 24
      if (belegt.every(m => {
        const mb = m.art === 'text' ? m.breite ?? 150 : kuerzelBreite(beschriftung(m))
        return x + b < m.lx! || x > m.lx! + mb || Math.abs(yy - m.ly!) > 21
      })) return [x, yy]
    }
  }
  return [RAND + 12, y]
}

export const neueId = () => Math.random().toString(36).slice(2, 10)

export function neuesZeichen(
  regel: Regelwerk, code: string, segs: Seg[], punkt: Punkt, seite: number, marken: Marke[],
  stift: { farbe: string; staerke: number }, pm?: '+' | '–',
): Marke {
  const zeichen = zeichenVon(regel.id, code)!
  const m: Marke = {
    id: neueId(), seite, art: 'zeichen', stil: zeichen.stil, segs, regel: regel.id, code, pm,
    ...stift,
  }
  if (zeichen.stil !== 'einfuegung' && zeichen.stil !== 'klammer') {
    const s = segs[0]
    const y = !s ? punkt[1] + 6 : zeichen.stil === 'rand' ? (s.y1 + s.y2) / 2 + 6 : s.y1 - 5
    if (!s && punkt[0] < RAND) [m.lx, m.ly] = [punkt[0] - 8, y]
    else [m.lx, m.ly] = randplatz(marken, seite, y, kuerzel(regel.id, code, { pm }))
  }
  return m
}

export function verschieben(m: Marke, dx: number, dy: number, teil: 'alles' | 'kuerzel' = 'alles'): Marke {
  const l = m.lx === undefined ? {} : { lx: m.lx + dx, ly: m.ly! + dy }
  if (teil === 'kuerzel') return { ...m, ...l }
  // Beim Verschieben der Linie bleibt das Randkürzel in seiner Spalte und folgt nur der Höhe.
  const amRand = m.art === 'zeichen' && m.lx !== undefined && m.lx > RAND && m.segs.length > 0
  return {
    ...m, ...(amRand ? { ly: m.ly! + dy } : l),
    segs: m.segs.map(s => ({ x1: s.x1 + dx, y1: s.y1 + dy, x2: s.x2 + dx, y2: s.y2 + dy })),
    striche: m.striche?.map(p => p.map(([x, y]) => [x + dx, y + dy] as Punkt)),
  }
}

const zuSeg = (s: Seg, x: number, y: number) => {
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1, q = dx * dx + dy * dy
  const t = q ? Math.max(0, Math.min(1, ((x - s.x1) * dx + (y - s.y1) * dy) / q)) : 0
  return Math.hypot(x - s.x1 - t * dx, y - s.y1 - t * dy)
}
const imKuerzel = (m: Marke, x: number, y: number, r: number) => {
  if (m.lx === undefined) return false
  const [b, h, o] = m.art === 'text'
    ? [m.breite ?? 150, textHoehe(m), 0]
    : [kuerzelBreite(beschriftung(m)), 20, 17]
  return x > m.lx - r && x < m.lx + b + r && y > m.ly! - o - r && y < m.ly! - o + h + r
}
export const textHoehe = (m: Marke) => Math.max(1, (m.text ?? '').split('\n').length + Math.floor((m.text ?? '').length / ((m.breite ?? 150) / 9))) * 24 + 8

export function getroffen(m: Marke, x: number, y: number, r: number): boolean {
  return imKuerzel(m, x, y, r)
    || m.segs.some(s => zuSeg(s, x, y) < r + 3)
    || !!m.striche?.some(p => p.some((q, i) => zuSeg({ x1: q[0], y1: q[1], x2: (p[i + 1] ?? q)[0], y2: (p[i + 1] ?? q)[1] }, x, y) < r + 2))
}

/**
 * Radiert an einer Stelle. „ganz“ entfernt die komplette Markierung, „teil“ nur das Stück unter dem Radiergummi.
 * Rückgabe: dieselbe Referenz, wenn nichts getroffen wurde, sonst die Reste (leer = vollständig entfernt).
 */
export function radieren(m: Marke, x: number, y: number, r: number, modus: 'ganz' | 'teil'): Marke[] {
  if (!getroffen(m, x, y, r)) return [m]
  if (modus === 'ganz' || m.art === 'text') return []
  const rest: Marke = { ...m }
  if (imKuerzel(m, x, y, 0)) { rest.lx = rest.ly = undefined }
  rest.segs = m.segs.flatMap(s => {
    const d = zuSeg(s, x, y)
    if (d >= r) return [s]
    const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1)
    if (len < 1 || m.stil === 'klammer') return []
    const ux = (s.x2 - s.x1) / len, uy = (s.y2 - s.y1) / len
    const t = (x - s.x1) * ux + (y - s.y1) * uy, h = Math.sqrt(r * r - d * d)
    const teile: Seg[] = []
    if (t - h > 4) teile.push({ ...s, x2: s.x1 + ux * (t - h), y2: s.y1 + uy * (t - h) })
    if (len - t - h > 4) teile.push({ ...s, x1: s.x1 + ux * (t + h), y1: s.y1 + uy * (t + h) })
    return teile
  })
  rest.striche = m.striche?.flatMap(p => {
    const teile: Punkt[][] = [[]]
    for (const q of p) {
      if (Math.hypot(q[0] - x, q[1] - y) < r) { if (teile[teile.length - 1].length) teile.push([]) }
      else teile[teile.length - 1].push(q)
    }
    return teile.filter(t => t.length > 1)
  })
  const leer = !rest.segs.length && !rest.striche?.length && rest.lx === undefined
  return leer ? [] : [rest]
}
