# Korrektomat
Korrektomat ist eine Desktop App, die später als Webapp verfügbar gemacht, mithilfe lokaler KI Modelle (LLMS wie Qwen4, Muse Glimmer 1.5, oder Ministral 3 14B / Devstral Small 2 24B), farbige Korrekturen über Originalklausuren als bearbeitbares Overlay einfügt, um Lehrkräften bei Korrektur und späterer Bewertung Zeit und Energie zu sparen.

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

## Lokale Version mit KI

Nimmt PDF, JPEG und PNG an, lässt sie von einem Modell auf diesem Rechner lesen und schlägt Korrekturzeichen vor. Ein Vorschlag wird erst nach der Übernahme gedruckt. Nötig sind Node.js ab Version 22.13 und ein laufender Basalt-Server auf `127.0.0.1:8080` mit `"vision": "dynamic"`.

Unter Windows startet `Korrektomat starten.cmd` die App, sonst:

```
npm ci
npm run lokal      # http://127.0.0.1:4173
```

Ein anderer Server mit OpenAI-kompatibler Schnittstelle lässt sich über die Umgebungsvariable `KORREKTOMAT_KI` angeben. Scans und Korrekturen liegen unverschlüsselt im Browserprofil. Deshalb vorerst nur erfundene Texte verwenden. Die öffentliche Demo enthält weder Import noch Modellanbindung.

### Aufbau

| Datei | Inhalt |
| --- | --- |
| `src/regeln.ts` | Korrekturzeichen je Fach und Bundesland als feste Regeln, jeweils mit Quelle |
| `src/geometrie.ts` | Geometrie: Wortpositionen, Einrasten, Verschieben, Radieren |
| `src/muster.ts` | Erfundene Schülertexte mit Beispielvorschlägen |
| `src/scan.ts`, `src/einlesen.ts` | Scans einlesen, ablegen und Wörter auf der Seite verorten |
| `src/ki.ts`, `src/pruefung.ts` | Lesen und Prüfen mit dem lokalen Modell, Kontrolle jeder Antwort |
| `src/Lokal.tsx` | Bedienung für Import, Modell und Lesart |
| `src/Blatt.tsx` | Zeichenfläche mit allen Werkzeugen |
| `src/Arbeitsplatz.tsx` | Korrektur-Arbeitsplatz |
| `src/store.ts` | Ordner, Klassensätze, Rückgängig, Ablage im Browser |

### Offene Prüfpunkte bei den Korrekturzeichen

- Hamburg Deutsch (2014) und Englisch (2018) stammen aus älteren Fassungen der Abiturrichtlinie. Die Anlagen von 2021 waren nicht abrufbar und müssen abgeglichen werden.
- Für die übrigen Fächer gelten vorerst die Zeichen aus NRW.
- Das Symbol für „ungenau“ ist in den NRW-Quellen nur als Bild hinterlegt. `~` ist eine Annahme.
