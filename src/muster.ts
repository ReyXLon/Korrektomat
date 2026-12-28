import type { Fach } from './regeln'
import type { ScanSeite } from './scan'

/** Erfundene Schülertexte mit eingebauten Fehlern. `v`: Vorschläge als [Seite, Textstelle, Code je Regelwerk, private Notiz]. */
export interface Muster {
  papier: 'linien' | 'karo'
  aufgabe: string
  seiten: string[]
  v: [number, string, Record<string, string>, string][]
  /** Echte Seitenbilder statt eines erfundenen Texts. */
  scan?: ScanSeite[]
}

export const MUSTER: Record<Fach, Muster[]> = {
  en: [
    {
      papier: 'linien', aufgabe: 'Write a letter about your last trip.',
      seiten: [
        `Dear Grandma,\nyesterday I recieved your letter and I was very happy about it. Last week our class has gone to the sea by train. The weather was sunny but the wind was cold.\nMy friend Tom had forgot his jacket, so I gave him my pullover. We eat fish and chips near the harbour and watched the boats.\nIn the evening we became ice cream from our teacher. That was the best part of the day.`,
        `The next morning Tom was ill. He have gone home with his mother. I was sad because we wanted to visit the lighthouse together.\nIn the museum I saw a model of an old ship. It was more bigger than our classroom and very beautiful.\nI hope I can visit you soon. Please write back!\nLove, Mia`,
      ],
      v: [
        [0, 'recieved', { 'en-hh': 'sp', 'en-nrw': 'R' }, 'received'],
        [0, 'has gone', { 'en-hh': 't', 'en-nrw': 'T' }, 'went (last week)'],
        [0, 'eat', { 'en-hh': 't', 'en-nrw': 'T' }, 'ate'],
        [0, 'became', { 'en-hh': 'voc', 'en-nrw': 'W' }, 'got'],
        [1, 'have', { 'en-hh': 'gr', 'en-nrw': 'Kongr' }, 'has: Die Zeitform bleibt, nur die Kongruenz ist falsch.'],
        [1, 'more bigger', { 'en-hh': 'gr', 'en-nrw': 'G' }, 'bigger'],
      ],
    },
    {
      papier: 'linien', aufgabe: 'Should mobile phones be allowed at school?',
      seiten: [
        `In my opinion mobile phones should be allowed at school, but only in the breaks.\nOn the one hand they are usefull when you want to look up a word. You can also call your parents if something happend.\nOn the other hand many pupils plays games in the lessons. Then they don't listen and the teacher get angry.\nI think a clear rule is better then a ban. Everybody must learn to use a phone in a responsible way.`,
      ],
      v: [
        [0, 'usefull', { 'en-hh': 'sp', 'en-nrw': 'R' }, 'useful'],
        [0, 'happend', { 'en-hh': 'sp', 'en-nrw': 'R' }, 'happened'],
        [0, 'plays', { 'en-hh': 'gr', 'en-nrw': 'Kongr' }, 'play'],
        [0, 'get', { 'en-hh': 'gr', 'en-nrw': 'Kongr' }, 'gets'],
      ],
    },
  ],
  de: [
    {
      papier: 'linien', aufgabe: 'Interpretiere die Kurzgeschichte „Das Fenster“.',
      seiten: [
        `In der Kurzgeschichte „Das Fenster“ geht es um eine alte Frau, die jeden Abend auf ihren Sohn wartet.\nGleich am Anfang wird deutlich das sie sehr einsam ist. Sie sitzt am Fenster und zählte die Autos. Der Autor benutzt kurze Sätze, wodurch die Stille betont wird.\nDas Licht im Treppenhaus ist ein Symbol für die Hoffnung. Wenn es angeht, denkt die Frau, ihr Sohn kommt nachhause, aber dass ist nie der Fall.`,
        `Am Ende schließt sie die Vorhänge. Das ist irgendwie krass, weil sie damit die Hoffnung aufgibt.\nDer Erzähler bleibt dabei ganz sachlich und nennt keine Gefühle. Gerade dadurch wirkt der Schluß traurig.\nZusammenfassend kann man sagen, dass die Geschichte das Thema Einsamkeit behandelt und die Leser zum nachdenken bringt.`,
      ],
      v: [
        [0, 'deutlich das', { 'de-hh': 'Z', 'de-nrw': 'Z' }, 'deutlich, dass'],
        [0, 'zählte', { 'de-hh': 'Gr', 'de-nrw': 'T' }, 'zählt (Präsens)'],
        [0, 'dass ist', { 'de-hh': 'R', 'de-nrw': 'R' }, 'das ist'],
        [1, 'irgendwie krass', { 'de-hh': 'A–', 'de-nrw': 'A' }, 'Umgangssprache'],
        [1, 'Schluß', { 'de-hh': 'R', 'de-nrw': 'R' }, 'Schluss'],
        [1, 'nachdenken', { 'de-hh': 'R', 'de-nrw': 'R' }, 'Nachdenken'],
      ],
    },
    {
      papier: 'linien', aufgabe: 'Erörtere: Soll der Unterricht später beginnen?',
      seiten: [
        `Viele Schüler sind morgens müde. Deshalb wird darüber diskutiert, ob der Unterricht später beginnen soll.\nEin Argument dafür ist, das Jugendliche abends später einschlafen. Sie können sich in der ersten Stunde kaum konzentriren.\nDagegen spricht, dass der Nachmittag kürzer wird. Wegen dem späten Schulschluss bleibt weniger Zeit für den Sport.\nIch bin der Meinung, dass ein Beginn um neun Uhr ein guter Kompromiss wäre.`,
      ],
      v: [
        [0, 'das Jugendliche', { 'de-hh': 'R', 'de-nrw': 'R' }, 'dass'],
        [0, 'konzentriren', { 'de-hh': 'R', 'de-nrw': 'R' }, 'konzentrieren'],
        [0, 'Wegen dem', { 'de-hh': 'Gr', 'de-nrw': 'G' }, 'Wegen des'],
      ],
    },
  ],
  fr: [{
    papier: 'linien', aufgabe: 'Raconte ton week-end.',
    seiten: [
      `Samedi, je suis allé au marché avec ma mère. Nous avons acheté des pommes et une fromage.\nAprès, j'ai visité mon ami Paul. Il habite dans une petit maison à côté de la gare.\nLe soir, nous avons regardé un film. Il était très drole.\nDimanche, il a plu et je suis resté à la maison. J'ai fait mes devoirs et j'ai lit un livre.`,
    ],
    v: [
      [0, 'une fromage', { 'fr-nrw': 'Gen' }, 'un fromage'],
      [0, 'visité', { 'fr-nrw': 'W' }, 'rendu visite à (Personen)'],
      [0, 'petit', { 'fr-nrw': 'Acc' }, 'petite'],
      [0, 'drole', { 'fr-nrw': 'R' }, 'drôle'],
      [0, 'lit', { 'fr-nrw': 'G' }, 'lu'],
    ],
  }],
  es: [{
    papier: 'linien', aufgabe: 'Describe tu barrio.',
    seiten: [
      `Vivo en un barrio tranquilo cerca del río. Mi calle es muy bonito y hay muchos árboles.\nEn la plaza están una panadería y un cine. Los sábados voy a la mercado con mi padre.\nAyer compramos naranjas y hablo con la vecina. Ella es de Sevilla y cuenta historias divertidas.\nMe gusta mi barrio porque la gente es simpatica.`,
    ],
    v: [
      [0, 'bonito', { 'es-nrw': 'Bez' }, 'bonita'],
      [0, 'están', { 'es-nrw': 'W' }, 'hay'],
      [0, 'a la mercado', { 'es-nrw': 'Bez' }, 'al mercado'],
      [0, 'hablo', { 'es-nrw': 'T' }, 'hablamos / hablé'],
      [0, 'simpatica', { 'es-nrw': 'R' }, 'simpática'],
    ],
  }],
  la: [{
    papier: 'linien', aufgabe: 'Übersetze: Marcus amicum in foro exspectat. Servi, a domino vocati, celeriter venerunt.',
    seiten: [
      `Marcus wartet auf dem Marktplatz auf die Freunde.\nDie Sklaven, die den Herrn gerufen hatten, kamen langsam.`,
    ],
    v: [
      [0, 'die Freunde', { 'la-nrw': 'N' }, 'amicum: Singular'],
      [0, 'die den Herrn gerufen hatten', { 'la-nrw': 'GV' }, 'vocati: Passiv, „vom Herrn gerufen“'],
      [0, 'langsam', { 'la-nrw': 'Vok' }, 'celeriter: schnell'],
    ],
  }],
  ma: [{
    papier: 'karo', aufgabe: 'Löse die Gleichungen und berechne den Flächeninhalt.',
    seiten: [
      `Aufgabe 1\n3x + 5 = 20\n3x = 25\nx = 25 : 3\n\nAufgabe 2\n2(x – 4) = 10\n2x – 4 = 10\n2x = 14\nx = 7\n\nAufgabe 3\nA = 6 cm · 4 cm\nA = 24 cm`,
      `Aufgabe 4\n–3 · (–4) = –12\n\nAufgabe 5\nEin Dreieck hat die Winkel 50° und 60°.\nDer dritte Winkel ist 70°.\n\nAufgabe 6\n15 % von 80 = 12`,
    ],
    v: [
      [0, '25', { 'ma-nrw': 'Uf' }, '20 – 5 = 15'],
      [0, '2x – 4', { 'ma-nrw': 'Uf' }, '2x – 8: Klammer vollständig ausmultiplizieren'],
      [0, '24 cm', { 'ma-nrw': 'Ef' }, 'cm²'],
      [1, '–12', { 'ma-nrw': 'Vz' }, '+12'],
      [1, 'Der dritte Winkel ist 70°.', { 'ma-nrw': 'Bg' }, 'Ergebnis stimmt, Begründung fehlt'],
    ],
  }],
  ph: [{
    papier: 'karo', aufgabe: 'Berechne die Geschwindigkeit und erkläre den Versuch.',
    seiten: [
      `Gegeben: s = 150 m, t = 12 s\nGesucht: v\n\nv = s : t\nv = 150 m : 12 s\nv = 12,5 m\n\nDer Wagen fährt gleichförmig, weil die Kraft immer größer wird.\nWenn man die Masse verdoppelt, wird das Gewicht auch doppelt so schwer.`,
    ],
    v: [
      [0, '12,5 m', { 'ph-nrw': '–' }, 'Einheit m/s'],
      [0, 'weil die Kraft immer größer wird.', { 'ph-nrw': '+' }, 'Gleichförmig: Die Gesamtkraft ist null.'],
      [0, 'doppelt so schwer.', { 'ph-nrw': 'FSpr' }, 'Gewichtskraft verdoppelt sich'],
    ],
  }],
  ch: [{
    papier: 'karo', aufgabe: 'Beschreibe die Verbrennung von Magnesium.',
    seiten: [
      `Magnesium verbrennt mit einer hellen Flamme. Dabei reagiert es mit Stickstoff aus der Luft zu Magnesiumoxid.\n\n2 Mg + O₂ → 2 MgO\n\nDie Reaktion ist endotherm, weil viel Wärme frei wird.\nDas weiße Pulver ist leichter als das Magnesium vorher.`,
    ],
    v: [
      [0, 'Stickstoff', { 'ch-nrw': 'Sa' }, 'Sauerstoff'],
      [0, 'endotherm', { 'ch-nrw': 'Fa' }, 'exotherm'],
      [0, 'leichter', { 'ch-nrw': 'Sa' }, 'Schwerer: Sauerstoff wird gebunden.'],
    ],
  }],
  allg: [{
    papier: 'linien', aufgabe: 'Erkläre, warum Städte im Mittelalter oft an Flüssen entstanden.',
    seiten: [
      `Im Mittelalter entstanden viele Städte an Flüssen. Der Fluß war wichtig für den Handel, weil Waren mit Schiffen transportiert wurde.\nAußerdem brauchten die Menschen Wasser zum Kochen und für die Mühlen.\nEin weiterer Grund war der Schutz. Der Fluss war wie eine Mauer und Feinde konnten nicht so leicht angreifen.\nDie Leute hatten es da schon ganz gut.`,
    ],
    v: [
      [0, 'Fluß', { 'allg-nrw': 'R' }, 'Fluss'],
      [0, 'wurde.', { 'allg-nrw': 'N' }, 'wurden'],
      [0, 'ganz gut.', { 'allg-nrw': 'A' }, 'Umgangssprachlich und ungenau'],
    ],
  }],
}
/** Inhalt einer Arbeit: importierter Scan oder Mustertext. */
export const vorlageVon = (f: Fach, a: { muster: number; vorlage?: Muster }) => a.vorlage ?? musterFuer(f, a.muster)
export const musterFuer = (f: Fach, i: number) => MUSTER[f][i % MUSTER[f].length]
