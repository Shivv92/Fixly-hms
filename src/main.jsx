import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { AuthProvider } from './context/AuthProvider.jsx'
import { HashRouter } from 'react-router-dom'
import './styles/global.css'
import './styles/feedback.css'
import './styles/responsive.css'
import './styles/theme.css'
import './styles/auth.css'

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const registerServiceWorker = () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .then((registration) => {
        const checkForUpdates = () => {
          if (navigator.onLine) {
            registration.update()
              .catch((error) => console.error('Unable to check for Fixly HMS updates.', error))
          }
        }
        window.addEventListener('focus', checkForUpdates)
        window.addEventListener('online', checkForUpdates)
      })
      .catch((error) => console.error('Unable to register the Fixly HMS service worker.', error))
  }

  if (document.readyState === 'complete') registerServiceWorker()
  else window.addEventListener('load', registerServiceWorker, { once: true })
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary><AuthProvider><HashRouter><App /></HashRouter></AuthProvider></ErrorBoundary>
  </StrictMode>,
)
