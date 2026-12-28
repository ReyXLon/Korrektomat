import { useEffect, useState } from 'react'
import { FileUp, RefreshCw, Sparkles, Square } from 'lucide-react'
import { aufteilen, einlesen } from './einlesen'
import { korrigieren, standPruefen, useKi } from './ki'
import type { ScanSeite, Zeile } from './scan'
import type { Arbeit, Satz } from './store'
import { useStore } from './store'
import { Dialog } from './teile'

/** Dateien wählen und den Stapel in Arbeiten teilen. Alles bleibt in diesem Browser. */
export function DateiWahl({ dateien, setze, je, setzeJe }: { dateien: File[]; setze: (f: File[]) => void; je: number; setzeJe: (n: number) => void }) {
  return (
    <div className="felder">
      <label className="feld"><span>Scans oder Fotos</span><input id="dateien" type="file" multiple accept="application/pdf,image/jpeg,image/png,image/webp" onChange={e => setze([...e.target.files ?? []])} />
        <small className="hinweis">{dateien.length ? `${dateien.length} ${dateien.length === 1 ? 'Datei' : 'Dateien'}, nach Namen sortiert` : 'PDF, JPEG oder PNG'}</small></label>
      <label className="feld schmal"><span>Seiten je Arbeit</span><input id="je" type="number" min={1} max={40} value={je} onChange={e => setzeJe(Math.max(1, Math.min(40, +e.target.value || 1)))} /></label>
    </div>
  )
}
export async function stapelLesen(dateien: File[], je: number, melde: (t: string) => void): Promise<ScanSeite[][]> {
  const seiten = await einlesen(dateien, melde)
  if (!seiten.length) throw new Error('In den Dateien war keine Seite.')
  return aufteilen(seiten, je)
}

export function ScanImport({ satz, zu, fertig }: { satz: Satz; zu: () => void; fertig: (arbeit: string) => void }) {
  const [dateien, setDateien] = useState<File[]>([]), [je, setJe] = useState(2)
  const [text, setText] = useState(''), [fehler, setFehler] = useState('')
  return (
    <Dialog titel="Scans importieren" zu={() => { if (!text) zu() }}>
      <form onSubmit={async e => {
        e.preventDefault(); setFehler(''); setText('Dateien lesen')
        try { fertig(useStore.getState().scansAnfuegen(satz.id, await stapelLesen(dateien, je, setText))) } catch (x) { setFehler((x as Error).message); setText('') }
      }}>
        <DateiWahl {...{ dateien, je }} setze={setDateien} setzeJe={setJe} />
        {fehler && <p className="warntext" role="alert">{fehler}</p>}
        <footer><button type="button" className="knopf" disabled={!!text} onClick={zu}>Abbrechen</button><button className="knopf haupt" disabled={!dateien.length || !!text}><FileUp />{text || 'Importieren'}</button></footer>
      </form>
    </Dialog>
  )
}

const STAND = { unbekannt: 'Modell wird gesucht', aus: 'Basalt läuft nicht', laedt: 'Modell wird geladen', bereit: 'Lokales Modell bereit' }
export function KiBereich({ satz, arbeit, seite }: { satz: Satz; arbeit: Arbeit; seite: number }) {
  const { stand, modell, lauf, fehler, stopp } = useKi()
  useEffect(() => {
    standPruefen()
    const t = setInterval(() => { if (!useKi.getState().lauf) standPruefen() }, 10000)
    return () => clearInterval(t)
  }, [])
  const scans = satz.arbeiten.filter(a => a.scan), offen = scans.filter(a => a.status === 'offen'), zeilen = arbeit.scan?.[seite]?.zeilen
  const bereit = stand === 'bereit' && !lauf
  return (
    <>
      <section className="ki">
        <h2>Lokale KI</h2>
        <p className="hinweis"><i className={stand} />{STAND[stand]}{modell && stand === 'bereit' && ` (${modell})`}</p>
        {lauf && <div className="reihe" role="status"><span className="laeuft">{lauf.text}</span><button className="knopf" onClick={() => stopp?.abort()}><Square />Stopp</button></div>}
        {fehler && <p className="warntext" role="alert">{fehler}</p>}
        {!lauf && (arbeit.scan
          ? <div className="reihe">
            <button className="knopf haupt" disabled={!bereit} onClick={() => korrigieren(satz.id, [arbeit.id])}><Sparkles />{arbeit.scan.every(s => s.zeilen) ? 'Erneut prüfen' : 'Arbeit prüfen'}</button>
            {offen.length > 1 && <button className="knopf" disabled={!bereit} onClick={() => korrigieren(satz.id, offen.map(a => a.id))}>Alle {offen.length} offenen prüfen</button>}
          </div>
          : <p className="hinweis">Importiere Scans, um sie prüfen zu lassen.</p>)}
      </section>
      {zeilen && <section className="lesart">
        <h2>Lesart <span>Seite {seite + 1}</span></h2>
        <p className="hinweis">So hat das Modell die Seite gelesen. Berichtige Lesefehler und prüfe danach erneut.</p>
        <ol>{zeilen.map((z, i) => <LesartZeile key={`${arbeit.id}-${seite}-${i}-${z.text}`} z={z} gesperrt={!!lauf} setze={text => {
          useStore.getState().zeilenSetzen(satz.id, arbeit.id, seite, text ? zeilen.map((q, k) => k === i ? { ...q, text, unsicher: undefined } : q) : zeilen.filter((_, k) => k !== i))
        }} />)}</ol>
        <button className="text" disabled={!bereit} onClick={() => korrigieren(satz.id, [arbeit.id], true)}><RefreshCw />Alle Seiten neu lesen</button>
      </section>}
    </>
  )
}
function LesartZeile({ z, setze, gesperrt }: { z: Zeile; setze: (t: string) => void; gesperrt: boolean }) {
  const [t, setT] = useState(z.text)
  const ab = () => { const n = t.replace(/\s+/g, ' ').trim(); if (n !== z.text) setze(n) }
  return <li className={z.unsicher ? 'unsicher' : ''}><input aria-label="Gelesene Zeile" title={z.unsicher ? 'Unsicher gelesen' : undefined} value={t} disabled={gesperrt} spellCheck={false} onChange={e => setT(e.target.value)} onBlur={ab} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} /></li>
}
