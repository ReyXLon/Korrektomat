import { create } from 'zustand'
import type { Fach } from './regeln'
import { regelwerk, regelwerkeFuer, standardRegelwerk, zeichenVon } from './regeln'
import type { Muster } from './muster'
import { musterFuer } from './muster'
import type { ScanSeite, Zeile } from './scan'
import { aufraeumen, scanVorlage } from './scan'
import type { Marke } from './geometrie'
import { neueId, neuesZeichen, segsFuerWoerter, woerter } from './geometrie'

/** Nur die lokale Ausgabe nimmt Dateien an und spricht mit dem Modell. Die öffentliche Demo enthält beides nicht. */
export const LOKAL = import.meta.env.MODE === 'lokal'
export type Phase = 'vorbereiten' | 'korrektur' | 'pruefung' | 'zurueck'
export const PHASEN: { id: Phase; name: string; leer: string }[] = [
  { id: 'vorbereiten', name: 'Vorbereiten', leer: 'Neue Sätze landen hier.' },
  { id: 'korrektur', name: 'In Korrektur', leer: 'Gerade liegt nichts auf dem Tisch.' },
  { id: 'pruefung', name: 'Endkontrolle', leer: 'Sätze, bei denen jede Arbeit fertig ist.' },
  { id: 'zurueck', name: 'Zurückgegeben', leer: 'Noch nichts zurückgegeben.' },
]
export type Status = 'offen' | 'arbeit' | 'fertig'
export interface Arbeit { id: string; name: string; muster: number; schrift: number; status: Status; marken: Marke[]; scan?: ScanSeite[]; vorlage?: Muster }
export interface Satz {
  id: string; ordner: string; titel: string; art: string; klasse: string; fach: Fach
  /** Ausgewähltes Regelwerk der Korrekturzeichen. */
  regel: string
  /** Regelwerk eines fremden Fachs, das die Lehrkraft ausdrücklich bestätigt hat. */
  bestaetigt?: string
  rueckgabe: string; phase: Phase; arbeiten: Arbeit[]
  /** Aufgabenstellung und Material für die Prüfung durch das Modell. */
  aufgabe?: string
}
export interface Ordner { id: string; name: string; fach: Fach }
interface Daten { ordner: Ordner[]; saetze: Satz[]; zuletzt?: { satz: string; arbeit: string } }

export const ROT = '#d3202e'
export const STIFTE = [
  { farbe: ROT, name: 'Rot' }, { farbe: '#15803d', name: 'Grün' }, { farbe: '#6d3fc4', name: 'Violett' },
]
const STIFT = { farbe: ROT, staerke: 2.4 }

const schlicht = (t: string) => t.replace(/[.,;:!?„“"]+$/g, '').replace(/^[„“"]+/, '')

/** Setzt die Beispielvorschläge eines Mustertexts an die passenden Wörter. */
export function vorschlaege(fach: Fach, muster: number, schrift: number, regelId: string, uebernommen = 0): Marke[] {
  const m = musterFuer(fach, muster)
  const id = regelwerk(regelId).fach === fach ? regelId : standardRegelwerk(fach).id
  const raus: Marke[] = []
  m.v.forEach(([seite, stelle, codes, notiz], n) => {
    const ws = woerter(m, seite, schrift), such = stelle.split(' ').map(schlicht)
    const i = ws.findIndex((_, k) => such.every((s, j) => ws[k + j] && schlicht(ws[k + j].t) === s))
    if (i < 0) return
    let code = codes[id], pm: '+' | '–' | undefined
    if (!zeichenVon(id, code)) { pm = code.slice(-1) as '+' | '–'; code = code.slice(0, -1) }
    const stil = zeichenVon(id, code)!.stil
    const segs = segsFuerWoerter(ws, i, i + such.length - 1, stil === 'rand' ? 'linie' : stil)
    const marke = neuesZeichen(regelwerk(id), code, segs, [0, 0], seite, raus, STIFT, pm)
    raus.push({ ...marke, notiz, entwurf: n >= uebernommen })
  })
  return raus
}

export function arbeitenAnlegen(fach: Fach, regel: string, anzahl: number, ab = 1): Arbeit[] {
  return Array.from({ length: anzahl }, (_, i) => ({
    id: neueId(), name: `Arbeit ${String(ab + i).padStart(2, '0')}`, muster: i, schrift: i % 3,
    status: 'offen' as Status, marken: vorschlaege(fach, i, i % 3, regel),
  }))
}

const scanArbeiten = (stapel: ScanSeite[][], ab = 1): Arbeit[] => stapel.map((scan, i) => ({
  id: neueId(), name: `Arbeit ${String(ab + i).padStart(2, '0')}`, muster: 0, schrift: 0, status: 'offen' as Status, marken: [], scan, vorlage: scanVorlage(scan),
}))

const inTagen = (n: number) => {
  const d = new Date(); d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function beispiel(): Daten {
  const o = (id: string, name: string, fach: Fach): Ordner => ({ id, name, fach })
  const s = (id: string, ordner: string, titel: string, art: string, klasse: string, fach: Fach, tage: number, phase: Phase, n: number, fertig = 0): Satz => {
    const regel = standardRegelwerk(fach).id
    const arbeiten = arbeitenAnlegen(fach, regel, n).map((a, i) => i < fertig
      ? { ...a, status: 'fertig' as Status, marken: a.marken.map(m => ({ ...m, entwurf: false })) } : a)
    return { id, ordner, titel, art, klasse, fach, regel, rueckgabe: inTagen(tage), phase, arbeiten }
  }
  const brief = s('brief', 'englisch', 'Letter: My last trip', 'Klassenarbeit', '9b', 'en', 6, 'korrektur', 8, 0)
  // Die erste Arbeit ist angefangen und enthält eine absichtlich falsche Markierung zum Radieren.
  const a = brief.arbeiten[0]
  a.status = 'arbeit'
  a.marken = vorschlaege('en', 0, 0, brief.regel, 2)
  const ws = woerter(musterFuer('en', 0), 0, 0), k = ws.findIndex(w => w.t === 'happy')
  a.marken.push({ ...neuesZeichen(regelwerk('en-hh'), 'sp', segsFuerWoerter(ws, k, k, 'linie'), [0, 0], 0, a.marken, STIFT), id: 'irrtum' })
  brief.arbeiten[1].status = 'fertig'
  brief.arbeiten[1].marken = brief.arbeiten[1].marken.map(m => ({ ...m, entwurf: false }))
  return {
    ordner: [o('englisch', 'Englisch', 'en'), o('deutsch', 'Deutsch', 'de'), o('mathe', 'Mathematik', 'ma'), o('physik', 'Physik', 'ph')],
    saetze: [
      brief,
      s('phones', 'englisch', 'Comment: Phones at school', 'Test', '9b', 'en', 15, 'vorbereiten', 5),
      s('fenster', 'deutsch', 'Interpretation: Das Fenster', 'Klausur', 'S1', 'de', 11, 'korrektur', 6, 2),
      s('gleichungen', 'mathe', 'Gleichungen und Flächen', 'Klassenarbeit', '8a', 'ma', 3, 'pruefung', 4, 4),
      s('bewegung', 'physik', 'Gleichförmige Bewegung', 'Test', '10c', 'ph', 9, 'vorbereiten', 5),
    ],
    zuletzt: { satz: 'brief', arbeit: a.id },
  }
}

const SCHLUESSEL = LOKAL ? 'korrektomat-lokal-1' : 'korrektomat-demo-1'
const laden = (): Daten => {
  try {
    const d = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? '') as Daten
    if (Array.isArray(d.ordner) && Array.isArray(d.saetze) && d.saetze.every(s => regelwerk(s.regel))) return d
  } catch { /* leer, defekt oder gesperrt: Beispieldaten verwenden */ }
  return LOKAL ? { ordner: beispiel().ordner, saetze: [] } : beispiel()
}

export interface Meldung { text: string; rueck?: () => void }
interface Store extends Daten {
  verlauf: Record<string, { zurueck: Marke[][]; vor: Marke[][] }>
  meldung?: Meldung
  melden: (text: string, rueck?: () => void) => void
  schliessen: () => void
  ordnerAnlegen: (name: string, fach: Fach) => string
  ordnerAendern: (id: string, name: string) => void
  ordnerLoeschen: (id: string) => void
  satzAnlegen: (s: Pick<Satz, 'ordner' | 'titel' | 'art' | 'klasse' | 'fach' | 'regel' | 'bestaetigt' | 'rueckgabe' | 'aufgabe'>, inhalt: number | ScanSeite[][]) => string
  /** Hängt Scans als neue Arbeiten an und gibt die Kennung der ersten zurück. */
  scansAnfuegen: (satz: string, stapel: ScanSeite[][]) => string
  zeilenSetzen: (satz: string, arbeit: string, seite: number, zeilen: Zeile[]) => void
  satzAendern: (id: string, p: Partial<Satz>) => void
  satzLoeschen: (id: string) => void
  /** Ersetzt alle Marken einer Arbeit und merkt sich den Stand für Rückgängig. */
  setzen: (satz: string, arbeit: string, marken: Marke[], merke?: Marke[]) => void
  zurueck: (satz: string, arbeit: string) => void
  vor: (satz: string, arbeit: string) => void
  status: (satz: string, arbeit: string, status: Status) => void
  besucht: (satz: string, arbeit: string) => void
  neustart: () => void
}

export const useStore = create<Store>((set, get) => {
  const arbeit = (satz: string, id: string, f: (a: Arbeit) => Arbeit) => set(s => ({
    saetze: s.saetze.map(x => x.id !== satz ? x : { ...x, arbeiten: x.arbeiten.map(a => a.id === id ? f(a) : a) }),
  }))
  const finde = (satz: string, id: string) => get().saetze.find(s => s.id === satz)?.arbeiten.find(a => a.id === id)
  // Jede Änderung hebt „fertig“ auf: Danach ist eine neue Freigabe nötig.
  const geaendert = (satz: string, id: string, marken: Marke[]) => {
    arbeit(satz, id, a => ({ ...a, marken, status: 'arbeit' }))
    const s = get().saetze.find(x => x.id === satz)
    if (s && s.phase !== 'korrektur') get().satzAendern(satz, { phase: 'korrektur' })
  }
  const springe = (satz: string, id: string, richtung: 'zurueck' | 'vor') => {
    const v = get().verlauf[id], a = finde(satz, id)
    if (!v?.[richtung].length || !a) return
    const gegen = richtung === 'zurueck' ? 'vor' : 'zurueck'
    const stapel = [...v[richtung]], ziel = stapel.pop()!
    set(s => ({ verlauf: { ...s.verlauf, [id]: { ...v, [richtung]: stapel, [gegen]: [...v[gegen], a.marken] } } }))
    geaendert(satz, id, ziel)
  }
  return {
    ...laden(), verlauf: {},
    melden: (text, rueck) => set({ meldung: { text, rueck } }),
    schliessen: () => set({ meldung: undefined }),
    ordnerAnlegen: (name, fach) => {
      const id = neueId()
      set(s => ({ ordner: [...s.ordner, { id, name, fach }] }))
      return id
    },
    ordnerAendern: (id, name) => set(s => ({ ordner: s.ordner.map(o => o.id === id ? { ...o, name } : o) })),
    ordnerLoeschen: id => {
      const { ordner, saetze } = get()
      set({ ordner: ordner.filter(o => o.id !== id), saetze: saetze.filter(s => s.ordner !== id) })
      get().melden('Ordner gelöscht.', () => set({ ordner, saetze }))
    },
    satzAnlegen: (p, inhalt) => {
      const id = neueId()
      set(s => ({ saetze: [...s.saetze, { ...p, id, phase: 'vorbereiten', arbeiten: typeof inhalt === 'number' ? arbeitenAnlegen(p.fach, p.regel, inhalt) : scanArbeiten(inhalt) }] }))
      return id
    },
    scansAnfuegen: (satz, stapel) => {
      const s = get().saetze.find(x => x.id === satz)!, neu = scanArbeiten(stapel, s.arbeiten.length + 1)
      get().satzAendern(satz, { arbeiten: [...s.arbeiten, ...neu] })
      return neu[0].id
    },
    zeilenSetzen: (satz, id, seite, zeilen) => arbeit(satz, id, a => {
      const scan = a.scan!.map((s, i) => i === seite ? { ...s, zeilen } : s)
      return { ...a, scan, vorlage: scanVorlage(scan) }
    }),
    satzAendern: (id, p) => set(s => ({ saetze: s.saetze.map(x => x.id === id ? { ...x, ...p } : x) })),
    satzLoeschen: id => {
      const { saetze } = get()
      set({ saetze: saetze.filter(s => s.id !== id) })
      get().melden('Klassensatz gelöscht.', () => set({ saetze }))
    },
    setzen: (satz, id, marken, merke) => {
      const a = finde(satz, id)
      if (!a) return
      set(s => ({ verlauf: { ...s.verlauf, [id]: { zurueck: [...(s.verlauf[id]?.zurueck ?? []).slice(-79), merke ?? a.marken], vor: [] } } }))
      geaendert(satz, id, marken)
    },
    zurueck: (s, a) => springe(s, a, 'zurueck'),
    vor: (s, a) => springe(s, a, 'vor'),
    status: (satz, id, status) => {
      arbeit(satz, id, a => ({ ...a, status }))
      const s = get().saetze.find(x => x.id === satz)!
      if (s.arbeiten.every(a => a.status === 'fertig')) get().satzAendern(satz, { phase: 'pruefung' })
      else if (s.phase !== 'korrektur') get().satzAendern(satz, { phase: 'korrektur' })
    },
    besucht: (satz, a) => set({ zuletzt: { satz, arbeit: a } }),
    neustart: () => set({ ...beispiel(), verlauf: {}, meldung: { text: 'Demo zurückgesetzt.' } }),
  }
})

// Beim Start gelöschte Scans endgültig entfernen. Bis dahin funktioniert „Rückgängig“.
if (LOKAL) aufraeumen(new Set(useStore.getState().saetze.flatMap(s => s.arbeiten.flatMap(a => a.scan?.map(x => x.bild) ?? [])))).catch(() => {})

let timer = 0
const sichern = () => {
  clearTimeout(timer); timer = 0
  const { ordner, saetze, zuletzt } = useStore.getState()
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify({ ordner, saetze, zuletzt })) } catch { if (LOKAL) useStore.getState().melden('Der Browser konnte die Änderungen nicht speichern.') }
}
useStore.subscribe((neu, alt) => {
  if (neu.ordner === alt.ordner && neu.saetze === alt.saetze && neu.zuletzt === alt.zuletzt) return
  clearTimeout(timer)
  timer = setTimeout(sichern, 300) as unknown as number
})
// Beim Schließen oder Neuladen noch ausstehende Änderungen sichern.
if (typeof window !== 'undefined') addEventListener('pagehide', () => { if (timer) sichern() })

export const regelwerkOptionen = (f: Fach) => regelwerkeFuer(f)
export const datum = (iso: string) => {
  const [j, m, t] = iso.split('-').map(Number)
  return new Date(j, m - 1, t).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })
}
export const tageBis = (iso: string) => {
  const [j, m, t] = iso.split('-').map(Number), h = new Date()
  return Math.round((+new Date(j, m - 1, t) - +new Date(h.getFullYear(), h.getMonth(), h.getDate())) / 864e5)
}
