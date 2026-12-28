import { create } from 'zustand'
import { woerter } from './geometrie'
import type { Vorschlag } from './pruefung'
import { liste, markenAus, objekt, pruefAuftrag } from './pruefung'
import { regelwerk, standardRegelwerk } from './regeln'
import type { RohZeile, ScanSeite, Zeile } from './scan'
import { bildLaden, zeilenAusModell } from './scan'
import { ROT, useStore } from './store'

/** Der lokale Server leitet /ki an Basalt auf diesem Rechner weiter (siehe vite.config.ts). */
const KI = 'ki'
const LESEN = `Du transkribierst handschriftliche Schülerarbeiten. Schreibe jede Textzeile genau so ab, wie sie dasteht.
Verbessere nichts: Rechtschreib-, Grammatik-, Zeichen- und Rechenfehler müssen erhalten bleiben, auch falsche Groß- und Kleinschreibung.
Lass durchgestrichene Wörter weg. Vorgedruckten Text und Randnotizen der Lehrkraft lässt du ebenfalls weg.
Gib die Zeilen von oben nach unten aus. "box" ist der Kasten der Zeile als [links, oben, rechts, unten], relativ zum Bild von 0 bis 1000.
Setze "unsicher" auf true, wenn du ein Wort der Zeile nicht sicher lesen kannst.`

const LESE_SCHEMA = objekt({ zeilen: liste(objekt({ text: { type: 'string' }, box: liste({ type: 'integer' }, { minItems: 4, maxItems: 4 }), unsicher: { type: 'boolean' } })) })

async function fragen<T>(modell: string, messages: unknown[], schema: unknown, denken: 'none' | 'low', signal: AbortSignal): Promise<T> {
  let r: Response
  try {
    r = await fetch(`${KI}/v1/chat/completions`, {
      method: 'POST', signal, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modell, messages, temperature: 0, max_tokens: 12000, reasoning_effort: denken,
        response_format: { type: 'json_schema', json_schema: { name: 'antwort', strict: true, schema } },
      }),
    })
  } catch (e) { if (signal.aborted) throw e; throw new Error('Das lokale Modell antwortet nicht. Läuft Basalt?') }
  if (!r.ok) throw new Error(`Das lokale Modell meldet Fehler ${r.status}. ${(await r.text()).slice(0, 200)}`)
  const wahl = (await r.json()).choices?.[0]
  if (wahl?.finish_reason === 'length') throw new Error('Die Antwort des Modells wurde abgeschnitten.')
  try { return JSON.parse(wahl.message.content) as T } catch { throw new Error('Die Antwort des Modells war nicht lesbar.') }
}

const alsDaten = (b: Blob) => new Promise<string>((ja, nein) => {
  const r = new FileReader()
  r.onload = () => ja(r.result as string); r.onerror = () => nein(r.error); r.readAsDataURL(b)
})
async function seiteLesen(modell: string, s: ScanSeite, signal: AbortSignal): Promise<Zeile[]> {
  const blob = await bildLaden(s.bild)
  if (!blob) throw new Error('Das Seitenbild fehlt.')
  const a = await fragen<{ zeilen: RohZeile[] }>(modell, [
    { role: 'system', content: LESEN },
    { role: 'user', content: [{ type: 'image_url', image_url: { url: await alsDaten(blob) } }, { type: 'text', text: 'Transkribiere diese Seite.' }] },
  ], LESE_SCHEMA, 'none', signal)
  return zeilenAusModell(a.zeilen, s.b, s.h)
}

export type KiStand = 'unbekannt' | 'aus' | 'laedt' | 'bereit'
interface Ki { stand: KiStand; modell?: string; lauf?: { satz: string; arbeit: string; text: string }; fehler?: string; stopp?: AbortController }
export const useKi = create<Ki>(() => ({ stand: 'unbekannt' }))

export async function standPruefen() {
  try {
    const signal = AbortSignal.timeout(4000), h = await fetch(`${KI}/health`, { signal })
    if (!h.ok) throw 0
    const { loaded } = await h.json(), modelle = await (await fetch(`${KI}/v1/models`, { signal })).json()
    useKi.setState({ stand: loaded === false ? 'laedt' : 'bereit', modell: modelle.data?.[0]?.id })
  } catch { useKi.setState({ stand: 'aus', modell: undefined }) }
}

/** Liest fehlende Seiten und prüft danach den Text. Bereits gelesene und von Hand berichtigte Zeilen bleiben erhalten. */
export async function korrigieren(satzId: string, arbeitIds: string[], neuLesen = false) {
  if (useKi.getState().lauf) return
  const stopp = new AbortController()
  const store = useStore.getState
  const hole = (id: string) => { const satz = store().saetze.find(s => s.id === satzId), arbeit = satz?.arbeiten.find(a => a.id === id); return satz && arbeit?.scan ? { satz, arbeit, scan: arbeit.scan } : undefined }
  let gesetzt = 0, weg = 0
  useKi.setState({ fehler: undefined, stopp })
  try {
    await standPruefen()
    const { modell, stand } = useKi.getState()
    if (!modell || stand === 'aus') throw new Error('Das lokale Modell antwortet nicht. Läuft Basalt?')
    for (const id of arbeitIds) {
      const start = hole(id)
      if (!start) continue
      const melde = (text: string) => useKi.setState({ lauf: { satz: satzId, arbeit: id, text } })
      for (let i = 0; i < start.scan.length; i++) {
        if (start.scan[i].zeilen && !neuLesen) continue
        melde(`${start.arbeit.name}: Seite ${i + 1} von ${start.scan.length} lesen`)
        store().zeilenSetzen(satzId, id, i, await seiteLesen(modell, start.scan[i], stopp.signal))
      }
      const { satz, arbeit, scan } = hole(id) ?? {}
      if (!satz || !arbeit || !scan) continue
      melde(`${arbeit.name}: Text prüfen`)
      const seiten = scan.map((s, i) => ({ ws: woerter(arbeit.vorlage!, i, 0), zeilen: s.zeilen ?? [] }))
      let n = 0
      const text = seiten.map((s, i) => `Seite ${i + 1}\n` + s.zeilen.map((z, k) => s.ws.filter(w => w.zeile === k).map(w => `[${n++}]${w.t}`).join(' ') + (z.unsicher ? ' (unsicher)' : '')).join('\n')).join('\n\n')
      // Zeichen eines fremden Fachs nur nutzen, wenn die Lehrkraft das bestätigt hat.
      const regel = regelwerk(satz.regel).fach === satz.fach || satz.bestaetigt === satz.regel ? satz.regel : standardRegelwerk(satz.fach).id
      const { system, schema } = pruefAuftrag(satz.fach, regel, satz.aufgabe)
      const a = n ? await fragen<{ vorschlaege: Vorschlag[] }>(modell, [{ role: 'system', content: system }, { role: 'user', content: text }], schema, 'low', stopp.signal) : { vorschlaege: [] }
      const jetzt = hole(id)
      if (!jetzt) continue
      // Hat sich die Lesart inzwischen geändert, wären die Wortnummern veraltet.
      if (jetzt.scan.some((s, i) => s.zeilen !== scan[i].zeilen)) throw new Error('Die Lesart wurde während der Prüfung geändert. Bitte erneut prüfen.')
      const bleibt = jetzt.arbeit.marken.filter(m => !(m.ki && m.entwurf))
      const { neu, verworfen } = markenAus(a.vorschlaege, seiten, regel, bleibt, { farbe: ROT, staerke: 2.4 })
      gesetzt += neu.length; weg += verworfen
      store().setzen(satzId, id, [...bleibt, ...neu])
    }
    store().melden(`${gesetzt} ${gesetzt === 1 ? 'Vorschlag' : 'Vorschläge'} gefunden.${weg ? ` ${weg} ohne eindeutige Textstelle verworfen.` : ''}`)
  } catch (e) {
    if (!stopp.signal.aborted) useKi.setState({ fehler: e instanceof Error ? e.message : String(e) })
  } finally { useKi.setState({ lauf: undefined, stopp: undefined }) }
}
