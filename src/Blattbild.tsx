import { memo, useEffect, useState } from 'react'
import type { Marke, Punkt, Seg } from './geometrie'
import { BREITE, ERSTE, HOEHE, LINKS, RAND, SCHRIFTEN, ZEILE, beschriftung, hatKuerzel, messer, textHoehe, woerter } from './geometrie'
import type { Muster } from './muster'
import type { ScanSeite } from './scan'
import { bildAdresse, einpassen } from './scan'

const reihe = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('')
const KARO = reihe(52, i => `M0 ${147 + i * 19}H${BREITE}`) + reihe(41, i => `M${18 + i * 19} 147V1116`)
const TINTE = ['#24407f', '#2b2f3a', '#1d4f91']

function Scan({ s }: { s: ScanSeite }) {
  const [url, setUrl] = useState<string>(), [fehlt, setFehlt] = useState(false)
  useEffect(() => {
    let da = true
    bildAdresse(s.bild).then(u => { if (da) setUrl(u) }, () => { if (da) setFehlt(true) })
    return () => { da = false }
  }, [s.bild])
  const r = einpassen(s.b, s.h)
  return <>
    <rect width={BREITE} height={HOEHE} fill="#fff" />
    {url && <image href={url} x={r.x} y={r.y} width={r.w} height={r.h} />}
    {fehlt && <text x={BREITE / 2} y={HOEHE / 2} textAnchor="middle" fontFamily="Inter Variable, sans-serif" fontSize="18" fill="#5d666d">Das Seitenbild fehlt. Bitte neu importieren.</text>}
  </>
}

export const Papier = memo(function Papier({ muster, seite, schrift, name, klasse }: { muster: Muster; seite: number; schrift: number; name: string; klasse: string }) {
  if (muster.scan) return <Scan s={muster.scan[seite]} />
  const s = SCHRIFTEN[schrift]
  const linien = Array.from({ length: Math.floor((HOEHE - ERSTE - 40) / ZEILE) }, (_, i) => ERSTE + 9 + i * ZEILE)
  return (
    <g>
      <rect width={BREITE} height={HOEHE} fill="#fff" />
      {muster.papier === 'karo'
        ? <path d={KARO} stroke="#d6e2ea" fill="none" />
        : <path d={linien.map(y => `M${LINKS - 14} ${y}H${BREITE - 34}`).join('')} stroke="#d5dfe6" fill="none" />}
      <path d={`M${RAND} 132V${HOEHE - 40}`} stroke="#eab4b4" />
      <g fontFamily="Inter Variable, sans-serif" fontSize="13" fill="#5d666d">
        <text x={LINKS} y={58}>{name}</text>
        <text x={BREITE - 40} y={58} textAnchor="end">Klasse {klasse} · Seite {seite + 1} von {muster.seiten.length}</text>
        <text x={LINKS} y={98} fontSize="16" fontWeight="600" fill="#22282c">{muster.aufgabe.length > 72 ? muster.aufgabe.slice(0, muster.aufgabe.lastIndexOf(' ', 72)) : muster.aufgabe}</text>
        {muster.aufgabe.length > 72 && <text x={LINKS} y={120} fontSize="16" fontWeight="600" fill="#22282c">{muster.aufgabe.slice(muster.aufgabe.lastIndexOf(' ', 72) + 1)}</text>}
      </g>
      <g fontFamily={`"${s.familie}", cursive`} fontSize={s.groesse} fontWeight={s.gewicht} fill={TINTE[schrift]}>
        {woerter(muster, seite, schrift).map((w, i) => <text key={i} x={w.x} y={w.y}>{w.t}</text>)}
      </g>
    </g>
  )
})

export function wellenPfad(s: Seg) {
  const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1), n = Math.max(1, Math.round(len / 7))
  const ux = (s.x2 - s.x1) / n, uy = (s.y2 - s.y1) / n, l = len || 1
  const nx = -(s.y2 - s.y1) / l, ny = (s.x2 - s.x1) / l
  let d = `M${s.x1} ${s.y1}`
  for (let i = 0; i < n; i++) {
    const v = i % 2 ? 4.5 : -4.5
    d += `Q${s.x1 + ux * (i + .5) + nx * v} ${s.y1 + uy * (i + .5) + ny * v} ${s.x1 + ux * (i + 1)} ${s.y1 + uy * (i + 1)}`
  }
  return d
}
export const strichPfad = (p: Punkt[]) => p.length < 3
  ? `M${p.map(q => q.join(' ')).join('L')}`
  : `M${p[0].join(' ')}` + p.slice(1, -1).map((q, i) => `Q${q[0]} ${q[1]} ${(q[0] + p[i + 2][0]) / 2} ${(q[1] + p[i + 2][1]) / 2}`).join('') + `L${p[p.length - 1].join(' ')}`

export function segPfad(m: Pick<Marke, 'stil' | 'segs' | 'code'>) {
  return m.segs.map((s, i) => {
    switch (m.stil) {
      case 'welle': return wellenPfad(s)
      case 'klammer': return (i === 0 ? `M${s.x1 + 3} ${s.y1 - 17}H${s.x1 - 4}V${s.y1 + 16}h7` : '') +
        (i === m.segs.length - 1 ? `M${s.x2 - 3} ${s.y2 - 17}h7V${s.y2 + 16}h-7` : '')
      // NRW verwendet für Auslassungen Γ in deutschen Texten und √ in Fremdsprachen.
      case 'einfuegung': return m.code === 'Γ'
        ? `M${s.x1} ${s.y1 + 2}V${s.y1 - 30}h12`
        : `M${s.x1 - 7} ${s.y1 - 8}l6 11l7 -34h12`
      default: return `M${s.x1} ${s.y1}L${s.x2} ${s.y2}`
    }
  }).join('')
}

export function umbruch(t: string, breite: number, font: string): string[] {
  const m = messer(font), raus: string[] = []
  for (const absatz of t.split('\n')) {
    let z = ''
    for (const w of absatz.split(' ')) {
      if (z && m(`${z} ${w}`) > breite) { raus.push(z); z = w } else z = z ? `${z} ${w}` : w
    }
    raus.push(z)
  }
  return raus
}
export const TEXTFONT = '600 24px "Caveat"'

export const MarkeBild = memo(function MarkeBild({ m, aktiv, druck }: { m: Marke; aktiv?: boolean; druck?: boolean }) {
  const strich = { stroke: m.farbe, strokeWidth: m.staerke, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const s0 = m.segs[0]
  return (
    <g opacity={m.entwurf ? .72 : 1}>
      {m.segs.length > 0 && <path d={segPfad(m)} {...strich} strokeDasharray={m.entwurf ? '5 5' : undefined} />}
      {m.striche?.map((p, i) => <path key={i} d={strichPfad(p)} {...strich} />)}
      {aktiv && hatKuerzel(m) && s0 && m.stil !== 'rand' &&
        <path d={`M${m.segs[m.segs.length - 1].x2} ${m.segs[m.segs.length - 1].y2}L${m.lx! - 4} ${m.ly! - 5}`} stroke={m.farbe} strokeDasharray="2 4" opacity=".6" fill="none" />}
      {hatKuerzel(m) && <text x={m.lx} y={m.ly} fontFamily="Inter Variable, sans-serif" fontWeight="650" fontSize="19" fill={m.farbe}>{beschriftung(m)}</text>}
      {m.art === 'text' && !aktiv && umbruch(m.text ?? '', m.breite ?? 150, TEXTFONT).map((z, i) =>
        <text key={i} x={m.lx} y={m.ly! + 20 + i * 24} fontFamily="Caveat, cursive" fontWeight="600" fontSize="24" fill={m.farbe}>{z}</text>)}
      {m.notizDrucken && m.notiz && m.art === 'zeichen' && umbruch(m.notiz, BREITE - 14 - (m.lx ?? RAND + 12), '600 20px "Caveat"').map((z, i) =>
        <text key={i} x={m.lx ?? RAND + 12} y={(m.ly ?? s0?.y1 ?? 0) + 19 + i * 18} fontFamily="Caveat, cursive" fontWeight="600" fontSize="20" fill={m.farbe}>{z}</text>)}
      {!druck && m.entwurf && hatKuerzel(m) && <circle cx={m.lx! - 7} cy={m.ly! - 6} r="2.5" fill={m.farbe} />}
    </g>
  )
})
export { textHoehe }

/** Unveränderliche Ansicht eines Blatts, für Vorschau, Miniatur und Druck. */
export function Blattbild({ muster, seite, schrift, name, klasse, marken, druck }: {
  muster: Muster; seite: number; schrift: number; name: string; klasse: string; marken: Marke[]; druck?: boolean
}) {
  return (
    <svg viewBox={`0 0 ${BREITE} ${HOEHE}`} className="blattbild" aria-hidden>
      <Papier {...{ muster, seite, schrift, name, klasse }} />
      {marken.filter(m => m.seite === seite && !(druck && m.entwurf)).map(m => <MarkeBild key={m.id} m={m} druck={druck} />)}
    </svg>
  )
}
