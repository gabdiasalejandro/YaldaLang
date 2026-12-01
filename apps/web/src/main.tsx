import { createRoot } from 'react-dom/client'
import App from './App'
import { startUpdates } from './pwa'
import { UpdateBanner } from './UpdateBanner'

createRoot(document.getElementById('root')!).render(<><App /><UpdateBanner /></>)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  startUpdates(navigator.serviceWorker, document, () => window.location.reload()).catch(console.error)
}
