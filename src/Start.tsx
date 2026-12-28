import { ArrowRight } from 'lucide-react'
import { Blattbild } from './Blattbild'
import { musterFuer } from './muster'
import { LOKAL, vorschlaege } from './store'
import { Logo, ThemaKnopf } from './teile'

const blatt = (fach: 'en' | 'de' | 'ma', regel: string, schrift: number) => ({
  muster: musterFuer(fach, 0), seite: 0, schrift,
  marken: vorschlaege(fach, 0, schrift, regel, 99).map((m, i) => ({ ...m, notizDrucken: fach === 'en' && i === 0 })),
})
export function Start() {
  return (
    <div className="gitter start">
      <header className="kopf"><Logo /><ThemaKnopf /></header>
      <main>
        <h1>Korrektomat</h1>
        <p>Klassensätze ordnen, Korrekturzeichen setzen, Rückgabe drucken. Jede rote Linie bleibt in deiner Hand.</p>
        <a className="knopf haupt gross" href="#faecher">Start <ArrowRight /></a>
      </main>
      <div className="faecher-blaetter" aria-hidden>
        <div><Blattbild {...blatt('de', 'de-hh', 1)} name="Arbeit 04" klasse="S1" /></div>
        <div><Blattbild {...blatt('ma', 'ma-nrw', 2)} name="Arbeit 11" klasse="8a" /></div>
        <div><Blattbild {...blatt('en', 'en-hh', 0)} name="Arbeit 01" klasse="9b" /></div>
      </div>
      <small className="fuss">{LOKAL ? 'Lokale Testversion. Scans und Korrekturen bleiben unverschlüsselt in diesem Browser. Bitte nur erfundene Texte verwenden.' : 'Demo mit erfundenen Texten. Es werden keine Dateien angenommen.'}</small>
    </div>
  )
}
