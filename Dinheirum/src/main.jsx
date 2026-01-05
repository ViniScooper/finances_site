import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// import './index.css' // Removido para usar apenas desing_css
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
