// TELA DE VENDA (a principal do sistema)
//
// Esquerda: busca (cursor sempre piscando) + produtos para tocar
// Direita:  o pedido e o total em letras grandes
// Rodapé:   atalhos de teclado sempre visíveis
//
// Funciona sem internet: a venda é gravada no navegador e sobe depois.
// O pedido em andamento também fica guardado: recarregar a página não perde nada.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePdv } from '../../lib/pdv'
import { novoId } from '../../lib/id'
import { formatar } from '../../lib/dinheiro'
import { ler, gravar } from '../../offline/db'
import { imprimir, viaComprovante, viaComanda } from '../../lib/impressao'
import { conectarTelaCliente, enderecoTelaCliente } from '../../lib/telaCliente'
import AberturaCaixa from './AberturaCaixa'
import ModalPagamento from './ModalPagamento'
import { ModalDesconto, ModalAutorizacao, ModalObservacao, ModalCliente, ModalMovimento, ModalConcluida } from './ModaisCaixa'
import './Caixa.css'

const PEDIDO_VAZIO = { itens: [], descontoVenda: 0, cliente: null, resgates: 0, autorizacao: null }

// Compara textos sem acento e sem maiúscula: "Hambúrguer" acha "hamburguer"
const normalizar = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// Soma tudo do pedido (sempre em centavos)
function calcularTotais(pedido, loja) {
  const bruto = pedido.itens.reduce((s, i) => s + i.quantidade * i.preco, 0)
  const descItens = pedido.itens.reduce((s, i) => s + (i.desconto || 0), 0)
  const descResgate = pedido.resgates * (loja?.valor_resgate_centavos || 0)
  const total = Math.max(bruto - descItens - pedido.descontoVenda - descResgate, 0)
  // Mesmo teste do banco: desconto manual acima do limite precisa do dono
  const precisaAutorizacao = (descItens + pedido.descontoVenda) * 100 > bruto * (loja?.desconto_max_pct ?? 10)
  return { bruto, descItens, descResgate, total, precisaAutorizacao }
}

// Porta de entrada: sem caixa aberto, mostra a abertura
function Caixa() {
  const { caixa } = usePdv()
  if (caixa === undefined) return <p className="pagina texto-apagado">Carregando...</p>
  if (!caixa) return <AberturaCaixa />
  return <TelaVenda />
}

function TelaVenda() {
  const pdv = usePdv()
  const { caixa, catalogo, loja, operador } = pdv

  const [pedido, setPedido] = useState(PEDIDO_VAZIO)
  const [carregado, setCarregado] = useState(false)
  const [busca, setBusca] = useState('')
  const [destaque, setDestaque] = useState(0) // resultado da busca destacado
  const [selecionado, setSelecionado] = useState(-1) // item do pedido selecionado
  const [categoria, setCategoria] = useState('top')
  const [modal, setModal] = useState(null)
  const [descontoPendente, setDescontoPendente] = useState(null)
  const [concluida, setConcluida] = useState(null)
  const [aviso, setAviso] = useState(null)

  const campoBusca = useRef(null)
  const telaCliente = useRef(null)
  const ultimaMensagem = useRef(null)
  const avisoTimer = useRef(null)

  const produtos = useMemo(() => catalogo?.produtos ?? [], [catalogo])
  const totais = calcularTotais(pedido, loja)
  const itemSelecionado = pedido.itens[selecionado]

  // ---------- Pedido guardado no navegador ----------
  useEffect(() => {
    ler('pedido').then((guardado) => {
      if (guardado?.caixa_id === caixa.id) setPedido({ ...PEDIDO_VAZIO, ...guardado.pedido })
      setCarregado(true)
    })
  }, [caixa.id])

  useEffect(() => {
    if (carregado) gravar('pedido', { caixa_id: caixa.id, pedido })
  }, [pedido, carregado, caixa.id])

  // ---------- Tela do cliente ----------
  const enviarCliente = useCallback((mensagem) => {
    ultimaMensagem.current = mensagem
    telaCliente.current?.enviar(mensagem)
  }, [])

  useEffect(() => {
    telaCliente.current = conectarTelaCliente(operador.codigo, (msg) => {
      // A tela do cliente acabou de abrir e pediu o estado atual
      if (msg?.tipo === 'ola' && ultimaMensagem.current) telaCliente.current.enviar(ultimaMensagem.current)
    })
    return () => telaCliente.current?.fechar()
  }, [operador.codigo])

  // Espelha o pedido na tela do cliente a cada mudança
  useEffect(() => {
    if (!carregado || concluida) return
    if (pedido.itens.length === 0) {
      const destaques = produtos.slice(0, 6).map((p) => ({ nome: p.nome, preco: p.preco }))
      enviarCliente({ tipo: 'espera', loja: loja?.nome, destaques })
    } else {
      const t = calcularTotais(pedido, loja)
      enviarCliente({
        tipo: 'pedido',
        loja: loja?.nome,
        itens: pedido.itens.map((i) => ({ nome: i.nome, quantidade: i.quantidade, total: i.quantidade * i.preco - (i.desconto || 0), foto_url: i.foto_url, observacao: i.observacao })),
        descontos: t.descItens + pedido.descontoVenda + t.descResgate,
        total: t.total,
        cliente: pedido.cliente ? pedido.cliente.nome || 'Cliente fidelidade' : null,
      })
    }
  }, [pedido, carregado, concluida, loja, produtos, enviarCliente])

  // ---------- Busca ----------
  // "3*X1" = 3 unidades do produto de código X1
  const partesBusca = busca.match(/^(\d+)\*(.*)$/)
  const quantidadeBusca = partesBusca ? Math.max(parseInt(partesBusca[1], 10), 1) : 1
  const termo = (partesBusca ? partesBusca[2] : busca).trim()

  const resultados = useMemo(() => {
    if (!termo) return []
    const t = normalizar(termo)
    return produtos
      .filter((p) => normalizar(p.nome).includes(t) || normalizar(p.codigo_curto).startsWith(t) || (p.codigo_barras || '').startsWith(termo))
      .slice(0, 8)
  }, [termo, produtos])

  // Grade de botões: mais vendidos ou uma categoria
  const produtosGrade = useMemo(() => {
    if (categoria === 'top') {
      const mais = (catalogo?.mais_vendidos ?? []).map((c) => produtos.find((p) => p.codigo === c)).filter(Boolean)
      return mais.length ? mais : produtos.slice(0, 12)
    }
    return produtos.filter((p) => p.categoria_codigo === categoria)
  }, [categoria, catalogo, produtos])

  const focarBusca = () => setTimeout(() => campoBusca.current?.focus(), 0)

  function mostrarAviso(tipo, texto) {
    setAviso({ tipo, texto })
    clearTimeout(avisoTimer.current)
    avisoTimer.current = setTimeout(() => setAviso(null), 4000)
  }

  // Ao abrir uma janela, tira o foco da busca (as teclas vão só para a janela)
  useEffect(() => {
    if ((modal || concluida) && document.activeElement === campoBusca.current) campoBusca.current.blur()
  }, [modal, concluida])

  // ---------- Ações do pedido ----------
  function adicionar(produto, quantidade = 1) {
    setPedido((atual) => {
      const itens = [...atual.itens]
      // Mesmo produto sem observação/desconto: só soma a quantidade
      const indice = itens.findIndex((i) => i.produto_codigo === produto.codigo && !i.observacao && !i.desconto)
      if (indice >= 0) {
        itens[indice] = { ...itens[indice], quantidade: itens[indice].quantidade + quantidade }
        setSelecionado(indice)
      } else {
        itens.push({ chave: novoId(), produto_codigo: produto.codigo, nome: produto.nome, preco: produto.preco, foto_url: produto.foto_url, quantidade, desconto: 0, observacao: '' })
        setSelecionado(itens.length - 1)
      }
      return { ...atual, itens }
    })

    // Alerta discreto de estoque acabando
    if (produto.controla_estoque) {
      const noPedido = pedido.itens.filter((i) => i.produto_codigo === produto.codigo).reduce((s, i) => s + i.quantidade, 0)
      const restante = produto.estoque_atual - noPedido - quantidade
      if (restante <= produto.estoque_minimo) mostrarAviso('atencao', `${produto.nome} está acabando (estoque: ${Math.max(restante, 0)}).`)
    }
    setBusca('')
    setDestaque(0)
    focarBusca()
  }

  function confirmarBusca() {
    if (!termo) return
    // Leitor de código de barras ou código curto: procura exato primeiro
    const exato = produtos.find((p) => p.codigo_barras === termo || normalizar(p.codigo_curto) === normalizar(termo))
    const escolhido = exato || resultados[destaque]
    if (escolhido) adicionar(escolhido, quantidadeBusca)
    else {
      mostrarAviso('erro', `Produto "${termo}" não encontrado.`)
      setBusca('')
    }
  }

  function mudarQuantidade(indice, diferenca) {
    setPedido((atual) => {
      const itens = atual.itens
        .map((i, j) => (j === indice ? { ...i, quantidade: i.quantidade + diferenca, desconto: Math.min(i.desconto, (i.quantidade + diferenca) * i.preco) } : i))
        .filter((i) => i.quantidade > 0)
      return { ...atual, itens }
    })
    focarBusca()
  }

  function removerItem(indice) {
    if (indice < 0) return
    setPedido((atual) => ({ ...atual, itens: atual.itens.filter((_, j) => j !== indice) }))
    setSelecionado((s) => Math.min(s, pedido.itens.length - 2))
    focarBusca()
  }

  // Desconto: confere o limite antes de aplicar
  function aplicarDesconto(alvo, centavos) {
    const novo =
      alvo === 'item'
        ? { ...pedido, itens: pedido.itens.map((i, j) => (j === selecionado ? { ...i, desconto: centavos } : i)) }
        : { ...pedido, descontoVenda: centavos }
    if (calcularTotais(novo, loja).precisaAutorizacao && !pedido.autorizacao) {
      setDescontoPendente(novo)
      setModal('autorizacao')
      return
    }
    setPedido(novo)
    fecharModal()
  }

  function fecharModal() {
    setModal(null)
    focarBusca()
  }

  // ---------- Finalizar ----------
  async function finalizar(pagamentos) {
    const t = calcularTotais(pedido, loja)
    const senha = await pdv.proximaSenha()
    const pontosResgatados = pedido.resgates * (loja?.pontos_para_resgate || 0)

    // Pacote que vai para o banco (função registrar_venda)
    const venda = {
      id: novoId(),
      caixa_id: caixa.id,
      senha_pedido: senha,
      criado_em: new Date().toISOString(),
      itens: pedido.itens.map((i) => ({ produto_codigo: i.produto_codigo, nome: i.nome, quantidade: i.quantidade, preco: i.preco, desconto: i.desconto || 0, observacao: i.observacao || '' })),
      pagamentos,
      desconto_venda: pedido.descontoVenda,
      desconto_resgate: t.descResgate,
      pontos_resgatados: pontosResgatados,
      cliente_celular: pedido.cliente?.celular || '',
      cliente_nome: pedido.cliente?.nome || '',
      autorizacao: pedido.autorizacao,
    }

    const pago = pagamentos.reduce((s, p) => s + p.valor, 0)
    const pontosEstimados = pedido.cliente ? Math.floor((t.total * (loja?.pontos_por_real ?? 1)) / 100) : 0
    const resumo = {
      subtotal: t.bruto,
      desconto_itens: t.descItens,
      total: t.total,
      troco: pago - t.total,
      pontos_estimados: pontosEstimados,
    }

    await pdv.registrarVenda(venda, resumo) // grava no navegador + entra na fila
    const completa = { ...venda, ...resumo }

    // Comprovante (+ comanda da cozinha, se a loja quiser)
    imprimirVenda(completa)

    // Tela do cliente: confirmação + pontos
    const saldo = pedido.cliente?.pontos != null ? pedido.cliente.pontos - pontosResgatados + pontosEstimados : null
    enviarCliente({
      tipo: 'concluida',
      loja: loja?.nome,
      senha,
      total: t.total,
      troco: completa.troco,
      nome: pedido.cliente?.nome,
      pontos_ganhos: pedido.cliente ? pontosEstimados : null,
      saldo_pontos: saldo,
      faltam: saldo != null && loja ? loja.pontos_para_resgate - (saldo % loja.pontos_para_resgate) : null,
    })

    setModal(null)
    setConcluida(completa)
    setPedido(PEDIDO_VAZIO)
    setSelecionado(-1)
  }

  function imprimirVenda(venda, forcar = false) {
    const vias = []
    if (loja?.imprimir_comprovante || forcar) vias.push(viaComprovante(venda, loja))
    if (loja?.imprimir_comanda && !forcar) vias.push(viaComanda(venda))
    if (vias.length) imprimir(vias)
  }

  const novaVenda = useCallback(() => {
    setConcluida(null)
    focarBusca()
  }, [])

  // ---------- Atalhos de teclado ----------
  // A referência guarda a versão mais nova da função (evita valores "velhos")
  const teclaRef = useRef(null)
  teclaRef.current = (evento) => {
    if (modal || concluida) return
    const { key } = evento

    const acoes = {
      F2: () => focarBusca(),
      F4: () => pedido.itens.length && setModal('desconto'),
      F6: () => removerItem(selecionado),
      F7: () => itemSelecionado && setModal('observacao'),
      F8: () => setModal('cliente'),
      F9: () => setModal('movimento'),
      F10: () => pedido.itens.length && setModal('pagamento'),
    }
    if (acoes[key]) {
      evento.preventDefault()
      acoes[key]()
      return
    }

    if (key === 'ArrowDown' || key === 'ArrowUp') {
      evento.preventDefault()
      const passo = key === 'ArrowDown' ? 1 : -1
      if (termo) setDestaque((d) => Math.min(Math.max(d + passo, 0), Math.max(resultados.length - 1, 0)))
      else setSelecionado((s) => Math.min(Math.max(s + passo, 0), pedido.itens.length - 1))
      return
    }

    // Com a busca vazia: + e - mudam a quantidade, Delete remove
    if (!busca && selecionado >= 0) {
      if (key === '+') {
        evento.preventDefault()
        mudarQuantidade(selecionado, 1)
      } else if (key === '-') {
        evento.preventDefault()
        mudarQuantidade(selecionado, -1)
      } else if (key === 'Delete') {
        evento.preventDefault()
        removerItem(selecionado)
      }
    }

    if (key === 'Escape') {
      setBusca('')
      focarBusca()
    }

    // Qualquer letra digitada fora da busca vai para a busca
    if (key.length === 1 && document.activeElement !== campoBusca.current && !evento.ctrlKey && !evento.metaKey) {
      campoBusca.current?.focus()
    }
  }

  useEffect(() => {
    const ouvir = (e) => teclaRef.current(e)
    window.addEventListener('keydown', ouvir)
    return () => window.removeEventListener('keydown', ouvir)
  }, [])

  // ---------- Tela ----------
  return (
    <div className="venda">
      <header className="venda-topo">
        <div>
          <h1>Caixa</h1>
          <span className="texto-apagado">
            Aberto às {new Date(caixa.aberto_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · {operador.nome}
          </span>
        </div>
        {aviso && <p className={`aviso ${aviso.tipo} venda-aviso`}>{aviso.texto}</p>}
        <button
          type="button"
          className="botao pequeno"
          title={`Para um tablet, abra: ${enderecoTelaCliente(operador.codigo)}`}
          onClick={() => window.open(enderecoTelaCliente(operador.codigo), 'tela-cliente', 'popup,width=1024,height=700')}
        >
          🖥️ Abrir tela do cliente
        </button>
      </header>

      <div className="venda-corpo">
        {/* ===== ESQUERDA: busca e produtos ===== */}
        <section className="venda-produtos">
          <div className="venda-busca">
            <input
              ref={campoBusca}
              className="entrada venda-busca-campo"
              placeholder="Buscar por nome, código ou código de barras  ·  3*H1 = 3 unidades"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value)
                setDestaque(0)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  confirmarBusca()
                }
              }}
              autoFocus
            />
            {resultados.length > 0 && (
              <ul className="venda-resultados" role="listbox">
                {resultados.map((p, i) => (
                  <li key={p.codigo} role="option" aria-selected={i === destaque}>
                    <button type="button" className={i === destaque ? 'ativo' : ''} onMouseDown={(e) => e.preventDefault()} onClick={() => adicionar(p, quantidadeBusca)}>
                      <span className="venda-resultado-codigo">{p.codigo_curto}</span>
                      <span className="venda-resultado-nome">{p.nome}</span>
                      <span>{formatar(p.preco)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="venda-categorias">
            <button type="button" className={categoria === 'top' ? 'ativa' : ''} onClick={() => setCategoria('top')}>
              ⭐ Mais vendidos
            </button>
            {(catalogo?.categorias ?? []).map((c) => (
              <button
                key={c.codigo}
                type="button"
                className={categoria === c.codigo ? 'ativa' : ''}
                style={{ '--cor-categoria': c.cor }}
                onClick={() => setCategoria(c.codigo)}
              >
                {c.nome}
              </button>
            ))}
          </div>

          {!catalogo ? (
            <p className="texto-apagado">Carregando produtos... (sem internet e sem catálogo guardado, conecte uma vez para baixar)</p>
          ) : (
            <div className="venda-grade">
              {produtosGrade.map((p) => (
                <button key={p.codigo} type="button" className="venda-produto" onClick={() => adicionar(p)}>
                  <span className="venda-produto-nome">{p.nome}</span>
                  <span className="venda-produto-rodape">
                    <span className="venda-produto-codigo">{p.codigo_curto}</span>
                    <span className="venda-produto-preco">{formatar(p.preco)}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* ===== DIREITA: pedido ===== */}
        <aside className="venda-pedido">
          <div className="venda-pedido-topo">
            <h2>Pedido</h2>
            {pedido.cliente && (
              <button type="button" className="selo verde" onClick={() => setModal('cliente')}>
                ⭐ {pedido.cliente.nome || pedido.cliente.celular}
              </button>
            )}
          </div>

          <ul className="venda-itens">
            {pedido.itens.length === 0 && <li className="texto-apagado venda-vazio">Digite ou toque nos produtos para começar.</li>}
            {pedido.itens.map((item, i) => (
              <li key={item.chave} className={`venda-item ${i === selecionado ? 'selecionado' : ''}`} onClick={() => setSelecionado(i)}>
                <div className="venda-item-linha">
                  <span className="venda-item-nome">
                    <b>{item.quantidade}×</b> {item.nome}
                  </span>
                  <span className="venda-item-valor">{formatar(item.quantidade * item.preco - (item.desconto || 0))}</span>
                </div>
                {item.observacao && <div className="venda-item-obs">» {item.observacao}</div>}
                {item.desconto > 0 && <div className="venda-item-desc">desconto −{formatar(item.desconto)}</div>}
                {i === selecionado && (
                  <div className="venda-item-botoes">
                    <button type="button" onClick={() => mudarQuantidade(i, -1)} aria-label="Diminuir">−</button>
                    <button type="button" onClick={() => mudarQuantidade(i, 1)} aria-label="Aumentar">+</button>
                    <button type="button" onClick={() => setModal('observacao')}>Obs.</button>
                    <button type="button" onClick={() => removerItem(i)}>Remover</button>
                  </div>
                )}
              </li>
            ))}
          </ul>

          <div className="venda-totais">
            <div className="venda-total-linha">
              <span>Subtotal</span>
              <span>{formatar(totais.bruto - totais.descItens)}</span>
            </div>
            {pedido.descontoVenda > 0 && (
              <div className="venda-total-linha">
                <span>Desconto na venda</span>
                <span>−{formatar(pedido.descontoVenda)}</span>
              </div>
            )}
            {totais.descResgate > 0 && (
              <div className="venda-total-linha">
                <span>Resgate de pontos</span>
                <span>−{formatar(totais.descResgate)}</span>
              </div>
            )}
            <div className="venda-total">
              <span>Total</span>
              <strong>{formatar(totais.total)}</strong>
            </div>
            <button type="button" className="botao principal grande" disabled={!pedido.itens.length} onClick={() => setModal('pagamento')}>
              Pagar <kbd>F10</kbd>
            </button>
          </div>
        </aside>
      </div>

      {/* ===== Rodapé com os atalhos ===== */}
      <footer className="venda-atalhos">
        <span><kbd>F2</kbd> Buscar</span>
        <span><kbd>↑</kbd><kbd>↓</kbd> Itens</span>
        <span><kbd>+</kbd><kbd>−</kbd> Quantidade</span>
        <span><kbd>F4</kbd> Desconto</span>
        <span><kbd>F6</kbd> Remover</span>
        <span><kbd>F7</kbd> Observação</span>
        <span><kbd>F8</kbd> Cliente</span>
        <span><kbd>F9</kbd> Sangria</span>
        <span><kbd>F10</kbd> Pagar</span>
        <span><kbd>Esc</kbd> Voltar</span>
      </footer>

      {/* ===== Janelas ===== */}
      {modal === 'pagamento' && (
        <ModalPagamento total={totais.total} loja={loja} aoFechar={fecharModal} aoConcluir={finalizar} enviarCliente={enviarCliente} />
      )}
      {modal === 'desconto' && (
        <ModalDesconto
          itemSelecionado={itemSelecionado}
          descontoVendaAtual={pedido.descontoVenda}
          maximoVenda={totais.bruto - totais.descItens - totais.descResgate - pedido.descontoVenda}
          aoAplicar={aplicarDesconto}
          aoFechar={fecharModal}
        />
      )}
      {modal === 'autorizacao' && (
        <ModalAutorizacao
          motivo={`Desconto acima de ${loja?.desconto_max_pct ?? 10}% precisa da senha do dono.`}
          aoFechar={() => {
            setDescontoPendente(null)
            fecharModal()
          }}
          aoAutorizar={(token, dono) => {
            setPedido({ ...descontoPendente, autorizacao: token })
            setDescontoPendente(null)
            mostrarAviso('sucesso', `Desconto autorizado por ${dono}.`)
            fecharModal()
          }}
        />
      )}
      {modal === 'observacao' && itemSelecionado && (
        <ModalObservacao
          item={itemSelecionado}
          aoFechar={fecharModal}
          aoSalvar={(texto) => {
            setPedido({ ...pedido, itens: pedido.itens.map((i, j) => (j === selecionado ? { ...i, observacao: texto } : i)) })
            fecharModal()
          }}
        />
      )}
      {modal === 'cliente' && (
        <ModalCliente
          clienteAtual={pedido.cliente}
          resgatesAtuais={pedido.resgates}
          loja={loja}
          aoFechar={fecharModal}
          aoRemover={() => {
            setPedido({ ...pedido, cliente: null, resgates: 0 })
            fecharModal()
          }}
          aoSalvar={(cliente, resgates) => {
            setPedido({ ...pedido, cliente, resgates })
            fecharModal()
          }}
        />
      )}
      {modal === 'movimento' && (
        <ModalMovimento
          aoFechar={fecharModal}
          aoSalvar={async (tipo, valor, motivo) => {
            await pdv.registrarMovimento(tipo, valor, motivo)
            mostrarAviso('sucesso', `${tipo === 'sangria' ? 'Sangria' : 'Suprimento'} de ${formatar(valor)} registrado.`)
            fecharModal()
          }}
        />
      )}
      {concluida && <ModalConcluida venda={concluida} aoNovaVenda={novaVenda} aoReimprimir={() => imprimirVenda(concluida, true)} />}
    </div>
  )
}

export default Caixa
