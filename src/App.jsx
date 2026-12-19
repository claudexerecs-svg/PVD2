// Componente raiz: decide o que mostrar
// - endereço com #cliente/123 -> Tela do cliente (monitor/tablet virado para o cliente)
// - sem login                 -> Tela de login
// - com login                 -> Sistema (menu + páginas)
import { useEffect, useState } from 'react'
import Home from './pages/Home/Home'
import TelaCliente from './pages/TelaCliente/TelaCliente'
import Layout from './components/Layout/Layout'
import { PdvProvider } from './lib/pdv'
import { supabase } from './lib/supabase'
import { lerOperador, salvarOperador, apagarOperador } from './utils/cookies'

function App() {
  const [operador, setOperador] = useState(() => lerOperador())
  const [hash, setHash] = useState(window.location.hash)

  // Acompanha mudanças no endereço (#cliente)
  useEffect(() => {
    const mudou = () => setHash(window.location.hash)
    window.addEventListener('hashchange', mudou)
    return () => window.removeEventListener('hashchange', mudou)
  }, [])

  if (hash.startsWith('#cliente')) {
    // "#cliente/12" -> 12 (código do operador do caixa)
    return <TelaCliente codigo={hash.split('/')[1] || lerOperador()?.codigo} />
  }

  function entrar(dadosOperador, manterConectado) {
    salvarOperador(dadosOperador, manterConectado)
    setOperador(dadosOperador)
  }

  async function sair() {
    if (operador?.token && navigator.onLine) {
      await supabase.rpc('logout', { p_token: operador.token })
    }
    apagarOperador()
    setOperador(null)
  }

  if (!operador) return <Home onLogin={entrar} />

  return (
    // "key" recria tudo do zero se outra pessoa entrar
    <PdvProvider key={operador.token} operador={operador}>
      <Layout onSair={sair} />
    </PdvProvider>
  )
}

export default App
