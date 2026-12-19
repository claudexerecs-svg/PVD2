// "Cérebro" do caixa, compartilhado por todas as telas (React Context).
// Guarda: catálogo de produtos, caixa aberto, situação da fila de envio
// e as ações que gravam primeiro no navegador e depois mandam para o Supabase.
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { chamarFuncao } from './api'
import { novoId } from './id'
import { ler, gravar, apagarChave, salvar, todos, apagar } from '../offline/db'
import { enfileirar, assinarFila, iniciarCarteiro, processar } from '../offline/fila'

const PdvContext = createContext(null)

// Atalho para as telas: const { caixa, catalogo } = usePdv()
export function usePdv() {
  return useContext(PdvContext)
}

export function PdvProvider({ operador, children }) {
  const [catalogo, setCatalogo] = useState(null)
  const [caixa, setCaixa] = useState(undefined) // undefined = carregando | null = sem caixa aberto
  const [fila, setFila] = useState({ online: navigator.onLine, pendentes: 0, erros: 0 })

  // Baixa produtos/categorias/dados da loja e guarda no navegador
  const atualizarCatalogo = useCallback(async () => {
    if (!navigator.onLine) return
    const { dados } = await chamarFuncao('catalogo')
    if (dados) {
      await gravar('catalogo', dados)
      setCatalogo(dados)
    }
  }, [])

  // Ao entrar: usa o que já está guardado (abre rápido e sem internet) e atualiza depois
  useEffect(() => {
    const cancelarFila = assinarFila(setFila)

    async function iniciar() {
      const guardado = await ler('catalogo')
      if (guardado?.loja?.codigo === operador.loja_codigo) setCatalogo(guardado)
      await atualizarCatalogo()

      let caixaLocal = await ler('caixa')
      // Caixa guardado é de outra pessoa que usou este computador
      if (caixaLocal && caixaLocal.operador_codigo !== operador.codigo) caixaLocal = null

      // Sem caixa guardado: pergunta ao servidor (ex.: abriu o caixa em outro computador)
      if (!caixaLocal && navigator.onLine) {
        const { dados } = await chamarFuncao('caixa_aberto')
        if (dados) {
          caixaLocal = dados
          await gravar('caixa', dados)
        }
      }
      setCaixa(caixaLocal || null)
      iniciarCarteiro()
    }
    iniciar()

    // Atualiza o catálogo a cada 5 minutos (preço novo do dono chega sozinho)
    const intervalo = setInterval(atualizarCatalogo, 5 * 60 * 1000)
    return () => {
      cancelarFila()
      clearInterval(intervalo)
    }
  }, [operador, atualizarCatalogo])

  // ---------- CAIXA ----------
  async function abrirCaixa(fundoCentavos) {
    // Limpa do navegador as vendas antigas que já subiram para o servidor
    for (const v of await todos('vendas')) if (v.sincronizada) await apagar('vendas', v.id)
    for (const m of await todos('movimentos')) if (m.sincronizado) await apagar('movimentos', m.id)

    const novo = {
      id: novoId(),
      loja_codigo: operador.loja_codigo,
      operador_codigo: operador.codigo,
      aberto_em: new Date().toISOString(),
      fundo_troco_centavos: fundoCentavos,
      status: 'aberto',
    }
    await gravar('caixa', novo)
    await gravar('senha', { caixa_id: novo.id, ultimo: 0 })
    await enfileirar('abrir_caixa', { p_id: novo.id, p_fundo: fundoCentavos, p_aberto_em: novo.aberto_em })
    setCaixa(novo)
  }

  // Senha do pedido (1, 2, 3...) que reinicia a cada caixa
  async function proximaSenha() {
    const atual = await ler('senha')
    const numero = (atual?.caixa_id === caixa.id ? atual.ultimo : 0) + 1
    await gravar('senha', { caixa_id: caixa.id, ultimo: numero })
    return numero
  }

  // ---------- VENDAS ----------
  // venda = o pacote que vai para o banco | resumo = dados extras para tela e reimpressão
  async function registrarVenda(venda, resumo) {
    await salvar('vendas', { ...venda, ...resumo, status: 'concluida', sincronizada: false })
    await enfileirar('venda', { p_venda: venda })
  }

  // useCallback: a função só muda quando o caixa muda (evita recarregar telas sem parar)
  const vendasDoCaixa = useCallback(async () => {
    if (!caixa) return []
    const lista = await todos('vendas')
    return lista.filter((v) => v.caixa_id === caixa.id).sort((a, b) => b.criado_em.localeCompare(a.criado_em))
  }, [caixa])

  async function marcarCancelada(id, motivo) {
    const lista = await todos('vendas')
    const venda = lista.find((v) => v.id === id)
    if (venda) await salvar('vendas', { ...venda, status: 'cancelada', motivo_cancelamento: motivo })
  }

  // ---------- SANGRIA / SUPRIMENTO ----------
  async function registrarMovimento(tipo, valor, motivo) {
    const mov = { id: novoId(), caixa_id: caixa.id, tipo, valor, motivo, criado_em: new Date().toISOString() }
    await salvar('movimentos', { ...mov, sincronizado: false })
    await enfileirar('movimento', { p_mov: mov })
  }

  // ---------- FECHAMENTO ----------
  // Conta, com os dados do navegador, quanto deveria ter em cada forma de pagamento.
  // É a mesma conta que o banco faz (e o banco confere quando receber).
  const calcularEsperado = useCallback(async () => {
    const vendas = (await vendasDoCaixa()).filter((v) => v.status === 'concluida')
    const movimentos = (await todos('movimentos')).filter((m) => m.caixa_id === caixa.id)

    const somaForma = (forma) =>
      vendas.reduce((s, v) => s + v.pagamentos.filter((p) => p.forma === forma).reduce((a, p) => a + p.valor, 0), 0)
    const trocos = vendas.reduce((s, v) => s + (v.troco || 0), 0)
    const suprimentos = movimentos.filter((m) => m.tipo === 'suprimento').reduce((s, m) => s + m.valor, 0)
    const sangrias = movimentos.filter((m) => m.tipo === 'sangria').reduce((s, m) => s + m.valor, 0)
    const todasDoCaixa = await vendasDoCaixa()

    return {
      dinheiro: caixa.fundo_troco_centavos + somaForma('dinheiro') - trocos + suprimentos - sangrias,
      pix: somaForma('pix'),
      credito: somaForma('credito'),
      debito: somaForma('debito'),
      vr: somaForma('vr'),
      fundo_troco: caixa.fundo_troco_centavos,
      suprimentos,
      sangrias,
      trocos,
      qtd_vendas: vendas.length,
      total_vendido: vendas.reduce((s, v) => s + v.total, 0),
      qtd_canceladas: todasDoCaixa.filter((v) => v.status === 'cancelada').length,
    }
  }, [caixa, vendasDoCaixa])

  async function fecharCaixa(contado) {
    const esperado = await calcularEsperado()
    const formas = ['dinheiro', 'pix', 'credito', 'debito', 'vr']
    const diferencas = Object.fromEntries(formas.map((f) => [f, (contado[f] || 0) - esperado[f]]))

    const fechado_em = new Date().toISOString()
    await enfileirar('fechar_caixa', { p_caixa: caixa.id, p_contado: contado, p_fechado_em: fechado_em })

    const resultado = { caixa: { ...caixa }, esperado, contado, diferencas, fechado_em }
    await gravar('ultimo_fechamento', resultado)
    await apagarChave('caixa')
    await apagarChave('pedido')
    setCaixa(null)
    return resultado
  }

  const valor = {
    operador,
    loja: catalogo?.loja,
    catalogo,
    caixa,
    fila,
    atualizarCatalogo,
    abrirCaixa,
    proximaSenha,
    registrarVenda,
    vendasDoCaixa,
    marcarCancelada,
    registrarMovimento,
    calcularEsperado,
    fecharCaixa,
    enviarAgora: processar,
  }

  return <PdvContext.Provider value={valor}>{children}</PdvContext.Provider>
}
