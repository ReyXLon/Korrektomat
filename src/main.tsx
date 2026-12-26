import '@fontsource-variable/inter/index.css'
import '@fontsource/caveat/latin-500.css'
import '@fontsource/caveat/latin-600.css'
import '@fontsource/patrick-hand/latin-400.css'
import '@fontsource/kalam/latin-400.css'
import './stil.css'
import { createRoot } from 'react-dom/client'
import { SCHRIFTEN } from './geometrie'

// Die Wortpositionen werden aus den Schriften gemessen. Deshalb zuerst Schriften, dann App.
await Promise.allSettled(SCHRIFTEN.map(s => document.fonts.load(s.css, 'Aäß')))
const { App } = await import('./App')
createRoot(document.getElementById('root')!).render(<App />)
