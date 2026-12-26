import { describe, expect, it } from 'vitest'
import { MUSTER } from '../src/muster'
import { FACH_IDS, REGELWERKE, kuerzel, passtNicht, regelwerkeFuer, zeichenVon } from '../src/regeln'
import { RAND, neuesZeichen, radieren, segsAusZug, umbrechen, verschieben } from '../src/geometrie'

const messen = (t: string) => t.length * 10
const ws = umbrechen('Yesterday I recieved a letter and he have gone home', messen, 300)
const stift = { farbe: '#f00', staerke: 2 }
const regel = REGELWERKE.find(r => r.id === 'en-hh')!

describe('Regelwerke', () => {
  it('decken jedes Fach ab und haben eindeutige Zeichen mit Quelle', () => {
    for (const f of FACH_IDS) expect(regelwerkeFuer(f).length).toBeGreaterThan(0)
    for (const r of REGELWERKE) {
      expect(new Set(r.zeichen.map(z => z.code)).size, r.id).toBe(r.zeichen.length)
      expect(r.url).toMatch(/^https:/)
    }
  })
  it('kennen jedes Zeichen der Beispielvorschläge', () => {
    for (const f of FACH_IDS) for (const m of MUSTER[f]) for (const [, stelle, codes] of m.v) for (const r of regelwerkeFuer(f)) {
      const c = codes[r.id]
      expect(c && (zeichenVon(r.id, c) ?? zeichenVon(r.id, c.slice(0, -1))), `${r.id}: ${stelle}`).toBeTruthy()
    }
  })
  it('markieren „he have gone“ als Grammatik, nicht als Tempus', () => {
    expect(MUSTER.en[0].v.find(v => v[1] === 'have')![2]['en-hh']).toBe('gr')
  })
  it('warnen nur bei fremdem Fach', () => {
    expect(passtNicht('en', 'de-hh')).toBe(true)
    expect(passtNicht('en', 'en-nrw')).toBe(false)
  })
  it('kennzeichnen Wiederholungsfehler nach Regelwerk', () => {
    expect(kuerzel('en-hh', 'sp', { wdh: true })).toBe('s.a.')
    expect(kuerzel('de-nrw', 'R', { wdh: true })).toBe('R s.o.')
  })
})

describe('Markierungen', () => {
  const wort = ws.find(w => w.t === 'recieved')!
  const segs = segsAusZug(ws, [wort.x + 5, wort.y - 5], [wort.x + 5, wort.y - 5], 'linie', true)
  const m = neuesZeichen(regel, 'sp', segs, [0, 0], 0, [], stift)
  it('rasten genau unter dem Wort ein', () => {
    expect(segs).toEqual([{ x1: wort.x, x2: wort.x + wort.w, y1: wort.y + 7, y2: wort.y + 7 }])
    expect(m.lx).toBeGreaterThan(RAND)
  })
  it('laufen über zwei Zeilen als zwei Linien', () => {
    const [a, b] = [ws[0], ws[ws.length - 1]]
    expect(segsAusZug(ws, [a.x, a.y], [b.x, b.y], 'linie', true)).toHaveLength(b.zeile + 1)
  })
  it('belegen am Rand keinen besetzten Platz', () => {
    const n = neuesZeichen(regel, 'gr', segs, [0, 0], 0, [m], stift)
    expect([n.lx, n.ly]).not.toEqual([m.lx, m.ly])
  })
  it('behalten beim Verschieben die Randspalte des Kürzels', () => {
    const v = verschieben(m, 40, 38)
    expect(v.lx).toBe(m.lx)
    expect(v.ly).toBe(m.ly! + 38)
    expect(v.segs[0].x1).toBe(segs[0].x1 + 40)
  })
  it('verschwinden beim Radieren ganz oder nur stückweise', () => {
    const mitte = [wort.x + wort.w / 2, wort.y + 7] as const
    expect(radieren(m, ...mitte, 8, 'ganz')).toEqual([])
    const [rest] = radieren(m, ...mitte, 8, 'teil')
    expect(rest.segs).toHaveLength(2)
    expect(rest.lx).toBe(m.lx)
    expect(radieren(m, 10, 1000, 8, 'ganz')[0]).toBe(m)
  })
})
