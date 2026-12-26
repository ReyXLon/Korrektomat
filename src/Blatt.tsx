import { useEffect, useRef, useState } from 'react'
import type { Marke, Punkt, Seg } from './geometrie'
import { BREITE, HOEHE, RAND, beschriftung, getroffen, hatKuerzel, kuerzelBreite, naechstesWort, neueId, neuesZeichen, radieren, segsAusZug, verschieben, woerter } from './geometrie'
import { MarkeBild, Papier, TEXTFONT, segPfad, strichPfad, umbruch } from './Blattbild'
import type { Muster } from './muster'
import type { Stil } from './regeln'
import { regelwerk, zeichenVon } from './regeln'

export type Werkzeug = 'auswahl' | 'radierer' | 'zeichen' | 'stift' | 'linie' | 'welle' | 'streichung' | 'einfuegung' | 'rand' | 'haken' | 'text'
export interface Einstellung {
  werkzeug: Werkzeug
  code: string
  pm?: '+' | '–'
  farbe: string
  staerke: number
  einrasten: boolean
  radierer: 'ganz' | 'teil'
  radius: number
}

type Zug =
  | { art: 'bewegen'; id: string; teil: 'alles' | 'kuerzel'; von: Punkt; basis: Marke[]; bewegt: boolean }
  | { art: 'griff'; id: string; seg: number; ende: 1 | 2; basis: Marke[] }
  | { art: 'breite'; id: string; basis: Marke[] }
  | { art: 'radieren'; letzter: Punkt; basis: Marke[] }
  | { art: 'stift'; punkte: Punkt[] }
  | { art: 'setzen'; von: Punkt; bis: Punkt }

/** Zwischenpunkte, damit der Teil-Radierer bei schnellen Strichen fein genug schneidet. */
const verdichten = (p: Punkt[]) => p.flatMap((q, i) => {
  if (!i) return [q]
  const v = p[i - 1], n = Math.ceil(Math.hypot(q[0] - v[0], q[1] - v[1]) / 5)
  return Array.from({ length: Math.max(1, n) }, (_, k) => [v[0] + (q[0] - v[0]) * (k + 1) / Math.max(1, n), v[1] + (q[1] - v[1]) * (k + 1) / Math.max(1, n)] as Punkt)
}).map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10] as Punkt)

export function Blatt({ muster, seite, schrift, name, klasse, regel, marken, einst, zoom, auswahl, druckbild, waehlen, setzen, zuAuswahl }: {
  muster: Muster; seite: number; schrift: number; name: string; klasse: string; regel: string
  marken: Marke[]; einst: Einstellung; zoom: number; auswahl?: string; druckbild: boolean
  waehlen: (id?: string) => void
  setzen: (m: Marke[], vorher?: Marke[]) => void
  zuAuswahl: () => void
}) {
  const svg = useRef<SVGSVGElement>(null)
  const zug = useRef<Zug | null>(null)
  const [lokal, setLokal] = useState<Marke[] | null>(null)
  const lokalRef = useRef<Marke[] | null>(null)
  const zeige = (m: Marke[] | null) => { lokalRef.current = m; setLokal(m) }
  const [vorschau, setVorschau] = useState<{ segs?: Seg[]; punkte?: Punkt[] } | null>(null)
  const [maus, setMaus] = useState<Punkt | null>(null)
  const [schreibt, setSchreibt] = useState<Marke | null>(null)
  const ws = woerter(muster, seite, schrift)
  const w = einst.werkzeug
  const stift = { farbe: einst.farbe, staerke: einst.staerke }
  const stil: Stil = w === 'zeichen' ? zeichenVon(regel, einst.code)?.stil ?? 'linie' : (w as Stil)
  const alle = lokal ?? marken
  const hier = alle.filter(m => m.seite === seite && !(druckbild && m.entwurf))

  // Werkzeugwechsel oder Seitenwechsel beendet angefangene Züge.
  useEffect(() => { zug.current = null; zeige(null); setVorschau(null) }, [w, seite, druckbild])

  const punkt = (e: { clientX: number; clientY: number }): Punkt => {
    const r = svg.current!.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width * BREITE, (e.clientY - r.top) / r.height * HOEHE]
  }
  const finde = (p: Punkt) => [...hier].reverse().find(m => getroffen(m, ...p, 5 / zoom))
  const radiere = (basis: Marke[], p: Punkt) => basis.flatMap(m => m.seite === seite ? radieren(m, ...p, einst.radius, einst.radierer) : [m])

  const zeichenSetzen = (code: string, a: Punkt, b: Punkt) => {
    const r = regelwerk(regel), s = zeichenVon(regel, code)
    if (!s) return
    const m = neuesZeichen(r, code, segsAusZug(ws, a, b, s.stil, einst.einrasten), a, seite, marken, stift, s.plusMinus ? einst.pm ?? '–' : undefined)
    setzen([...marken, m])
  }

  const runter = (e: React.PointerEvent) => {
    if (e.button !== 0 || druckbild || schreibt) return
    const p = punkt(e)
    const griff = (e.target as Element).closest('[data-griff]')?.getAttribute('data-griff')
    if (w === 'auswahl') {
      if (griff && auswahl) {
        const [g, n, ende] = griff.split(':')
        zug.current = g === 'breite' ? { art: 'breite', id: auswahl, basis: marken } : { art: 'griff', id: auswahl, seg: +n, ende: +ende as 1 | 2, basis: marken }
      } else {
        const m = finde(p)
        waehlen(m?.id)
        if (!m) return
        const amKuerzel = m.art === 'zeichen' && m.segs.length > 0 && m.lx !== undefined
          && p[0] > m.lx - 8 && p[0] < m.lx + kuerzelBreite(beschriftung(m)) + 8 && Math.abs(p[1] - m.ly! + 7) < 16
        zug.current = { art: 'bewegen', id: m.id, teil: amKuerzel ? 'kuerzel' : 'alles', von: p, basis: marken, bewegt: false }
      }
    } else if (w === 'radierer') {
      zug.current = { art: 'radieren', letzter: p, basis: marken }
      zeige(radiere(marken, p))
    } else if (w === 'stift') {
      zug.current = { art: 'stift', punkte: [p] }
    } else if (w === 'haken') {
      const [x, y] = p
      setzen([...marken, { id: neueId(), seite, art: 'stift', stil: 'ohne', segs: [], striche: [verdichten([[x - 9, y - 2], [x - 2, y + 7], [x + 14, y - 16]])], ...stift }])
      return
    } else if (w === 'text') {
      e.preventDefault()
      const breite = p[0] > RAND - 30 ? BREITE - 12 - p[0] : 240
      setSchreibt({ id: neueId(), seite, art: 'text', stil: 'ohne', segs: [], lx: p[0], ly: p[1] - 14, breite: Math.max(90, breite), text: '', ...stift })
      return
    } else {
      zug.current = { art: 'setzen', von: p, bis: p }
      setVorschau({ segs: segsAusZug(ws, p, p, stil, einst.einrasten) })
    }
    svg.current!.setPointerCapture(e.pointerId)
  }

  const bewegt = (e: React.PointerEvent) => {
    const p = punkt(e), z = zug.current
    setMaus(p)
    if (!z) return
    switch (z.art) {
      case 'bewegen': {
        const dx = p[0] - z.von[0], dy = p[1] - z.von[1]
        if (!z.bewegt && Math.hypot(dx, dy) * zoom < 4) return
        z.bewegt = true
        zeige(z.basis.map(m => m.id === z.id ? { ...verschieben(m, dx, dy, z.teil), entwurf: false } : m))
        break
      }
      case 'griff':
        zeige(z.basis.map(m => m.id !== z.id ? m : {
          ...m, entwurf: false,
          segs: m.segs.map((s, i) => {
            if (i !== z.seg) return s
            const senkrecht = m.stil === 'rand'
            return z.ende === 1
              ? senkrecht ? { ...s, y1: Math.min(p[1], s.y2 - 10) } : { ...s, x1: Math.min(p[0], s.x2 - 8) }
              : senkrecht ? { ...s, y2: Math.max(p[1], s.y1 + 10) } : { ...s, x2: Math.max(p[0], s.x1 + 8) }
          }),
        }))
        break
      case 'breite':
        zeige(z.basis.map(m => m.id === z.id ? { ...m, breite: Math.max(60, Math.min(BREITE - 8, p[0]) - m.lx!) } : m))
        break
      case 'radieren': {
        const n = Math.max(1, Math.ceil(Math.hypot(p[0] - z.letzter[0], p[1] - z.letzter[1]) / (einst.radius / 2)))
        let m = lokalRef.current ?? z.basis
        for (let i = 1; i <= n; i++) m = radiere(m, [z.letzter[0] + (p[0] - z.letzter[0]) * i / n, z.letzter[1] + (p[1] - z.letzter[1]) * i / n])
        z.letzter = p
        zeige(m)
        break
      }
      case 'stift':
        z.punkte.push(p)
        setVorschau({ punkte: [...z.punkte] })
        break
      case 'setzen':
        z.bis = p
        setVorschau({ segs: segsAusZug(ws, z.von, p, stil, einst.einrasten) })
    }
  }

  const hoch = () => {
    const z = zug.current, l = lokalRef.current
    zug.current = null
    setVorschau(null)
    if (z?.art === 'stift' && z.punkte.length > 1) {
      setzen([...marken, { id: neueId(), seite, art: 'stift', stil: 'ohne', segs: [], striche: [verdichten(z.punkte)], ...stift }])
    } else if (z?.art === 'setzen') {
      if (w === 'zeichen') zeichenSetzen(einst.code, z.von, z.bis)
      else setzen([...marken, { id: neueId(), seite, art: 'linie', stil, segs: segsAusZug(ws, z.von, z.bis, stil, einst.einrasten), ...stift }])
    } else if (l && z && 'basis' in z) {
      if (l.length !== z.basis.length || l.some((m, i) => m !== z.basis[i])) setzen(l, z.basis)
    }
    zeige(null)
  }

  const fertigGeschrieben = (text: string) => {
    if (!schreibt) return
    const alt = marken.find(m => m.id === schreibt.id)
    const t = text.replace(/\s+$/, '')
    setSchreibt(null)
    if (alt) { if (t !== alt.text) setzen(t ? marken.map(m => m.id === alt.id ? { ...m, text: t } : m) : marken.filter(m => m.id !== alt.id)) }
    else if (t) { setzen([...marken, { ...schreibt, text: t }]); waehlen(schreibt.id) }
    zuAuswahl()
  }

  const gewaehlt = hier.find(m => m.id === auswahl)
  const wort = maus && !zug.current && einst.einrasten && !druckbild && (w === 'zeichen' || w === 'linie' || w === 'welle' || w === 'streichung') && stil !== 'rand' && stil !== 'ohne'
    ? ws[naechstesWort(ws, ...maus, 22)] : undefined
  const g = 6.5 / Math.min(zoom, 1.2)

  return (
    <div className="blatt" style={{ width: BREITE * zoom, height: HOEHE * zoom }}
      onDragOver={e => { if (e.dataTransfer.types.includes('text/zeichen')) { e.preventDefault(); setMaus(punkt(e)) } }}
      onDrop={e => { const c = e.dataTransfer.getData('text/zeichen'); if (c) { e.preventDefault(); const p = punkt(e); zeichenSetzen(c, p, p) } }}>
      <svg ref={svg} viewBox={`0 0 ${BREITE} ${HOEHE}`} className={`werkzeug-${druckbild ? 'aus' : w}`} role="application" aria-label={`${name}, Seite ${seite + 1}`}
        onPointerDown={runter} onPointerMove={bewegt} onPointerUp={hoch} onPointerCancel={() => { zug.current = null; zeige(null); setVorschau(null) }} onPointerLeave={() => setMaus(null)}
        onDoubleClick={e => { const m = finde(punkt(e)); if (w === 'auswahl' && m?.art === 'text') setSchreibt(m) }}>
        <Papier {...{ muster, seite, schrift, name, klasse }} />
        {wort && <rect x={wort.x - 3} y={wort.y - 24} width={wort.w + 6} height={35} rx="4" fill={einst.farbe} opacity=".12" />}
        {hier.filter(m => m.id !== schreibt?.id).map(m => (
          <g key={m.id} className="marke" data-marke={m.id}>
            <MarkeBild m={m} druck={druckbild} />
            {gewaehlt?.id === m.id && !druckbild && <Rahmen m={m} g={g} />}
          </g>
        ))}
        {vorschau?.segs && <path d={segPfad({ stil, segs: vorschau.segs, code: einst.code })} stroke={einst.farbe} strokeWidth={einst.staerke} fill="none" strokeLinecap="round" />}
        {vorschau?.punkte && <path d={strichPfad(vorschau.punkte)} stroke={einst.farbe} strokeWidth={einst.staerke} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
        {w === 'radierer' && maus && !druckbild && <circle cx={maus[0]} cy={maus[1]} r={einst.radius} fill="#ffffffb0" stroke="#333" pointerEvents="none" />}
      </svg>
      {schreibt && (
        <textarea className="schreibfeld" aria-label="Text auf dem Blatt" autoFocus defaultValue={schreibt.text} placeholder="Kommentar"
          style={{ left: schreibt.lx! * zoom, top: schreibt.ly! * zoom, width: schreibt.breite! * zoom, fontSize: 24 * zoom, lineHeight: `${24 * zoom}px`, color: schreibt.farbe }}
          onFocus={e => { e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px' }}
          onInput={e => { e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px' }}
          onBlur={e => fertigGeschrieben(e.currentTarget.value)}
          onKeyDown={e => { e.stopPropagation(); if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) e.currentTarget.blur() }} />
      )}
    </div>
  )
}

function Rahmen({ m, g }: { m: Marke; g: number }) {
  const griff = (x: number, y: number, id: string, titel: string) =>
    <circle key={id} data-griff={id} cx={x} cy={y} r={g} fill="#fff" stroke="#1668d8" strokeWidth="2"><title>{titel}</title></circle>
  const kasten = (x: number, y: number, b: number, h: number) =>
    <rect x={x} y={y} width={b} height={h} rx="5" fill="#1668d80d" stroke="#1668d8" strokeDasharray="4 3" pointerEvents="none" />
  if (m.art === 'text') {
    const b = m.breite ?? 150, h = umbruch(m.text ?? '', b, TEXTFONT).length * 24 + 6
    return <>{kasten(m.lx! - 5, m.ly! - 2, b + 10, h + 4)}{griff(m.lx! + b + 5, m.ly! + h / 2, 'breite', 'Breite ändern')}</>
  }
  const p = m.striche?.flat()
  return (
    <>
      {hatKuerzel(m) && kasten(m.lx! - 5, m.ly! - 19, kuerzelBreite(beschriftung(m)) + 4, 26)}
      {p?.length ? kasten(Math.min(...p.map(q => q[0])) - 6, Math.min(...p.map(q => q[1])) - 6, Math.max(...p.map(q => q[0])) - Math.min(...p.map(q => q[0])) + 12, Math.max(...p.map(q => q[1])) - Math.min(...p.map(q => q[1])) + 12) : null}
      {m.stil === 'einfuegung' ? m.segs.map((s, i) => <g key={i}>{kasten(s.x1 - 11, s.y1 - 34, 28, 42)}</g>)
        : m.segs.flatMap((s, i) => [griff(s.x1, s.y1, `seg:${i}:1`, 'Länge ändern'), griff(s.x2, s.y2, `seg:${i}:2`, 'Länge ändern')])}
    </>
  )
}
