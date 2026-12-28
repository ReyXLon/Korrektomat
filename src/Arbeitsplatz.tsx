import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ArrowLeft, Check, ChevronLeft, ChevronRight, CircleCheck, Eraser, Eye, EyeOff, FileUp, Files, Lock, MousePointer2, PenLine, Printer, Redo2, Stamp, Strikethrough, Trash2, Type, Underline, Undo2, X, ZoomIn, ZoomOut } from 'lucide-react'
import type { Einstellung, Werkzeug } from './Blatt'
import { Blatt } from './Blatt'
import { Blattbild } from './Blattbild'
import type { Marke } from './geometrie'
import { BREITE, beschriftung, randplatz, verschieben } from './geometrie'
import { vorlageVon } from './muster'
import { bildAdresse } from './scan'
import { KiBereich, ScanImport } from './Lokal'
import type { Stil, Zeichen } from './regeln'
import { FAECHER, passtNicht, regelwerk, standardRegelwerk, zeichenVon } from './regeln'
import type { Arbeit, Satz } from './store'
import { LOKAL, ROT, STIFTE, useStore } from './store'
import { fertige } from './Faecher'
import { Dialog, FachWarnung, RegelWahl, ThemaKnopf } from './teile'

const Icon = ({ d }: { d: string }) => <svg className="lucide" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
const Welle = () => <Icon d="M3 15q2.25-6 4.5 0t4.5 0t4.5 0t4.5 0" />
const Einfuegung = () => <Icon d="M4 13l4 7L13 5h7" />
const Randstrich = () => <Icon d="M19 4v16M4 7h9M4 12h9M4 17h9" />

const WERKZEUGE: { id: Werkzeug; name: string; taste: string; icon: () => React.ReactNode; neu?: boolean }[] = [
  { id: 'auswahl', name: 'Auswählen und verschieben', taste: 'V', icon: () => <MousePointer2 /> },
  { id: 'radierer', name: 'Radiergummi', taste: 'R', icon: () => <Eraser /> },
  { id: 'zeichen', name: 'Korrekturzeichen', taste: 'S', icon: () => <Stamp />, neu: true },
  { id: 'text', name: 'Textfeld', taste: 'T', icon: () => <Type /> },
  { id: 'stift', name: 'Freihandstift', taste: 'P', icon: () => <PenLine /> },
  { id: 'linie', name: 'Unterstreichen', taste: 'U', icon: () => <Underline />, neu: true },
  { id: 'welle', name: 'Wellenlinie', taste: 'W', icon: () => <Welle /> },
  { id: 'streichung', name: 'Durchstreichen', taste: 'D', icon: () => <Strikethrough /> },
  { id: 'einfuegung', name: 'Einfügezeichen', taste: 'I', icon: () => <Einfuegung /> },
  { id: 'rand', name: 'Randstrich', taste: 'L', icon: () => <Randstrich /> },
  { id: 'haken', name: 'Haken', taste: 'H', icon: () => <Check /> },
]
const STILNAME: Partial<Record<Stil, string>> = { linie: 'Linie', welle: 'Welle', streichung: 'Gestrichen', einfuegung: 'Einfügezeichen', rand: 'Randstrich', klammer: 'Klammer' }
const nameVon = (m: Marke) => m.art === 'zeichen' ? zeichenVon(m.regel!, m.code!)?.name ?? m.code! : m.art === 'text' ? 'Textfeld' : m.art === 'stift' ? 'Stift' : STILNAME[m.stil] ?? 'Linie'

export function Arbeitsplatz({ satz }: { satz: Satz }) {
  const store = useStore()
  const [aid, setAid] = useState(() => {
    const z = useStore.getState().zuletzt
    return z?.satz === satz.id && satz.arbeiten.some(a => a.id === z.arbeit) ? z.arbeit : (satz.arbeiten.find(a => a.status !== 'fertig') ?? satz.arbeiten[0]).id
  })
  const arbeit = satz.arbeiten.find(a => a.id === aid)!
  const muster = vorlageVon(satz.fach, arbeit)
  const [seite, setSeite] = useState(0)
  const [auswahl, setAuswahl] = useState<string>()
  const [druckbild, setDruckbild] = useState(false)
  const [zoom, setZoom] = useState<number>()
  const [passend, setPassend] = useState(1)
  const [lade, setLade] = useState<'links' | 'rechts'>()
  const [abschluss, setAbschluss] = useState(false)
  const [drucken, setDrucken] = useState(false)
  const [importieren, setImportieren] = useState(false)
  const [einst, setEinst] = useState<Einstellung>({
    werkzeug: 'auswahl', code: regelwerk(satz.regel).zeichen[0].code, farbe: ROT, staerke: 2.4, einrasten: true, radierer: 'ganz', radius: 11,
  })
  const buehne = useRef<HTMLDivElement>(null)
  const z = zoom ?? passend
  const regel = regelwerk(satz.regel)
  const marken = arbeit.marken
  const gewaehlt = marken.find(m => m.id === auswahl && m.seite === seite)
  const entwuerfe = marken.filter(m => m.entwurf)
  const verlauf = store.verlauf[aid]

  useEffect(() => { store.besucht(satz.id, aid) }, [satz.id, aid]) // eslint-disable-line
  useEffect(() => {
    const el = buehne.current!
    const ro = new ResizeObserver(() => setPassend(Math.max(.4, Math.min(1.25, (el.clientWidth - (el.clientWidth < 600 ? 20 : 56)) / BREITE))))
    ro.observe(el)
    const rad = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      setZoom(v => Math.max(.4, Math.min(3, (v ?? passendRef.current) * Math.exp(-e.deltaY / 400))))
    }
    el.addEventListener('wheel', rad, { passive: false })
    return () => { ro.disconnect(); el.removeEventListener('wheel', rad) }
  }, [])
  const passendRef = useRef(passend); passendRef.current = passend

  const setzen = useCallback((m: Marke[], vorher?: Marke[]) => useStore.getState().setzen(satz.id, aid, m, vorher), [satz.id, aid])
  const aendern = (id: string, p: Partial<Marke>) => setzen(marken.map(m => m.id === id ? { ...m, entwurf: false, ...p } : m))
  const loeschen = (id: string) => { setzen(marken.filter(m => m.id !== id)); setAuswahl(undefined) }
  const werkzeug = (w: Werkzeug) => { setEinst(e => ({ ...e, werkzeug: w })); if (w !== 'auswahl') setAuswahl(undefined); setDruckbild(false) }
  const gehe = (id: string, s = 0) => { setAid(id); setSeite(s); setAuswahl(undefined); setLade(undefined); buehne.current?.scrollTo(0, 0) }
  const blaettern = (d: number) => {
    const n = seite + d
    if (n >= 0 && n < muster.seiten.length) { setSeite(n); setAuswahl(undefined); buehne.current?.scrollTo(0, 0); return }
    const nachbar = satz.arbeiten[satz.arbeiten.indexOf(arbeit) + d]
    if (nachbar) gehe(nachbar.id, d < 0 ? vorlageVon(satz.fach, nachbar).seiten.length - 1 : 0)
  }
  const regelSetzen = (id: string) => {
    store.satzAendern(satz.id, { regel: id })
    setEinst(e => ({ ...e, code: zeichenVon(id, e.code) ? e.code : regelwerk(id).zeichen[0].code }))
  }
  const eigenes = () => regelSetzen(standardRegelwerk(satz.fach).id)

  /** Mit ausgewählter Linie ändert ein Klick deren Zeichen. Sonst wird das Zeichen zum Werkzeug. */
  const zeichenNehmen = (s: Zeichen, pm?: '+' | '–') => {
    if (gewaehlt && (gewaehlt.art === 'zeichen' || gewaehlt.art === 'linie')) {
      const ohneText = s.stil === 'klammer' || s.stil === 'einfuegung'
      const [lx, ly] = gewaehlt.lx !== undefined ? [gewaehlt.lx, gewaehlt.ly] : randplatz(marken, seite, (gewaehlt.segs[0]?.y1 ?? 200) - 5, s.code)
      aendern(gewaehlt.id, { art: 'zeichen', regel: satz.regel, code: s.code, pm, wdh: false, stil: gewaehlt.segs.length && s.stil !== 'ohne' && s.stil !== 'rand' ? s.stil : gewaehlt.stil, lx: ohneText ? undefined : lx, ly: ohneText ? undefined : ly })
      return
    }
    setEinst(e => ({ ...e, werkzeug: 'zeichen', code: s.code, pm })); setDruckbild(false); setLade(undefined)
  }

  const fertigstellen = (ms = marken) => {
    if (ms !== marken) setzen(ms)
    store.status(satz.id, aid, 'fertig')
    setAbschluss(false)
    const i = satz.arbeiten.indexOf(arbeit)
    const n = [...satz.arbeiten.slice(i + 1), ...satz.arbeiten.slice(0, i)].find(a => a.status !== 'fertig')
    store.melden(n ? `${arbeit.name} ist fertig. Weiter mit ${n.name}.` : 'Alle Arbeiten sind fertig. Der Satz liegt jetzt in der Endkontrolle.',
      () => { useStore.getState().status(satz.id, aid, 'arbeit'); gehe(aid) })
    if (n) gehe(n.id)
  }
  const fremd = marken.filter(m => !m.entwurf && m.regel && regelwerk(m.regel).fach !== satz.fach)

  useEffect(() => {
    if (!drucken) return
    const weg = () => setDrucken(false)
    addEventListener('afterprint', weg)
    let t = 0
    // Erst drucken, wenn alle Seitenbilder dekodiert sind.
    Promise.allSettled((muster.scan ?? []).map(async s => { const b = new Image(); b.src = await bildAdresse(s.bild); await b.decode() }))
      .then(() => { t = window.setTimeout(() => window.print(), 150) })
    return () => { clearTimeout(t); removeEventListener('afterprint', weg) }
  }, [drucken])

  // Tastatur: nur außerhalb von Eingabefeldern und Dialogen.
  const taste = useRef<(e: KeyboardEvent) => void>(() => {})
  taste.current = e => {
    if ((e.target as Element).closest?.('input,textarea,dialog')) return
    const k = e.key.toLowerCase()
    if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'y')) { e.preventDefault(); store[k === 'y' || e.shiftKey ? 'vor' : 'zurueck'](satz.id, aid); return }
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const w = WERKZEUGE.find(x => x.taste.toLowerCase() === k)
    if (w) { werkzeug(w.id); return }
    if (/^[1-9]$/.test(k) && regel.zeichen[+k - 1]) { const s = regel.zeichen[+k - 1]; zeichenNehmen(s, s.plusMinus ? '–' : undefined); return }
    if (k === 'pagedown' || k === 'pageup') { e.preventDefault(); blaettern(k === 'pagedown' ? 1 : -1); return }
    if (k === 'escape') { if (gewaehlt) setAuswahl(undefined); else werkzeug('auswahl'); return }
    if (!gewaehlt) return
    if (k === 'delete' || k === 'backspace') { e.preventDefault(); loeschen(gewaehlt.id) }
    if (k === 'a' && gewaehlt.entwurf) aendern(gewaehlt.id, {})
    if (k === 'x' && gewaehlt.entwurf) loeschen(gewaehlt.id)
    const pfeil = ({ arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] } as Record<string, [number, number]>)[k]
    if (pfeil) { e.preventDefault(); const n = e.shiftKey ? 10 : 2; aendern(gewaehlt.id, verschieben(gewaehlt, pfeil[0] * n, pfeil[1] * n)) }
  }
  useEffect(() => {
    const f = (e: KeyboardEvent) => taste.current(e)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [])

  const gruppen = useMemo(() => [...new Set(regel.zeichen.map(s => s.gruppe))], [regel])
  const w = einst.werkzeug
  const seitenMarken = marken.filter(m => m.seite === seite).sort((a, b) => (a.segs[0]?.y1 ?? a.ly ?? a.striche?.[0]?.[0][1] ?? 0) - (b.segs[0]?.y1 ?? b.ly ?? b.striche?.[0]?.[0][1] ?? 0))
  const armiert = zeichenVon(satz.regel, einst.code)

  return (
    <>
      <div className={`platz ${lade ? `offen-${lade}` : ''}`}>
        <header className="platzkopf">
          <a className="rund" href={`#ordner-${satz.ordner}`} aria-label="Zurück zum Ordner" title="Zurück zum Ordner"><ArrowLeft /></a>
          <button className="rund nurklein" aria-label="Arbeiten zeigen" onClick={() => setLade(lade === 'links' ? undefined : 'links')}><Files /></button>
          <div className="platztitel"><h1>{satz.titel}</h1><span>{satz.art}, {satz.klasse}, {fertige(satz)} von {satz.arbeiten.length} fertig</span></div>
          <button className={`knopf leise ${druckbild ? 'an' : ''}`} aria-pressed={druckbild} onClick={() => { setDruckbild(!druckbild); setAuswahl(undefined) }} title="Zeigt genau, was gedruckt wird">{druckbild ? <EyeOff /> : <Eye />}<span>Druckbild</span></button>
          {import.meta.env.MODE !== 'vorschau' && <button className="knopf leise" onClick={() => { if (entwuerfe.length) store.melden(`${entwuerfe.length} offene Vorschläge werden nicht gedruckt.`); setDrucken(true) }}><Printer /><span>Drucken</span></button>}
          {arbeit.status === 'fertig'
            ? <span className="fertigmarke"><CircleCheck />Fertig</span>
            : <button className="knopf haupt" onClick={() => entwuerfe.length || fremd.length ? setAbschluss(true) : fertigstellen()}><Check /><span>Arbeit fertig</span></button>}
          <button className="rund nurklein" aria-label="Korrekturzeichen zeigen" onClick={() => setLade(lade === 'rechts' ? undefined : 'rechts')}><Stamp /></button>
          <ThemaKnopf />
        </header>

        <nav className="links" aria-label="Arbeiten">
          <div className="arbeiten">
            {satz.arbeiten.map(a => <ArbeitEintrag key={a.id} a={a} satz={satz} aktiv={a.id === aid} seite={seite} gehe={gehe} />)}
          </div>
          {LOKAL
            ? <button className="import" onClick={() => setImportieren(true)}><FileUp />Scans importieren</button>
            : <button className="import" onClick={() => store.melden('In der Demo gesperrt. Die lokale Version importiert PDF, JPEG und PNG.')}><Lock />Scans importieren</button>}
        </nav>

        <main className="mitte gitter">
          <div className="buehne" ref={buehne}>
            {passtNicht(satz.fach, satz.regel) && satz.bestaetigt !== satz.regel && !druckbild &&
              <div className="buehnenwarnung"><FachWarnung fach={satz.fach} regel={satz.regel} wechseln={eigenes} trotzdem={() => store.satzAendern(satz.id, { bestaetigt: satz.regel })} /></div>}
            <Blatt key={`${aid}-${seite}`} muster={muster} seite={seite} schrift={arbeit.schrift} name={arbeit.name} klasse={satz.klasse} regel={satz.regel}
              marken={marken} einst={einst} zoom={z} auswahl={auswahl} druckbild={druckbild} waehlen={setAuswahl} setzen={setzen} zuAuswahl={() => setEinst(e => ({ ...e, werkzeug: 'auswahl' }))} />
          </div>

          <div className="ansicht">
            <button className="rund" aria-label="Vorige Seite" title="Vorige Seite (Bild auf)" onClick={() => blaettern(-1)}><ChevronLeft /></button>
            <span>{seite + 1} / {muster.seiten.length}</span>
            <button className="rund" aria-label="Nächste Seite" title="Nächste Seite (Bild ab)" onClick={() => blaettern(1)}><ChevronRight /></button>
            <i />
            <button className="rund" aria-label="Verkleinern" onClick={() => setZoom(Math.max(.4, z / 1.2))}><ZoomOut /></button>
            <button className="prozent" title="An Breite anpassen" onClick={() => setZoom(undefined)}>{Math.round(z * 100)} %</button>
            <button className="rund" aria-label="Vergrößern" onClick={() => setZoom(Math.min(3, z * 1.2))}><ZoomIn /></button>
          </div>

          {!druckbild && <div className="leiste">
            {w !== 'auswahl' && <div className="optionen">
              {w === 'radierer' ? <>
                <div className="segment" role="radiogroup" aria-label="Radiergummi">
                  <button role="radio" aria-checked={einst.radierer === 'ganz'} onClick={() => setEinst({ ...einst, radierer: 'ganz' })}>Ganze Markierung</button>
                  <button role="radio" aria-checked={einst.radierer === 'teil'} onClick={() => setEinst({ ...einst, radierer: 'teil' })}>Nur ein Stück</button>
                </div>
                <label className="regler">Größe<input id="radius" type="range" min={5} max={32} value={einst.radius} onChange={e => setEinst({ ...einst, radius: +e.target.value })} /></label>
              </> : <>
                {w === 'zeichen' && armiert && <span className="armiert"><b>{armiert.code}{armiert.plusMinus ? einst.pm ?? '–' : ''}</b>{armiert.name}</span>}
                <div className="farben" role="radiogroup" aria-label="Farbe">{STIFTE.map(s => <button key={s.farbe} role="radio" aria-checked={einst.farbe === s.farbe} aria-label={s.name} title={s.name} style={{ background: s.farbe }} onClick={() => setEinst({ ...einst, farbe: s.farbe })} />)}</div>
                {w !== 'text' && <div className="staerken" role="radiogroup" aria-label="Strichstärke">{[1.6, 2.4, 3.8].map((s, i) => <button key={s} role="radio" aria-checked={einst.staerke === s} aria-label={['fein', 'mittel', 'kräftig'][i]} onClick={() => setEinst({ ...einst, staerke: s })}><i style={{ height: s }} /></button>)}</div>}
                {!['text', 'stift', 'haken', 'rand'].includes(w) && <button className="schalter" role="switch" aria-checked={einst.einrasten} onClick={() => setEinst({ ...einst, einrasten: !einst.einrasten })}><i />Am Wort einrasten</button>}
              </>}
            </div>}
            <div className="werkzeuge" role="toolbar" aria-label="Werkzeuge">
              {WERKZEUGE.map(x => <button key={x.id} className={x.neu ? 'trenner' : ''} aria-pressed={w === x.id} aria-label={x.name} title={`${x.name} (${x.taste})`} onClick={() => werkzeug(x.id)}>{x.icon()}</button>)}
              <button className="trenner" disabled={!verlauf?.zurueck.length} aria-label="Rückgängig" title="Rückgängig (Strg+Z)" onClick={() => store.zurueck(satz.id, aid)}><Undo2 /></button>
              <button disabled={!verlauf?.vor.length} aria-label="Wiederholen" title="Wiederholen (Strg+Y)" onClick={() => store.vor(satz.id, aid)}><Redo2 /></button>
            </div>
          </div>}
        </main>

        <aside className="rechts" aria-label="Korrekturzeichen und Auswahl">
          {gewaehlt && <Eigenschaften key={gewaehlt.id} m={gewaehlt} fach={satz.fach} aendern={p => aendern(gewaehlt.id, p)} loeschen={() => loeschen(gewaehlt.id)} zu={() => setAuswahl(undefined)} />}
          {LOKAL && !gewaehlt && <KiBereich satz={satz} arbeit={arbeit} seite={seite} />}
          {!gewaehlt && entwuerfe.length > 0 && <section className="vorschlaege">
            <h2>{entwuerfe.length} {entwuerfe.length === 1 ? 'Vorschlag' : 'Vorschläge'} offen</h2>
            <p>Gestrichelte Zeichen sind {arbeit.scan ? 'Vorschläge des Modells' : 'Beispiele'} und werden erst nach deiner Übernahme gedruckt.</p>
            <div className="reihe">
              <button className="knopf" onClick={() => { const n = entwuerfe.find(m => m.seite === seite) ?? entwuerfe[0]; setSeite(n.seite); werkzeug('auswahl'); setAuswahl(n.id) }}>Durchgehen</button>
              <button className="knopf" onClick={() => setzen(marken.map(m => m.entwurf ? { ...m, entwurf: false } : m))}>Alle übernehmen</button>
            </div>
          </section>}
          <section>
            <h2>Korrekturzeichen</h2>
            <RegelWahl regel={satz.regel} setze={regelSetzen} />
            {satz.bestaetigt === satz.regel && <FachWarnung fach={satz.fach} regel={satz.regel} bestaetigt={satz.bestaetigt} wechseln={eigenes} trotzdem={() => {}} />}
            {regel.pruefen && <p className="pruefen">{regel.pruefen}</p>}
          </section>
          <section className="zeichenliste">
            <p className="hinweis">{gewaehlt && gewaehlt.art !== 'text' && gewaehlt.art !== 'stift' ? 'Klick ändert das Zeichen der ausgewählten Markierung.' : 'Zeichen anklicken und auf ein Wort tippen, oder aufs Blatt ziehen.'}</p>
            {gruppen.map(g => <div key={g}><h3>{g}</h3><div className="zeichen">
              {regel.zeichen.map((s, i) => s.gruppe === g && (
                <div key={s.code} className={`chip ${w === 'zeichen' && einst.code === s.code ? 'an' : ''} ${s.plusMinus ? 'pm' : ''}`} title={s.hinweis}
                  draggable onDragStart={e => { e.dataTransfer.setData('text/zeichen', s.code); e.dataTransfer.effectAllowed = 'copy' }}>
                  <button aria-pressed={w === 'zeichen' && einst.code === s.code} onClick={() => zeichenNehmen(s, s.plusMinus ? '–' : undefined)}><b>{s.code}</b><span>{s.name}</span>{i < 9 && <kbd>{i + 1}</kbd>}</button>
                  {s.plusMinus && <div>{(['+', '–'] as const).map(p => <button key={p} aria-label={`${s.name} ${p === '+' ? 'gelungen' : 'mangelhaft'}`} aria-pressed={w === 'zeichen' && einst.code === s.code && einst.pm === p} onClick={() => zeichenNehmen(s, p)}>{p}</button>)}</div>}
                </div>
              ))}
            </div></div>)}
          </section>
          <section>
            <h2>Auf dieser Seite <span>{seitenMarken.length}</span></h2>
            {seitenMarken.length === 0 && <p className="hinweis">Noch keine Markierung.</p>}
            <ul className="markenliste">{seitenMarken.map(m => (
              <li key={m.id} className={m.id === auswahl ? 'an' : ''}>
                <button onClick={() => { werkzeug('auswahl'); setAuswahl(m.id) }}><b style={{ color: m.farbe === ROT ? 'var(--rot)' : m.farbe }}>{beschriftung(m) || (m.art === 'text' ? 'Abc' : '—')}</b><span>{m.art === 'text' ? m.text : nameVon(m)}</span>{m.entwurf && <em>Vorschlag</em>}</button>
                <button className="rund" aria-label={`${nameVon(m)} entfernen`} onClick={() => loeschen(m.id)}><Trash2 /></button>
              </li>
            ))}</ul>
          </section>
        </aside>
        {lade && <button className="schleier" aria-label="Seitenleiste schließen" onClick={() => setLade(undefined)} />}
      </div>

      {abschluss && <Dialog titel={`${arbeit.name} abschließen`} zu={() => setAbschluss(false)}>
        {entwuerfe.length > 0 && <p>{entwuerfe.length} {entwuerfe.length === 1 ? 'Vorschlag ist' : 'Vorschläge sind'} noch offen und {entwuerfe.length === 1 ? 'fehlt' : 'fehlen'} im Druck.</p>}
        {fremd.length > 0 && <p className="warnung klein"><AlertTriangle /><span>{fremd.length} {fremd.length === 1 ? 'Zeichen gehört' : 'Zeichen gehören'} nicht zu {FAECHER[satz.fach].name}: {[...new Set(fremd.map(beschriftung).filter(Boolean))].join(', ')}</span></p>}
        <div className="dialogfuss">
          <button className="knopf" onClick={() => setAbschluss(false)}>Weiter korrigieren</button>
          {entwuerfe.length > 0 && <button className="knopf" onClick={() => fertigstellen(marken.filter(m => !m.entwurf))}>Vorschläge verwerfen</button>}
          <button className="knopf haupt" onClick={() => fertigstellen(entwuerfe.length ? marken.map(m => ({ ...m, entwurf: false })) : marken)}>{entwuerfe.length ? 'Alle übernehmen und abschließen' : 'Trotzdem abschließen'}</button>
        </div>
      </Dialog>}
      {importieren && <ScanImport satz={satz} zu={() => setImportieren(false)} fertig={id => { setImportieren(false); gehe(id) }} />}
      {drucken && <div className="druck">{muster.seiten.map((_, i) => <Blattbild key={i} muster={muster} seite={i} schrift={arbeit.schrift} name={arbeit.name} klasse={satz.klasse} marken={marken} druck />)}</div>}
    </>
  )
}

function ArbeitEintrag({ a, satz, aktiv, seite, gehe }: { a: Arbeit; satz: Satz; aktiv: boolean; seite: number; gehe: (id: string, s?: number) => void }) {
  const m = vorlageVon(satz.fach, a), offen = a.marken.filter(x => x.entwurf).length
  return (
    <div className={`arbeit ${aktiv ? 'an' : ''}`}>
      <button onClick={() => gehe(a.id)} aria-current={aktiv}><i className={a.status} /><span>{a.name}</span><small>{a.status === 'fertig' ? 'fertig' : offen ? `${offen} offen` : a.status === 'arbeit' ? 'in Arbeit' : ''}</small></button>
      {aktiv && <div className="minis">{m.seiten.map((_, i) => (
        <button key={i} className={i === seite ? 'an' : ''} aria-label={`Seite ${i + 1}`} onClick={() => gehe(a.id, i)}>
          <Blattbild muster={m} seite={i} schrift={a.schrift} name={a.name} klasse={satz.klasse} marken={a.marken} /><small>{i + 1}</small></button>
      ))}</div>}
    </div>
  )
}

function Eigenschaften({ m, fach, aendern, loeschen, zu }: { m: Marke; fach: Satz['fach']; aendern: (p: Partial<Marke>) => void; loeschen: () => void; zu: () => void }) {
  const r = m.regel ? regelwerk(m.regel) : undefined, s = r && zeichenVon(r.id, m.code!)
  const [notiz, setNotiz] = useState(m.notiz ?? '')
  const linienhaft = m.segs.length > 0 && ['linie', 'welle', 'streichung'].includes(m.stil)
  return (
    <section className="eigenschaften">
      <header>{beschriftung(m) && <b style={{ color: m.farbe === ROT ? 'var(--rot)' : m.farbe }}>{beschriftung(m)}</b>}<h2>{nameVon(m)}</h2><button className="rund" aria-label="Auswahl aufheben" onClick={zu}><X /></button></header>
      {r && r.fach !== fach && <p className="warntext">Zeichen aus {FAECHER[r.fach].name}</p>}
      {s?.hinweis && <p className="hinweis">{s.hinweis}</p>}
      {m.entwurf && <div className="reihe"><button className="knopf haupt" onClick={() => aendern({})}><Check />Übernehmen</button><button className="knopf" onClick={loeschen}><X />Verwerfen</button></div>}
      {m.art === 'text' && <p className="hinweis">Ziehen verschiebt das Feld, Doppelklick öffnet den Text, der Griff rechts ändert die Breite.</p>}
      <div className="reihe">
        {linienhaft && <div className="segment" role="radiogroup" aria-label="Linienart">{(['linie', 'welle', 'streichung'] as Stil[]).map(x => <button key={x} role="radio" aria-checked={m.stil === x} onClick={() => {
          const dy = (x === 'streichung' ? -14 : 0) - (m.stil === 'streichung' ? -14 : 0)
          aendern({ stil: x, segs: m.segs.map(q => ({ ...q, y1: q.y1 + dy, y2: q.y2 + dy })) })
        }}>{STILNAME[x]}</button>)}</div>}
        <div className="farben" role="radiogroup" aria-label="Farbe">{STIFTE.map(f => <button key={f.farbe} role="radio" aria-checked={m.farbe === f.farbe} aria-label={f.name} style={{ background: f.farbe }} onClick={() => aendern({ farbe: f.farbe })} />)}</div>
      </div>
      {s?.plusMinus && <div className="segment" role="radiogroup" aria-label="Wertung der Stelle">{(['+', '–'] as const).map(p => <button key={p} role="radio" aria-checked={m.pm === p} onClick={() => aendern({ pm: p })}>{m.code}{p}</button>)}</div>}
      {r?.wiederholung && m.lx !== undefined && !s?.plusMinus && <button className="schalter" role="switch" aria-checked={!!m.wdh} onClick={() => aendern({ wdh: !m.wdh })}><i />Wiederholungsfehler ({r.wiederholung})</button>}
      {m.art === 'zeichen' && <>
        <label className="feld"><span>Notiz oder Lösung</span><textarea id="notiz" rows={2} value={notiz} onChange={e => setNotiz(e.target.value)} onBlur={() => { if (notiz !== (m.notiz ?? '')) aendern({ notiz, entwurf: m.entwurf }) }} /></label>
        <button className="schalter" role="switch" aria-checked={!!m.notizDrucken} disabled={!notiz} onClick={() => aendern({ notiz, notizDrucken: !m.notizDrucken })}><i />Notiz am Rand mitdrucken</button>
      </>}
      <button className="knopf" onClick={loeschen}><Trash2 />Entfernen</button>
    </section>
  )
}
