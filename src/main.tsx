import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/literata'
import '@fontsource-variable/hanken-grotesk'
import './index.css'
import App from './App'
import { applyTheme } from './theme'

applyTheme() // before first paint, so there is no flash of the wrong theme

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
