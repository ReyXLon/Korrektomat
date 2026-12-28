import { useState } from 'react'
import { ArrowLeft, ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Fach } from './regeln'
import { FAECHER, passtNicht, regelwerk, standardRegelwerk } from './regeln'
import type { Ordner, Phase, Satz } from './store'
import { LOKAL, PHASEN, datum, tageBis, useStore } from './store'
import { DateiWahl, stapelLesen } from './Lokal'
import { fertige } from './Faecher'
import { Dialog, FachWahl, FachWarnung, Logo, RegelWahl, ThemaKnopf } from './teile'

export function OrdnerSeite({ ordner }: { ordner: Ordner }) {
  const { saetze, ordnerAendern, ordnerLoeschen, satzAendern } = useStore()
  const [neu, setNeu] = useState(false)
  const [name, setName] = useState<string>()
  const [ziel, setZiel] = useState<Phase>()
  const meine = saetze.filter(s => s.ordner === ordner.id)
  const umbenennen = () => { if (name?.trim()) ordnerAendern(ordner.id, name.trim()); setName(undefined) }
  return (
    <div className="gitter seite">
      <header className="kopf"><div className="reihe"><a className="rund" href="#faecher" aria-label="Zurück zu den Fächern"><ArrowLeft /></a><Logo /></div><ThemaKnopf /></header>
      <main className="inhalt breit" style={{ '--fach': FAECHER[ordner.fach].farbe } as React.CSSProperties}>
        <div className="titelzeile">
          <i className="punkt" />
          {name === undefined
            ? <h1>{ordner.name}</h1>
            : <input id="umbenennen" className="titelfeld" aria-label="Ordnername" autoFocus value={name} maxLength={40} onChange={e => setName(e.target.value)} onBlur={umbenennen}
                onKeyDown={e => { if (e.key === 'Enter') umbenennen(); if (e.key === 'Escape') setName(undefined) }} />}
          <button className="rund" aria-label="Ordner umbenennen" title="Umbenennen" onClick={() => setName(ordner.name)}><Pencil /></button>
          <button className="rund" aria-label="Ordner löschen" title="Löschen" onClick={() => { ordnerLoeschen(ordner.id); location.hash = 'faecher' }}><Trash2 /></button>
          <button className="knopf haupt rechts" onClick={() => setNeu(true)}><Plus />Neuer Klassensatz</button>
        </div>
        {meine.length === 0
          ? <div className="leer"><h2>Hier ist noch Platz</h2><p>Lege eine Klassenarbeit, eine Klausur oder einen Test an. {LOKAL ? 'Danach kannst du die Scans prüfen lassen.' : 'Die Demo füllt den Satz mit erfundenen Arbeiten.'}</p><button className="knopf haupt" onClick={() => setNeu(true)}><Plus />Neuer Klassensatz</button></div>
          : <div className="tafel">
            {PHASEN.map((p, n) => {
              const hier = meine.filter(s => s.phase === p.id).sort((a, b) => a.rueckgabe.localeCompare(b.rueckgabe))
              return (
                <section key={p.id} className={ziel === p.id ? 'ziel' : ''} onDragOver={e => { e.preventDefault(); setZiel(p.id) }} onDragLeave={() => setZiel(undefined)}
                  onDrop={e => { setZiel(undefined); const id = e.dataTransfer.getData('text/satz'); if (id) satzAendern(id, { phase: p.id }) }}>
                  <h2>{p.name}<span>{hier.length}</span></h2>
                  {hier.length === 0 && <p className="hinweis">{p.leer}</p>}
                  {hier.map(s => <SatzKarte key={s.id} satz={s} naechste={PHASEN[n + 1]} />)}
                </section>
              )
            })}
          </div>}
      </main>
      {neu && <NeuerSatz ordner={ordner} zu={() => setNeu(false)} />}
    </div>
  )
}

function SatzKarte({ satz, naechste }: { satz: Satz; naechste?: { id: Phase; name: string } }) {
  const { satzAendern, satzLoeschen } = useStore()
  const f = fertige(satz), n = satz.arbeiten.length, tage = tageBis(satz.rueckgabe)
  return (
    <article className="satz" draggable onDragStart={e => e.dataTransfer.setData('text/satz', satz.id)}>
      <a href={`#satz-${satz.id}`}><span>{satz.art}, {satz.klasse}</span><h3>{satz.titel}</h3></a>
      <div className="balken" role="img" aria-label={`${f} von ${n} Arbeiten fertig`}>{satz.arbeiten.map(a => <i key={a.id} className={a.status} />)}</div>
      <p>{f} von {n} fertig{satz.phase !== 'zurueck' && <b className={tage <= 3 ? 'eilig' : ''}>{tage < 0 ? 'überfällig' : tage === 0 ? 'Rückgabe heute' : `bis ${datum(satz.rueckgabe)}`}</b>}</p>
      {passtNicht(satz.fach, satz.regel) && <p className="warntext">Zeichen für {FAECHER[regelwerk(satz.regel).fach].name} ausgewählt</p>}
      <footer>
        {naechste && <button className="text" onClick={() => satzAendern(satz.id, { phase: naechste.id })}>Weiter zu {naechste.name}<ArrowRight /></button>}
        <button className="rund" aria-label={`${satz.titel} löschen`} title="Löschen" onClick={() => satzLoeschen(satz.id)}><Trash2 /></button>
      </footer>
    </article>
  )
}

function NeuerSatz({ ordner, zu }: { ordner: Ordner; zu: () => void }) {
  const anlegen = useStore(s => s.satzAnlegen)
  const heute = new Date(Date.now() + 14 * 864e5)
  const [titel, setTitel] = useState('')
  const [art, setArt] = useState('Klassenarbeit')
  const [klasse, setKlasse] = useState('')
  const [fach, setFachRoh] = useState<Fach>(ordner.fach)
  const [regel, setRegel] = useState(standardRegelwerk(ordner.fach).id)
  const [bestaetigt, setBestaetigt] = useState<string>()
  const [anzahl, setAnzahl] = useState(6)
  const [rueckgabe, setRueckgabe] = useState(`${heute.getFullYear()}-${String(heute.getMonth() + 1).padStart(2, '0')}-${String(heute.getDate()).padStart(2, '0')}`)
  const [dateien, setDateien] = useState<File[]>([]), [je, setJe] = useState(2), [aufgabe, setAufgabe] = useState('')
  const [text, setText] = useState(''), [fehler, setFehler] = useState('')
  const offen = passtNicht(fach, regel) && bestaetigt !== regel
  return (
    <Dialog titel="Neuer Klassensatz" zu={() => { if (!text) zu() }}>
      <form onSubmit={async e => {
        e.preventDefault()
        if (offen || text) return
        let inhalt: Parameters<typeof anlegen>[1] = anzahl
        if (LOKAL) {
          setFehler(''); setText('Dateien lesen')
          try { inhalt = await stapelLesen(dateien, je, setText) } catch (x) { setFehler((x as Error).message); setText(''); return }
        }
        location.hash = `satz-${anlegen({ ordner: ordner.id, titel: titel.trim() || `${art} ${FAECHER[fach].name}`, art, klasse: klasse.trim() || 'ohne Klasse', fach, regel, bestaetigt, rueckgabe, aufgabe: aufgabe.trim() || undefined }, inhalt)}`
      }}>
        <label className="feld"><span>Titel</span><input id="satztitel" autoFocus value={titel} onChange={e => setTitel(e.target.value)} placeholder="Zum Beispiel: Gedichtanalyse" maxLength={60} /></label>
        <div className="felder">
          <div className="feld"><span>Art</span><div className="segment" role="radiogroup" aria-label="Art">{['Klassenarbeit', 'Klausur', 'Test'].map(a => <button type="button" key={a} role="radio" aria-checked={a === art} onClick={() => setArt(a)}>{a}</button>)}</div></div>
          <label className="feld schmal"><span>Klasse</span><input id="klasse" value={klasse} onChange={e => setKlasse(e.target.value)} placeholder="9b" maxLength={12} /></label>
        </div>
        <div className="felder">
          {!LOKAL && <label className="feld schmal"><span>Musterarbeiten</span><input id="anzahl" type="number" min={1} max={30} value={anzahl} onChange={e => setAnzahl(Math.max(1, Math.min(30, +e.target.value || 1)))} /></label>}
          <label className="feld"><span>Rückgabe am</span><input id="rueckgabe" type="date" required value={rueckgabe} onChange={e => setRueckgabe(e.target.value)} /></label>
        </div>
        {LOKAL && <DateiWahl {...{ dateien, je }} setze={setDateien} setzeJe={setJe} />}
        {LOKAL && <label className="feld"><span>Aufgabe und Material (optional)</span><textarea id="aufgabe" rows={3} maxLength={12000} value={aufgabe} onChange={e => setAufgabe(e.target.value)} placeholder="Hilft dem Modell, inhaltliche Fehler zu erkennen" /></label>}
        <div className="feld"><span>Fach der Arbeit</span><FachWahl name="Fach der Arbeit" wert={fach} setze={f => { if (regelwerk(regel).fach === fach) setRegel(standardRegelwerk(f).id); setFachRoh(f) }} /></div>
        <div className="feld"><span>Korrekturzeichen</span><RegelWahl regel={regel} setze={setRegel} /></div>
        <FachWarnung fach={fach} regel={regel} bestaetigt={bestaetigt} wechseln={() => setRegel(standardRegelwerk(fach).id)} trotzdem={() => setBestaetigt(regel)} />
        {fehler && <p className="warntext" role="alert">{fehler}</p>}
        <footer><button type="button" className="knopf" disabled={!!text} onClick={zu}>Abbrechen</button><button className="knopf haupt" disabled={offen || !!text || (LOKAL && !dateien.length)}>{text || 'Klassensatz anlegen'}</button></footer>
      </form>
    </Dialog>
  )
}
