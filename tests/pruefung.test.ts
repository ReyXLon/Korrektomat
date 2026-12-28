import { describe, expect, it } from 'vitest'
import { RAND } from '../src/geometrie'
import { markenAus, pruefAuftrag, verankern } from '../src/pruefung'
import { einpassen, woerterAusZeilen, zeilenAusModell } from '../src/scan'
import { aufteilen } from '../src/einlesen'

const messen = (t: string) => t.length * 10
const stift = { farbe: '#f00', staerke: 2 }
const zeilen = zeilenAusModell([
  { text: 'Yesterday I recieved a letter.', box: [100, 100, 700, 130] },
  { text: 'He have gone home and he have cried.', box: [100, 150, 800, 180], unsicher: true },
], 1000, 1414)
const ws = woerterAusZeilen(zeilen, messen), texte = ws.map(w => w.t)
const v = (von: number, bis: number, zitat: string, code = 'gr', korrektur = 'x') => ({ von, bis, zitat, code, korrektur, grund: 'Grund.' })

describe('Lesart', () => {
  it('legt Zeilen an die Stelle im Scan und füllt ihren Kasten mit Wörtern', () => {
    const r = einpassen(1000, 1414)
    expect(zeilen[0].x).toBeCloseTo(r.x + r.w * .1)
    const l = ws.filter(w => w.zeile === 0)
    expect(l[0].x).toBeCloseTo(zeilen[0].x)
    expect(l.at(-1)!.x + l.at(-1)!.w).toBeCloseTo(zeilen[0].x + zeilen[0].w)
  })
  it('passt Querformat ohne Verzerrung ein', () => {
    const r = einpassen(2000, 1000)
    expect(r.w / r.h).toBeCloseTo(2)
  })
  it('hält unbrauchbare Koordinaten auf dem Blatt und markiert sie', () => {
    const [a, b] = zeilenAusModell([{ text: 'a', box: [5, 5] }, { text: 'b', box: [100, 990, 1200, 1400] }], 1000, 1414)
    expect(a.unsicher).toBe(true)
    expect(b.x + b.w).toBeLessThanOrEqual(794.01)
  })
})

describe('Vorschläge des Modells', () => {
  it('brauchen ein Zitat, das genau so im Text steht', () => {
    expect(verankern(v(2, 2, 'recieved'), texte)).toEqual([2, 2])
    expect(verankern(v(0, 0, 'recieved'), texte)).toEqual([2, 2])
    expect(verankern(v(2, 2, 'received'), texte)).toBeUndefined()
    // „have“ kommt zweimal vor: Bei falscher Nummer wird nicht geraten.
    expect(verankern(v(0, 0, 'have'), texte)).toBeUndefined()
    expect(verankern(v(-1, 99, ''), texte)).toBeUndefined()
  })
  it('finden ihr Wort auch, wenn ein Satzzeichen daran klebt', () => {
    expect(verankern(v(1, 1, 'Ausserdem'), ['und', 'Ausserdem,', 'so'])).toEqual([1, 1])
    expect(verankern(v(9, 9, 'berürt.'), ['er', 'berürt', 'es'])).toEqual([1, 1])
  })
  it('werden zu Entwürfen unter dem richtigen Wort', () => {
    const { neu, verworfen } = markenAus([v(6, 6, 'have', 'gr', 'has'), v(6, 6, 'have', 'gr', 'has'), v(2, 2, 'recieved', 'XX'), v(3, 3, 'a', 'sp', 'a')], [{ ws, zeilen }], 'en-hh', [], stift)
    expect(verworfen).toBe(3)
    expect(neu).toHaveLength(1)
    expect(neu[0]).toMatchObject({ entwurf: true, ki: true, code: 'gr', seite: 0 })
    expect(neu[0].segs[0].x1).toBeCloseTo(ws[6].x)
    expect(neu[0].lx).toBeGreaterThan(RAND)
    expect(neu[0].notiz).toContain('unsicher')
  })
  it('dürfen nur Zeichen des Regelwerks nutzen', () => {
    const { schema, system } = pruefAuftrag('de', 'de-nrw')
    expect(JSON.stringify(schema)).not.toContain('✓')
    expect(JSON.stringify(schema)).toContain('"Sb"')
    expect(system).toContain('Sb = Satzbau')
  })
})

it('teilt den Stapel in Arbeiten und verliert keine Seite', () => {
  expect(aufteilen([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
})
