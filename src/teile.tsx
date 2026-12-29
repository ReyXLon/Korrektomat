import { useEffect, useRef, type ReactNode } from 'react'
import { AlertTriangle, Moon, Sun, X } from 'lucide-react'
import { create } from 'zustand'
import type { Fach } from './regeln'
import { FAECHER, FACH_IDS, passtNicht, regelwerk, regelwerkeFuer, standardRegelwerk } from './regeln'
import { useStore } from './store'

type Thema = 'dark' | 'light'
const start = (): Thema => {
  try { const t = localStorage.getItem('korrektomat-thema'); if (t === 'dark' || t === 'light') return t } catch { /* gesperrt */ }
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}
export const useThema = create<{ thema: Thema; wechseln: () => void }>((set, get) => {
  const anwenden = (t: Thema) => { document.documentElement.dataset.modus = t }
  const t = start(); anwenden(t)
  return {
    thema: t,
    wechseln: () => {
      const n = get().thema === 'dark' ? 'light' : 'dark'
      anwenden(n); set({ thema: n })
      try { localStorage.setItem('korrektomat-thema', n) } catch { /* gesperrt */ }
    },
  }
})
export function ThemaKnopf() {
  const { thema, wechseln } = useThema()
  const name = thema === 'dark' ? 'Helle Ansicht' : 'Dunkle Ansicht'
  return <button className="rund" onClick={wechseln} aria-label={name} title={name}>{thema === 'dark' ? <Sun /> : <Moon />}</button>
}
export const Logo = () => <a className="logo" href="#start"><b>K</b><span>Korrektomat</span></a>

export function Dialog({ titel, zu, children }: { titel: string; zu: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} aria-label={titel} onCancel={e => { e.preventDefault(); zu() }} onMouseDown={e => { if (e.target === ref.current) zu() }}>
      <div className="dialog">
        <header><h2>{titel}</h2><button className="rund" onClick={zu} aria-label="Schließen"><X /></button></header>
        {children}
      </div>
    </dialog>
  )
}

export function FachWahl({ wert, setze, name }: { wert: Fach; setze: (f: Fach) => void; name: string }) {
  return (
    <div className="fachwahl" role="radiogroup" aria-label={name}>
      {FACH_IDS.map(f => (
        <button type="button" key={f} role="radio" aria-checked={wert === f} onClick={() => setze(f)}
          style={{ '--fach': FAECHER[f].farbe } as React.CSSProperties}><i />{FAECHER[f].kurz}</button>
      ))}
    </div>
  )
}

/** Umschalter für die Korrekturzeichen: erst Fach, dann Bundesland, falls es mehrere Regelwerke gibt. */
export function RegelWahl({ regel, setze }: { regel: string; setze: (id: string) => void }) {
  const r = regelwerk(regel), alle = regelwerkeFuer(r.fach)
  return (
    <div className="regelwahl">
      <FachWahl name="Korrekturzeichen nach Fach" wert={r.fach} setze={f => setze(standardRegelwerk(f).id)} />
      <div className="regelinfo">
        {alle.length > 1 && (
          <div className="segment" role="radiogroup" aria-label="Regelwerk">
            {alle.map(a => <button type="button" key={a.id} role="radio" aria-checked={a.id === regel} onClick={() => setze(a.id)}>{a.land}</button>)}
          </div>
        )}
        <a href={r.url} target="_blank" rel="noreferrer">{r.quelle}{alle.length === 1 && `, ${r.land}`}{r.stand !== 'ohne Datum' && `, Stand ${r.stand}`}</a>
      </div>
    </div>
  )
}

export function FachWarnung({ fach, regel, bestaetigt, wechseln, trotzdem }: {
  fach: Fach; regel: string; bestaetigt?: string; wechseln: () => void; trotzdem: () => void
}) {
  if (!passtNicht(fach, regel)) return null
  const f = FAECHER[fach].name, z = FAECHER[regelwerk(regel).fach].name
  if (bestaetigt === regel) return (
    <div className="warnung klein" role="status"><AlertTriangle /><span>{z}-Zeichen in einer {f}-Arbeit</span>
      <button type="button" className="text" onClick={wechseln}>Zu {f} wechseln</button></div>
  )
  return (
    <div className="warnung" role="alert"><AlertTriangle />
      <div><strong>Fach und Korrekturzeichen passen nicht zusammen</strong>
        <p>Du korrigierst {f}, ausgewählt sind die Zeichen für {z}.</p>
        <div className="reihe"><button type="button" className="knopf haupt" onClick={wechseln}>Zu {f} wechseln</button>
          <button type="button" className="knopf" onClick={trotzdem}>{z}-Zeichen trotzdem nutzen</button></div></div>
    </div>
  )
}

export function Meldung() {
  const { meldung, schliessen } = useStore()
  useEffect(() => {
    if (!meldung) return
    const t = setTimeout(schliessen, 7000)
    return () => clearTimeout(t)
  }, [meldung, schliessen])
  if (!meldung) return null
  return (
    <div className="meldung" role="status">{meldung.text}
      {meldung.rueck && <button className="text" onClick={() => { meldung.rueck!(); schliessen() }}>Rückgängig</button>}
      <button className="rund" aria-label="Meldung schließen" onClick={schliessen}><X /></button></div>
  )
}
