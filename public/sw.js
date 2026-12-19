// SERVICE WORKER: faz o sistema abrir mesmo SEM internet (PWA).
// Guarda as telas e arquivos do site no navegador.
// As chamadas ao Supabase NÃO passam por aqui: quem cuida delas é a fila offline.

const CACHE = 'pdv-v1'
// Pasta onde o site está ("/" no computador, "/PVD2/" no GitHub Pages)
const BASE = new URL(self.registration.scope).pathname
const ARQUIVOS_BASE = [BASE, BASE + 'index.html', BASE + 'manifest.webmanifest', BASE + 'favicon.svg']

// Instalação: guarda o básico
self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ARQUIVOS_BASE)))
  self.skipWaiting()
})

// Ativação: apaga caches de versões antigas
self.addEventListener('activate', (evento) => {
  evento.waitUntil(caches.keys().then((chaves) => Promise.all(chaves.filter((c) => c !== CACHE).map((c) => caches.delete(c)))))
  self.clients.claim()
})

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request
  if (pedido.method !== 'GET') return
  if (new URL(pedido.url).origin !== self.location.origin) return // Supabase e outros sites: direto

  // Páginas: tenta a internet primeiro (versão nova); sem internet, usa a guardada
  if (pedido.mode === 'navigate') {
    evento.respondWith(
      fetch(pedido)
        .then((resposta) => {
          const copia = resposta.clone()
          caches.open(CACHE).then((cache) => cache.put(BASE + 'index.html', copia))
          return resposta
        })
        .catch(() => caches.match(BASE + 'index.html')),
    )
    return
  }

  // Arquivos (JS, CSS, imagens): usa o guardado; se não tiver, baixa e guarda
  evento.respondWith(
    caches.match(pedido).then(
      (guardado) =>
        guardado ||
        fetch(pedido).then((resposta) => {
          if (resposta.ok) {
            const copia = resposta.clone()
            caches.open(CACHE).then((cache) => cache.put(pedido, copia))
          }
          return resposta
        }),
    ),
  )
})
