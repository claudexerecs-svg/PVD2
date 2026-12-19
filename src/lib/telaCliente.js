// Liga a tela do caixa com a TELA DO CLIENTE (monitor ou tablet virado para o cliente).
//
// Dois caminhos ao mesmo tempo:
// - BroadcastChannel: duas abas do MESMO computador (funciona até sem internet)
// - Supabase Realtime: tablet separado (precisa de internet)
import { supabase } from './supabase'

// codigo = código do operador (cada caixa tem o seu canal)
// aoReceber = função chamada quando chega uma mensagem
export function conectarTelaCliente(codigo, aoReceber) {
  const nome = `pdv-cliente-${codigo}`

  const local = 'BroadcastChannel' in window ? new BroadcastChannel(nome) : null
  if (local) local.onmessage = (evento) => aoReceber?.(evento.data)

  const remoto = supabase.channel(nome, { config: { broadcast: { self: false } } })
  remoto.on('broadcast', { event: 'tela' }, ({ payload }) => aoReceber?.(payload))
  remoto.subscribe()

  return {
    enviar(mensagem) {
      local?.postMessage(mensagem)
      if (navigator.onLine) remoto.send({ type: 'broadcast', event: 'tela', payload: mensagem })
    },
    fechar() {
      local?.close()
      supabase.removeChannel(remoto)
    },
  }
}

// Endereço para abrir a tela do cliente (outra aba, outro monitor ou tablet)
export function enderecoTelaCliente(codigo) {
  return `${window.location.origin}${window.location.pathname}#cliente/${codigo}`
}
