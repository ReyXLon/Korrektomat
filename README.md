Korrektomat 

ist eine Desktop App, die mithilfe lokaler KI Modelle (LLMS wie Qwen4 35B, Muse Glimmer 1.5 30B, Gemma 4 31B, und Mistral 5 Nano), farbige Korrekturen über Originalklausuren als bearbeitbares Overlay einfügt und als PDF exportieren lässt, um Lehrkräften bei Erst-Korrekturen und späterer Bewertungen Arbeit abzunehmen.


## Demo

Geplante Adresse: https://reyxlon.github.io/Korrektomat/

Die Demo ist eine statische Seite mit erfundenen Schülertexten. Sie nimmt keine Dateien an und sendet nichts. Änderungen bleiben im Browser (localStorage). Noten und Punkte gehören nicht zum Umfang.

```
npm ci
npm run dev        # lokal starten
npm run typecheck
npm test
npm run build      # statische Seite in dist/
```

Beim Push auf `main` veröffentlicht `.github/workflows/pages.yml` die Seite. Einmalig nötig: Settings, Pages, Source „GitHub Actions“.

### Aufbau

| Datei | Inhalt |
| --- | --- |
| `src/regeln.ts` | Korrekturzeichen je Fach und Bundesland als feste Regeln, jeweils mit Quelle |
| `src/geometrie.ts` | Geometrie: Wortpositionen, Einrasten, Verschieben, Radieren |
| `src/muster.ts` | Erfundene Schülertexte mit Beispielvorschlägen |
| `src/Blatt.tsx` | Zeichenfläche mit allen Werkzeugen |
| `src/Arbeitsplatz.tsx` | Korrektur-Arbeitsplatz |
| `src/store.ts` | Ordner, Klassensätze, Rückgängig, Ablage im Browser |

### Offene Prüfpunkte bei den Korrekturzeichen

- Hamburg Deutsch (2014) und Englisch (2018) stammen aus älteren Fassungen der Abiturrichtlinie. Die Anlagen von 2021 waren nicht abrufbar und müssen abgeglichen werden.
- Für die übrigen Fächer gelten vorerst die Zeichen aus NRW.
- Das Symbol für „ungenau“ ist in den NRW-Quellen nur als Bild hinterlegt. `~` ist eine Annahme.
