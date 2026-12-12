import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './style.css'

const html = document.documentElement
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App initialLang={html.lang} initialTheme={html.dataset.theme}/>
    </BrowserRouter>
  </StrictMode>
)
