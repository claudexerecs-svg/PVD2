import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Service Worker: guarda as telas para o sistema abrir SEM internet (PWA).
// Só liga na versão final (npm run build), para não atrapalhar o desenvolvimento.
// BASE_URL = pasta do site ("/" no computador, "/PVD2/" no GitHub Pages).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((erro) => console.error('Service Worker:', erro))
  })
}
