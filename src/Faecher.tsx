import { useState } from 'react'
import { ArrowRight, Plus, RotateCcw } from 'lucide-react'
import { Blattbild } from './Blattbild'
import { vorlageVon } from './muster'
import type { Fach } from './regeln'
import { FAECHER } from './regeln'
import { LOKAL, useStore } from './store'
import { Dialog, FachWahl, Logo, ThemaKnopf } from './teile'

export const fertige = (s: { arbeiten: { status: string }[] }) => s.arbeiten.filter(a => a.status === 'fertig').length

export function Faecher() {
  const { ordner, saetze, zuletzt, neustart } = useStore()
  const [neu, setNeu] = useState(false)
  const satz = saetze.find(s => s.id === zuletzt?.satz), arbeit = satz?.arbeiten.find(a => a.id === zuletzt?.arbeit)
  return (
    <div className="gitter seite">
      <header className="kopf"><Logo /><div className="reihe">
        {!LOKAL && <button className="knopf leise" onClick={neustart}><RotateCcw />Demo zurücksetzen</button>}<ThemaKnopf /></div></header>
      <main className="inhalt">
        {satz && arbeit && (
          <a className="weiter" href={`#satz-${satz.id}`}>
            <div className="weiter-blatt"><Blattbild muster={vorlageVon(satz.fach, arbeit)} seite={0} schrift={arbeit.schrift} name={arbeit.name} klasse={satz.klasse} marken={arbeit.marken} /></div>
            <div className="weiter-text"><span>Zuletzt geöffnet: {FAECHER[satz.fach].name}, {satz.klasse}</span><h2>{satz.titel}</h2>
              <p>{fertige(satz)} von {satz.arbeiten.length} Arbeiten fertig, zuletzt {arbeit.name}</p>
              <span className="knopf haupt">Weiterkorrigieren <ArrowRight /></span></div>
          </a>
        )}
        <div className="titelzeile"><h1>Meine Fächer</h1><button className="knopf" onClick={() => setNeu(true)}><Plus />Neuer Ordner</button></div>
        <div className="ordnergitter">
          {ordner.map(o => {
            const s = saetze.filter(x => x.ordner === o.id), offen = s.filter(x => x.phase !== 'zurueck').length
            return (
              <a key={o.id} className="ordner" href={`#ordner-${o.id}`} style={{ '--fach': FAECHER[o.fach].farbe } as React.CSSProperties}>
                <div className="mappe" aria-hidden><i /><i /><b /></div>
                <h3>{o.name}</h3>
                <p>{s.length === 0 ? 'Noch leer' : `${s.length} ${s.length === 1 ? 'Klassensatz' : 'Klassensätze'}, ${offen} offen`}</p>
              </a>
            )
          })}
          <button className="ordner plus" onClick={() => setNeu(true)}><Plus /><h3>Neuer Ordner</h3><p>Für ein Fach, eine Klasse oder ein Halbjahr</p></button>
        </div>
      </main>
      {neu && <NeuerOrdner zu={() => setNeu(false)} />}
    </div>
  )
}

function NeuerOrdner({ zu }: { zu: () => void }) {
  const anlegen = useStore(s => s.ordnerAnlegen)
  const [fach, setFach] = useState<Fach>('de')
  const [name, setName] = useState('')
  return (
    <Dialog titel="Neuer Ordner" zu={zu}>
      <form onSubmit={e => { e.preventDefault(); location.hash = `ordner-${anlegen(name.trim() || FAECHER[fach].name, fach)}` }}>
        <div className="feld"><span>Fach</span><FachWahl name="Fach des Ordners" wert={fach} setze={setFach} /></div>
        <label className="feld"><span>Name</span><input id="ordnername" value={name} onChange={e => setName(e.target.value)} placeholder={FAECHER[fach].name} maxLength={40} /></label>
        <footer><button type="button" className="knopf" onClick={zu}>Abbrechen</button><button className="knopf haupt">Ordner anlegen</button></footer>
      </form>
    </Dialog>
  )
}
