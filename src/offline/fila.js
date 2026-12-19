// O "CARTEIRO": envia para o Supabase, em ordem, tudo que o caixa fez.
//
// Como funciona:
// 1. Cada venda/sangria/abertura/fechamento entra na fila (IndexedDB) com status "pendente".
// 2. O carteiro tenta enviar a cada poucos segundos, sempre na ordem em que aconteceu.
// 3. Sem internet, ele espera (cada vez um pouco mais) e acorda sozinho quando a internet volta.
// 4. Como cada operação tem um id próprio, reenviar nunca duplica nada no banco.
// 5. Se o banco recusar de verdade (erro de regra), a operação fica "erro" para alguém olhar.
import { supabase } from '../lib/supabase'
import { ehErroDeRede, traduzirErro } from '../lib/api'
import { lerOperador } from '../utils/cookies'
import { novoId } from '../lib/id'
import { todos, salvar, apagar, buscar, gravar } from './db'

// Qual função do banco cada tipo de operação chama
const FUNCAO_POR_TIPO = {
  abrir_caixa: 'abrir_caixa',
  venda: 'registrar_venda',
  movimento: 'registrar_movimento',
  fechar_caixa: 'fechar_caixa',
}

let contadorOrdem = 0
let enviando = false
let espera = 2000 // começa esperando 2s; dobra a cada falha seguida (até 60s)
let temporizador = null
const ouvintes = new Set()

let estado = {
  online: navigator.onLine,
  pendentes: 0,
  erros: 0,
  sessaoExpirada: false,
  semServidor: false, // internet ligada, mas o Supabase não respondeu
  enviando: false,
  ultimoEnvio: null,
}

// ----- Avisar as telas (indicador de conexão) -----
function avisar(mudancas) {
  estado = { ...estado, ...mudancas }
  ouvintes.forEach((ouvinte) => ouvinte(estado))
}

export function assinarFila(ouvinte) {
  ouvintes.add(ouvinte)
  ouvinte(estado)
  return () => ouvintes.delete(ouvinte)
}

async function contar() {
  const lista = await todos('fila')
  avisar({
    pendentes: lista.filter((o) => o.status === 'pendente').length,
    erros: lista.filter((o) => o.status === 'erro').length,
  })
}

// ----- Colocar na fila -----
export async function enfileirar(tipo, parametros) {
  await salvar('fila', {
    id: novoId(),
    tipo,
    parametros,
    ordem: Date.now() * 1000 + (contadorOrdem++ % 1000), // garante a ordem mesmo no mesmo milissegundo
    status: 'pendente',
    tentativas: 0,
    erro: null,
    criado_em: new Date().toISOString(),
  })
  await contar()
  processar()
}

// ----- O que fazer quando o banco confirma -----
async function aoConfirmar(operacao, resposta) {
  if (operacao.tipo === 'venda') {
    const venda = await buscar('vendas', operacao.parametros.p_venda.id)
    if (venda) await salvar('vendas', { ...venda, sincronizada: true, numero: resposta?.numero })
  }
  if (operacao.tipo === 'movimento') {
    const mov = await buscar('movimentos', operacao.parametros.p_mov.id)
    if (mov) await salvar('movimentos', { ...mov, sincronizado: true })
  }
  if (operacao.tipo === 'fechar_caixa') {
    await gravar('fechamento_servidor', { caixa_id: operacao.parametros.p_caixa, ...resposta })
  }
}

// ----- Enviar uma operação -----
async function enviar(operacao) {
  const token = lerOperador()?.token
  if (!token) return { tipo: 'sessao' }

  try {
    const { data, error } = await supabase.rpc(FUNCAO_POR_TIPO[operacao.tipo], {
      p_token: token,
      ...operacao.parametros,
    })
    if (!error) return { tipo: 'ok', dados: data }
    if (ehErroDeRede(error)) return { tipo: 'rede' }
    if (error.message.includes('SESSAO_INVALIDA')) return { tipo: 'sessao' }
    return { tipo: 'erro', mensagem: traduzirErro(error.message) }
  } catch {
    return { tipo: 'rede' }
  }
}

// ----- O laço do carteiro -----
export async function processar() {
  if (enviando) return
  if (!navigator.onLine) {
    avisar({ online: false })
    return
  }

  enviando = true
  avisar({ enviando: true, online: true })

  try {
    const fila = (await todos('fila')).filter((o) => o.status === 'pendente').sort((a, b) => a.ordem - b.ordem)

    for (const operacao of fila) {
      const resultado = await enviar(operacao)

      if (resultado.tipo === 'ok') {
        await aoConfirmar(operacao, resultado.dados)
        await apagar('fila', operacao.id)
        espera = 2000
        avisar({ ultimoEnvio: new Date().toISOString(), sessaoExpirada: false, semServidor: false })
        continue
      }

      if (resultado.tipo === 'rede') {
        // Sem internet: para aqui (mantém a ordem) e tenta depois
        await salvar('fila', { ...operacao, tentativas: operacao.tentativas + 1 })
        avisar({ semServidor: true })
        agendar()
        break
      }

      if (resultado.tipo === 'sessao') {
        // Token vencido: espera alguém entrar de novo neste computador
        avisar({ sessaoExpirada: true })
        break
      }

      // Erro de regra: marca para alguém olhar e segue com as próximas
      await salvar('fila', { ...operacao, status: 'erro', erro: resultado.mensagem, tentativas: operacao.tentativas + 1 })
    }
  } finally {
    enviando = false
    await contar()
    avisar({ enviando: false })
  }
}

function agendar() {
  clearTimeout(temporizador)
  temporizador = setTimeout(processar, espera)
  espera = Math.min(espera * 2, 60000)
}

// Coloca de volta na fila as operações que deram erro (tela do desenvolvedor)
export async function tentarErrosDeNovo() {
  const lista = await todos('fila')
  for (const op of lista.filter((o) => o.status === 'erro')) {
    await salvar('fila', { ...op, status: 'pendente', erro: null })
  }
  await contar()
  processar()
}

// Liga o carteiro (chamado uma vez quando o sistema abre)
let iniciado = false
export function iniciarCarteiro() {
  if (iniciado) return
  iniciado = true

  window.addEventListener('online', () => {
    espera = 2000
    avisar({ online: true })
    processar()
  })
  window.addEventListener('offline', () => avisar({ online: false }))

  // Garantia extra: confere a fila a cada 10 segundos
  setInterval(processar, 10000)
  contar()
  processar()
}

// Para a tela do desenvolvedor
export const listarFila = () => todos('fila')
