// Atalho para chamar as funções do Supabase já mandando o token do login.
// Também separa "sem internet" de "erro de verdade" e traduz as mensagens.
import { supabase } from './supabase'
import { lerOperador, apagarOperador } from '../utils/cookies'

// Erro sem código do banco = a requisição nem chegou (internet caiu, servidor fora)
export function ehErroDeRede(error) {
  if (!navigator.onLine) return true
  if (!error) return false
  return !error.code || /fetch|network|load failed/i.test(error.message || '')
}

// Traduz os códigos que o banco usa para mensagens simples
export function traduzirErro(mensagem = '') {
  if (mensagem.includes('SEM_PERMISSAO')) return 'Você não tem permissão para fazer isso.'
  if (mensagem.includes('SESSAO_INVALIDA')) return 'Sua sessão terminou. Entre de novo.'
  return mensagem
}

// Retorna { dados, erro, rede }. "rede" = true quando o problema foi falta de internet.
export async function chamarFuncao(nome, parametros = {}) {
  const operador = lerOperador()

  try {
    const { data, error } = await supabase.rpc(nome, { p_token: operador?.token ?? null, ...parametros })

    if (error) {
      console.error(`[${nome}]`, error)

      if (ehErroDeRede(error)) {
        return { dados: null, erro: 'Sem conexão com o servidor. Tente de novo.', rede: true }
      }

      // Sessão vencida ou usuário desativado: volta para o login
      if (error.message.includes('SESSAO_INVALIDA')) {
        apagarOperador()
        window.location.reload()
      }
      return { dados: null, erro: traduzirErro(error.message), rede: false }
    }

    return { dados: data, erro: null, rede: false }
  } catch (excecao) {
    console.error(`[${nome}]`, excecao)
    return { dados: null, erro: 'Sem conexão com o servidor. Tente de novo.', rede: true }
  }
}
