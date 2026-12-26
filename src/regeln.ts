/**
 * Korrekturzeichen als feste Regeln, je Fach und Regelwerk.
 * Jedes Zeichen stammt aus der unter `url` verlinkten Quelle. Nichts frei ergänzen:
 * Neue Zeichen brauchen eine Quelle. Allgemeine Werkzeuge (Haken, Linie …) liegen in der Werkzeugleiste.
 */
export type Fach = 'de' | 'en' | 'fr' | 'es' | 'la' | 'ma' | 'ph' | 'ch' | 'allg'
export type Stil = 'linie' | 'welle' | 'streichung' | 'klammer' | 'einfuegung' | 'rand' | 'ohne'

export interface Zeichen {
  code: string
  name: string
  gruppe: string
  stil: Stil
  /** Wird mit + (gelungen) oder – (mangelhaft) gesetzt. */
  plusMinus?: boolean
  hinweis?: string
}

export interface Regelwerk {
  id: string
  fach: Fach
  land: string
  stand: string
  quelle: string
  url: string
  /** Kürzel, mit dem ein Wiederholungsfehler markiert wird. */
  wiederholung?: string
  /** true: das Kürzel ersetzt das Zeichen, sonst wird es angehängt („R s.o.“). */
  wiederholungErsetzt?: boolean
  pruefen?: string
  zeichen: Zeichen[]
}

export const FAECHER: Record<Fach, { name: string; kurz: string; farbe: string }> = {
  de: { name: 'Deutsch', kurz: 'Deutsch', farbe: '#d9574a' },
  en: { name: 'Englisch', kurz: 'Englisch', farbe: '#4d7fd6' },
  fr: { name: 'Französisch', kurz: 'Franz.', farbe: '#8d6bd1' },
  es: { name: 'Spanisch', kurz: 'Spanisch', farbe: '#dc8a2e' },
  la: { name: 'Latein', kurz: 'Latein', farbe: '#a5744c' },
  ma: { name: 'Mathematik', kurz: 'Mathe', farbe: '#2f9c8f' },
  ph: { name: 'Physik', kurz: 'Physik', farbe: '#5b6fa8' },
  ch: { name: 'Chemie', kurz: 'Chemie', farbe: '#6a9a3d' },
  allg: { name: 'Anderes Fach', kurz: 'Andere', farbe: '#7b858c' },
}
export const FACH_IDS = Object.keys(FAECHER) as Fach[]

const z = (gruppe: string, stil: Stil, code: string, name: string, extra: Partial<Zeichen> = {}): Zeichen =>
  ({ code, name, gruppe, stil, ...extra })

const NRW = 'https://standardsicherung.schulministerium.nrw.de/cms/zentralabitur-wbk/faecher/getfile.php?file='
const S = 'Sprache', I = 'Inhalt', B = 'Bearbeitung', D = 'Darstellung'

/** NRW: gilt für alle Klausuren mit deutschsprachigen Texten. */
const nrwAllgemein: Zeichen[] = [
  z(S, 'linie', 'R', 'Rechtschreibung'),
  z(S, 'linie', 'Z', 'Zeichensetzung'),
  z(S, 'linie', 'G', 'Grammatik', { hinweis: 'Ohne nähere Angabe auch Syntax' }),
  z(S, 'linie', 'T', 'Tempus'),
  z(S, 'linie', 'M', 'Modus'),
  z(S, 'linie', 'N', 'Numerus'),
  z(S, 'linie', 'Sb', 'Satzbau'),
  z(S, 'linie', 'St', 'Wortstellung'),
  z(S, 'linie', 'Bz', 'Bezug'),
  z(S, 'linie', 'W', 'Wortschatz'),
  z(S, 'welle', 'A', 'Ausdruck', { hinweis: 'Auch unpassende Stilebene' }),
  z(S, 'linie', 'FS', 'Fachsprache', { hinweis: 'Fehlend oder falsch' }),
  z(I, 'ohne', '✓', 'richtig'),
  z(I, 'linie', 'f', 'falsch'),
  z(I, 'linie', '( )', 'folgerichtig', { hinweis: 'Richtige Lösung auf Grundlage einer fehlerhaften Annahme' }),
  z(I, 'welle', '~', 'ungenau', { hinweis: 'Das Symbol ist in der Quelle als Bild hinterlegt, bitte bestätigen' }),
  z(B, 'klammer', '[—]', 'Streichung', { hinweis: 'Überflüssiges Wort oder Passage' }),
  z(B, 'einfuegung', 'Γ', 'Auslassung'),
  z(B, 'linie', 'Wdh', 'Wiederholung', { hinweis: 'Wenn vermeidbar' }),
]

const nrwInhaltFremdsprache: Zeichen[] = [
  z(I, 'rand', 'Inh', 'Inhalt', { plusMinus: true }),
  z(I, 'rand', 'Log', 'Logik', { plusMinus: true }),
  z(I, 'rand', 'Rel', 'Relevanz', { plusMinus: true }),
  z(D, 'rand', 'KT', 'Kommunikative Textgestaltung', { plusMinus: true }),
  z(D, 'rand', 'AV', 'Ausdrucksvermögen', { plusMinus: true, hinweis: 'Verfügbarkeit sprachlicher Mittel' }),
  z(B, 'klammer', '(…)', 'Streichung'),
  z(B, 'einfuegung', '√', 'Einfügung'),
]

const nrw = (id: string, fach: Fach, datei: string, quelle: string, zeichen: Zeichen[]): Regelwerk => ({
  id, fach, land: 'NRW', stand: 'ohne Datum', quelle, url: NRW + datei, wiederholung: 's.o.', zeichen,
})

export const REGELWERKE: Regelwerk[] = [
  {
    id: 'de-hh', fach: 'de', land: 'Hamburg', stand: '2014',
    quelle: 'Abiturrichtlinie Hamburg, Anlage Deutsch, 4.5.2',
    url: 'https://epub.sub.uni-hamburg.de/epub/volltexte/2014/27170/pdf/ar_deutsch.pdf',
    pruefen: 'Es gibt eine Fassung von 2021. Sie war nicht abrufbar, bitte abgleichen.',
    zeichen: [
      z(S, 'linie', 'R', 'Rechtschreibung'),
      z(S, 'linie', 'Z', 'Zeichensetzung'),
      z(S, 'linie', 'Gr', 'Grammatik', { hinweis: 'Zum Beispiel im Satzbau' }),
      z(S, 'linie', 'W', 'Wortfehler'),
      z(S, 'linie', 'Fsp', 'Fachsprache', { hinweis: 'Mangelhafte Verwendung fachlicher Terminologie' }),
      z(I, 'linie', 'f', 'falsch', { hinweis: 'Sachlich oder inhaltlich' }),
      z(I, 'welle', 'ug', 'ungenau'),
      z(I, 'linie', 'Zh', 'falscher Zusammenhang'),
      z(I, 'linie', 'Log', 'Argumentationslogik', { hinweis: 'Verstoß gegen die Argumentationslogik' }),
      z(I, 'rand', 'Th', 'Thema nicht beachtet', { hinweis: 'Thema oder Aufgabenstellung' }),
      z(I, 'linie', 'Wdh', 'Wiederholung'),
      z(D, 'welle', 'A', 'Ausdruck', { plusMinus: true }),
      z(D, 'rand', 'St', 'Stil', { plusMinus: true }),
      z(B, 'linie', 'ul', 'unleserlich'),
    ],
  },
  { ...nrw('de-nrw', 'de', '', 'Hinweise zur Korrektur von Klausuren, Deutsch', nrwAllgemein),
    url: 'https://www.standardsicherung.schulministerium.nrw.de/cms/zentralabitur-gost/faecher/getfile.php?file=3734' },
  {
    id: 'en-hh', fach: 'en', land: 'Hamburg', stand: '2018',
    quelle: 'Abiturrichtlinie Hamburg, Anlage Englisch, 4.4.4',
    url: 'https://epub.sub.uni-hamburg.de/epub/volltexte/2018/82855/pdf/englisch_arl_2018.pdf',
    wiederholung: 's.a.', wiederholungErsetzt: true,
    pruefen: 'Es gibt eine Fassung von 2021. Sie war nicht abrufbar, bitte abgleichen.',
    zeichen: [
      z(S, 'linie', 'sp', 'Rechtschreibung', { hinweis: 'Wort im Kontext eindeutig erkennbar' }),
      z(S, 'linie', 'gr', 'Grammatik und Syntax'),
      z(S, 'linie', 't', 'Tempus'),
      z(S, 'linie', 'voc', 'Wortschatz'),
      z(S, 'linie', 'punc', 'Zeichensetzung', { hinweis: 'Nur wenn grob sinnentstellend' }),
      z(S, 'welle', 'ex', 'Ausdruck'),
      z(S, 'linie', 'slip', 'Flüchtigkeitsfehler', { hinweis: 'Zum Beispiel fehlender Buchstabe in „and“ oder „they“' }),
    ],
  },
  nrw('en-nrw', 'en', '3301', 'Korrekturhinweise Englisch', [
    z(S, 'linie', 'R', 'Rechtschreibung', { hinweis: 'Auch Apostroph- und Homophonfehler' }),
    z(S, 'linie', 'Z', 'Zeichensetzung'),
    z(S, 'linie', 'G', 'Grammatik'),
    z(S, 'linie', 'T', 'Tempus'),
    z(S, 'linie', 'Kongr', 'Kongruenz'),
    z(S, 'linie', 'Pron', 'Pronomen'),
    z(S, 'linie', 'Bz', 'Beziehung'),
    z(S, 'linie', 'Sb', 'Satzbau'),
    z(S, 'linie', 'St', 'Wortstellung'),
    z(S, 'linie', 'W', 'Wortschatz'),
    z(S, 'linie', 'Präp', 'Präposition'),
    z(S, 'linie', 'Konj', 'Konjunktion'),
    z(S, 'welle', 'A', 'Ausdruck'),
    ...nrwInhaltFremdsprache,
  ]),
  nrw('fr-nrw', 'fr', '3309', 'Korrekturhinweise Französisch', [
    z(S, 'linie', 'R', 'Rechtschreibung'),
    z(S, 'linie', 'Z', 'Zeichensetzung'),
    z(S, 'linie', 'G', 'Grammatik'),
    z(S, 'linie', 'T', 'Tempus'),
    z(S, 'linie', 'Acc', 'Angleichung', { hinweis: 'Accord' }),
    z(S, 'linie', 'Det', 'Begleiter', { hinweis: 'Determinant' }),
    z(S, 'linie', 'Pron', 'Pronomen'),
    z(S, 'linie', 'Bz', 'Bezug'),
    z(S, 'linie', 'Sb', 'Satzbau'),
    z(S, 'linie', 'St', 'Wortstellung'),
    z(S, 'linie', 'M', 'Modus'),
    z(S, 'linie', 'W', 'Wortschatz'),
    z(S, 'linie', 'L', 'Wortfehler', { hinweis: 'Lexikalisch' }),
    z(S, 'linie', 'Präp', 'Präposition'),
    z(S, 'linie', 'Konj', 'Konjunktion'),
    z(S, 'welle', 'A', 'Ausdruck'),
    z(S, 'linie', 'Gen', 'Genus'),
    ...nrwInhaltFremdsprache,
  ]),
  nrw('es-nrw', 'es', '3316', 'Korrekturhinweise Spanisch', [
    z(S, 'linie', 'R', 'Rechtschreibung'),
    z(S, 'linie', 'Z', 'Zeichensetzung'),
    z(S, 'linie', 'G', 'Grammatik'),
    z(S, 'linie', 'T', 'Tempus'),
    z(S, 'linie', 'Mod', 'Modus'),
    z(S, 'linie', 'F', 'Form'),
    z(S, 'linie', 'Bez', 'Bezug, Konkordanz'),
    z(S, 'linie', 'Pron', 'Pronomen'),
    z(S, 'linie', 'Sb', 'Satzbau'),
    z(S, 'linie', 'W', 'Wortschatz'),
    z(S, 'linie', 'Präp', 'Präposition'),
    z(S, 'linie', 'Konj', 'Konjunktion'),
    z(S, 'welle', 'A', 'Ausdruck'),
    ...nrwInhaltFremdsprache,
  ]),
  { ...nrw('la-nrw', 'la', '', 'Korrekturzeichen Lateinisch', [
      z('Übersetzung', 'linie', 'Vok', 'Vokabel'),
      z('Übersetzung', 'linie', 'Vb', 'Vokabelbedeutung'),
      z('Übersetzung', 'linie', 'C', 'Kasus'),
      z('Übersetzung', 'linie', 'Gen', 'Genus'),
      z('Übersetzung', 'linie', 'GV', 'Genus verbi'),
      z('Übersetzung', 'linie', 'K', 'Konstruktion'),
      z('Übersetzung', 'linie', 'Komp', 'Komparation'),
      z('Übersetzung', 'linie', 'VSt', 'Verbalstamm'),
      z('Übersetzung', 'linie', 'ZV', 'Zeitverhältnis'),
      z('Übersetzung', 'welle', 'S', 'Sinnerfassung misslungen'),
      ...nrwAllgemein,
    ]),
    url: 'https://www.standardsicherung.schulministerium.nrw.de/system/files/media/document/file/korrekturzeichen_lateinisch_wbk_0.pdf' },
  nrw('ma-nrw', 'ma', '2173', 'Korrekturzeichen Mathematik', [
    z('Mathematik', 'linie', 'Rf', 'Rechenfehler'),
    z('Mathematik', 'linie', 'Af', 'falscher Ansatz'),
    z('Mathematik', 'linie', 'Vz', 'Vorzeichenfehler'),
    z('Mathematik', 'linie', 'Uf', 'fehlerhafte Umformung'),
    z('Mathematik', 'linie', 'Bg', 'Begründung', { hinweis: 'Fehlend, falsch oder unvollständig' }),
    z('Mathematik', 'linie', 'Ef', 'Einheit', { hinweis: 'Fehlend oder falsch' }),
    z('Mathematik', 'linie', 'Sa', 'sachlicher Fehler'),
    ...nrwAllgemein,
  ]),
  nrw('ph-nrw', 'ph', '2361', 'Korrekturzeichen Physik', [
    z('Physik', 'linie', '–', 'leichter Fehler', { hinweis: 'Zum Beispiel Rechenfehler bei Zahlenwerten' }),
    z('Physik', 'linie', '|', 'normaler Fehler', { hinweis: 'Zum Beispiel falsch umgestellte Gleichung' }),
    z('Physik', 'linie', '+', 'schwerer Fehler', { hinweis: 'Deutliches physikalisches Fehlverständnis' }),
    z('Physik', 'linie', 'FSpr', 'Fachsprache'),
    z('Physik', 'rand', 'Th', 'Themenbezug fehlt'),
    ...nrwAllgemein,
  ]),
  nrw('ch-nrw', 'ch', '2360', 'Korrekturzeichen Chemie', [
    z('Chemie', 'linie', 'Sa', 'falsche Sachaussage', { hinweis: 'Auch Material unzureichend genutzt oder falsch zitiert' }),
    z('Chemie', 'linie', 'D', 'falscher Zusammenhang', { hinweis: 'Falsche Schlussfolgerung, lückenhafte Begründung, Widerspruch' }),
    z('Chemie', 'linie', 'Fa', 'falscher Fachausdruck'),
    z('Chemie', 'rand', 'Th', 'Themenbezug fehlt'),
    z('Chemie', 'linie', 'Rf', 'Rechenfehler'),
    z('Chemie', 'linie', 'Vz', 'Vorzeichenfehler'),
    ...nrwAllgemein,
  ]),
  nrw('allg-nrw', 'allg', '2167', 'Korrekturzeichen für deutschsprachige Klausuren', nrwAllgemein),
]

export const regelwerk = (id: string) => REGELWERKE.find(r => r.id === id)!
export const regelwerkeFuer = (f: Fach) => REGELWERKE.filter(r => r.fach === f)
export const standardRegelwerk = (f: Fach) => regelwerkeFuer(f)[0]
export const zeichenVon = (id: string, code: string) => regelwerk(id)?.zeichen.find(s => s.code === code)
/** Kern der Fachwarnung: Zeichen eines anderen Fachs als dem der Arbeit. */
export const passtNicht = (arbeitFach: Fach, regelId: string) => regelwerk(regelId).fach !== arbeitFach

export function kuerzel(regelId: string, code: string, opt: { wdh?: boolean; pm?: '+' | '–' } = {}) {
  const r = regelwerk(regelId)
  const basis = code + (opt.pm ?? '')
  if (!opt.wdh || !r.wiederholung) return basis
  return r.wiederholungErsetzt ? r.wiederholung : `${basis} ${r.wiederholung}`
}
