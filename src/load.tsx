// The loading screen on its own page (/load), for looking at it without loading the street.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { Rehearsal } from './Rehearsal.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Rehearsal />
  </StrictMode>,
)
