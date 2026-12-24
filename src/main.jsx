import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { HashRouter } from 'react-router-dom'
import './styles/global.css'
import './styles/responsive.css'
import './styles/theme.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter><App /></HashRouter>
  </StrictMode>,
)
