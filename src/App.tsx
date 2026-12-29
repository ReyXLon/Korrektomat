import { useEffect, useState } from 'react'
import { Meldung } from './teile'
import { Start } from './Start'
import { Faecher } from './Faecher'
import { OrdnerSeite } from './OrdnerSeite'
import { Arbeitsplatz } from './Arbeitsplatz'
import { useStore } from './store'

const lesen = () => decodeURIComponent(location.hash.slice(1)) || 'start'

export function App() {
  const [ort, setOrt] = useState(lesen)
  useEffect(() => {
    const f = () => { setOrt(lesen()); window.scrollTo(0, 0) }
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  const { ordner, saetze } = useStore()
  const o = ort.startsWith('ordner-') && ordner.find(x => x.id === ort.slice(7))
  const s = ort.startsWith('satz-') && saetze.find(x => x.id === ort.slice(5))
  return (
    <>
      {s ? <Arbeitsplatz key={s.id} satz={s} /> : o ? <OrdnerSeite ordner={o} /> : ort === 'start' ? <Start /> : <Faecher />}
      <Meldung />
    </>
  )
}
