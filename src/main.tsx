import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { initTheme } from './app/theme'
import './app/styles/global.css'
import './app/styles/components.css'
import './app/styles/features.css'

initTheme()
const root = document.getElementById('root')
if (!root) throw new Error('Root element missing')
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
