// The rendering pipeline in a window of its own (/pipeline/): the v2 optics panel and the
// shader graph of whatever is clicked in the street, which runs in another tab.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { PipelinePage } from './PipelinePage.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PipelinePage />
  </StrictMode>,
)
