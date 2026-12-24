import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { HashRouter } from 'react-router-dom'
import './styles/global.css'
import './styles/feedback.css'
import './styles/responsive.css'
import './styles/theme.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary><HashRouter><App /></HashRouter></ErrorBoundary>
  </StrictMode>,
)
