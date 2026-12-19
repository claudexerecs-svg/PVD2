// PAINEL DO DONO: entender o dia em 10 segundos.
// Quanto vendi? Quanto foi em Pix? O caixa bateu? O que está acabando?
// Os números já vêm somados do banco (função "painel"), sem baixar todas as vendas.
import { useEffect, useState } from 'react'
import { chamarFuncao } from '../../lib/api'
import { formatar } from '../../lib/dinheiro'
import { dataLocal } from '../../lib/id'
import './Painel.css'

const NOME_FORMA = { dinheiro: 'Dinheiro', pix: 'Pix', credito: 'Crédito', debito: 'Débito', vr: 'Vale-refeição' }
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

// Períodos do filtro -> datas de início e fim
function periodo(chave) {
  const hoje = new Date()
  const dia = (deslocamento) => {
    const d = new Date(hoje)
    d.setDate(d.getDate() + deslocamento)
    return dataLocal(d)
  }
  if (chave === 'ontem') return [dia(-1), dia(-1)]
  if (chave === '7dias') return [dia(-6), dia(0)]
  if (chave === 'mes') return [dataLocal(new Date(hoje.getFullYear(), hoje.getMonth(), 1)), dia(0)]
  return [dia(0), dia(0)]
}

// Copiloto: transforma números em 3 frases simples (sem IA, só contas)
function frasesCopiloto(c) {
  const frases = []
  if (c?.acabando && c.acabando.dias <= 3) {
    frases.push(`⚠️ ${c.acabando.nome} acaba em ~${String(c.acabando.dias).replace('.', ',')} dia(s) no ritmo atual. Hora de repor.`)
  }
  if (c && (c.hoje_ate_agora > 0 || c.semana_passada_ate_agora > 0)) {
    if (c.semana_passada_ate_agora > 0) {
      const pct = Math.round(((c.hoje_ate_agora - c.semana_passada_ate_agora) / c.semana_passada_ate_agora) * 100)
      frases.push(
        `📈 Hoje você vendeu ${formatar(c.hoje_ate_agora)}, ${Math.abs(pct)}% ${pct >= 0 ? 'a mais' : 'a menos'} que na ${DIAS[c.dia_semana]} passada até este horário.`,
      )
    } else {
      frases.push(`📈 Hoje você já vendeu ${formatar(c.hoje_ate_agora)}.`)
    }
  }
  if (c?.mais_lucrativo) {
    frases.push(
      c.mais_lucrativo.tem_custo
        ? `💰 Produto mais lucrativo da semana: ${c.mais_lucrativo.nome} (${formatar(c.mais_lucrativo.valor)} de lucro). Sugira no caixa!`
        : `💰 Campeão de faturamento da semana: ${c.mais_lucrativo.nome} (${formatar(c.mais_lucrativo.valor)}).`,
    )
  }
  if (frases.length === 0) frases.push('Ainda não há vendas suficientes para dicas. Elas aparecem conforme o movimento.')
  return frases
}

// Gráfico de barras horizontais simples (uma série = uma cor só)
function Barras({ linhas, rotulo, valor, formatarValor = formatar }) {
  const maior = Math.max(...linhas.map(valor), 1)
  return (
    <div className="barras" role="table">
      {linhas.map((l, i) => (
        <div key={i} className="barras-linha" role="row" title={`${rotulo(l)}: ${formatarValor(valor(l))}`}>
          <span className="barras-rotulo" role="cell">{rotulo(l)}</span>
          <span className="barras-trilho" role="cell">
            <span className="barras-barra" style={{ width: `${(valor(l) / maior) * 100}%` }} />
          </span>
          <span className="barras-valor" role="cell">{formatarValor(valor(l))}</span>
        </div>
      ))}
    </div>
  )
}

function Painel() {
  const [filtro, setFiltro] = useState('hoje')
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState('')
  const [caixaAberto, setCaixaAberto] = useState(null)

  useEffect(() => {
    let ativo = true
    async function carregar() {
      const [inicio, fim] = periodo(filtro)
      const { dados: resposta, erro: erroFuncao } = await chamarFuncao('painel', { p_inicio: inicio, p_fim: fim })
      if (!ativo) return
      if (erroFuncao) setErro(erroFuncao)
      else {
        setErro('')
        setDados(resposta)
      }
    }
    carregar()
    const intervalo = setInterval(carregar, 60000) // atualiza sozinho a cada minuto
    return () => {
      ativo = false
      clearInterval(intervalo)
    }
  }, [filtro])

  const r = dados?.resumo
  const variacao = dados && dados.anterior.total > 0 ? Math.round(((r.total - dados.anterior.total) / dados.anterior.total) * 100) : null

  // Vendas por hora: preenche as horas sem venda com zero (das 10h às 23h ou o que houver)
  const horas = dados?.por_hora ?? []
  const primeira = Math.min(10, ...horas.map((h) => h.hora))
  const ultima = Math.max(23, ...horas.map((h) => h.hora))
  const porHora = Array.from({ length: ultima - primeira + 1 }, (_, i) => {
    const hora = primeira + i
    return horas.find((h) => h.hora === hora) ?? { hora, total: 0, vendas: 0 }
  })
  const maiorHora = Math.max(...porHora.map((h) => h.total), 1)

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Painel do dono</h1>
          <p>Atualiza sozinho a cada minuto.</p>
        </div>
        {/* Filtro de período (uma linha, acima de tudo) */}
        <div className="painel-filtro" role="group" aria-label="Período">
          {[
            ['hoje', 'Hoje'],
            ['ontem', 'Ontem'],
            ['7dias', '7 dias'],
            ['mes', 'Mês'],
          ].map(([chave, nome]) => (
            <button key={chave} type="button" className={filtro === chave ? 'ativo' : ''} onClick={() => setFiltro(chave)}>
              {nome}
            </button>
          ))}
        </div>
      </header>

      {erro && <p className="aviso erro">{erro}</p>}
      {!dados && !erro && <p className="texto-apagado">Carregando...</p>}

      {dados && (
        <>
          {/* Copiloto: 3 frases no topo */}
          <div className="copiloto">
            {frasesCopiloto(dados.copiloto).map((f, i) => (
              <p key={i}>{f}</p>
            ))}
          </div>

          {/* Números principais */}
          <div className="cartoes">
            <div className="cartao cartao-numero">
              <span>Total vendido</span>
              <strong>{formatar(r.total)}</strong>
              {variacao !== null && (
                <small className={variacao >= 0 ? 'painel-sobe' : 'painel-desce'}>
                  {variacao >= 0 ? '▲' : '▼'} {Math.abs(variacao)}% vs. período anterior ({formatar(dados.anterior.total)})
                </small>
              )}
            </div>
            <div className="cartao cartao-numero">
              <span>Vendas</span>
              <strong>{r.vendas}</strong>
              <small>{dados.anterior.vendas} no período anterior</small>
            </div>
            <div className="cartao cartao-numero">
              <span>Ticket médio</span>
              <strong>{formatar(r.ticket_medio)}</strong>
            </div>
            <div className="cartao cartao-numero">
              <span>Descontos dados</span>
              <strong>{formatar(r.descontos)}</strong>
              <small>{dados.canceladas.length} venda(s) cancelada(s)</small>
            </div>
          </div>

          <div className="painel-grade">
            {/* Por forma de pagamento */}
            <section className="cartao">
              <h2 className="painel-titulo">Por forma de pagamento</h2>
              {dados.por_forma.length ? (
                <Barras linhas={dados.por_forma} rotulo={(l) => NOME_FORMA[l.forma]} valor={(l) => Number(l.total)} />
              ) : (
                <p className="texto-apagado">Sem vendas no período.</p>
              )}
            </section>

            {/* Estoque baixo */}
            <section className="cartao">
              <h2 className="painel-titulo">⚠️ Estoque baixo</h2>
              {dados.estoque_baixo.length ? (
                <ul className="painel-lista">
                  {dados.estoque_baixo.map((p) => (
                    <li key={p.nome}>
                      <span>{p.nome}</span>
                      <span className="selo vermelho">{p.estoque_atual} (mín. {p.estoque_minimo})</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="texto-apagado">Nada abaixo do mínimo. 👍</p>
              )}
            </section>
          </div>

          {/* Vendas por hora (horário de pico) */}
          <section className="cartao" style={{ marginTop: 12 }}>
            <h2 className="painel-titulo">Vendas por hora</h2>
            <div className="colunas" role="table" aria-label="Vendas por hora">
              {porHora.map((h) => (
                <div key={h.hora} className="colunas-item" role="row" title={`${h.hora}h: ${formatar(h.total)} em ${h.vendas} venda(s)`}>
                  <span className="colunas-valor" role="cell">{h.total > 0 && h.total === maiorHora ? formatar(h.total) : ''}</span>
                  <span className="colunas-trilho" role="cell">
                    <span className="colunas-barra" style={{ height: `${(h.total / maiorHora) * 100}%` }} />
                  </span>
                  <span className="colunas-rotulo" role="cell">{h.hora}h</span>
                </div>
              ))}
            </div>
          </section>

          {/* Mais vendidos */}
          <h2 className="secao-titulo">Mais vendidos</h2>
          <div className="tabela-caixa">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Produto</th>
                  <th className="direita">Quantidade</th>
                  <th className="direita">Faturamento</th>
                  <th className="direita">Lucro estimado</th>
                </tr>
              </thead>
              <tbody>
                {dados.mais_vendidos.map((p) => (
                  <tr key={p.nome}>
                    <td>{p.nome}</td>
                    <td className="direita">{p.quantidade}</td>
                    <td className="direita">{formatar(p.faturamento)}</td>
                    <td className="direita">{p.lucro != null ? formatar(p.lucro) : '— (sem custo)'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!dados.mais_vendidos.length && <p className="texto-apagado" style={{ padding: 14 }}>Sem vendas no período.</p>}
          </div>

          {/* Histórico de caixas */}
          <h2 className="secao-titulo">Caixas</h2>
          <div className="tabela-caixa">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Operador</th>
                  <th>Abertura</th>
                  <th>Fechamento</th>
                  <th className="direita">Vendido</th>
                  <th className="direita">Sangrias</th>
                  <th>Resultado</th>
                </tr>
              </thead>
              <tbody>
                {dados.caixas.map((c) => (
                  <LinhaCaixa key={c.id} caixa={c} aberto={caixaAberto === c.id} aoClicar={() => setCaixaAberto(caixaAberto === c.id ? null : c.id)} />
                ))}
              </tbody>
            </table>
            {!dados.caixas.length && <p className="texto-apagado" style={{ padding: 14 }}>Nenhum caixa no período.</p>}
          </div>

          {/* Canceladas */}
          <h2 className="secao-titulo">Vendas canceladas</h2>
          <div className="tabela-caixa">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Nº</th>
                  <th>Quando</th>
                  <th>Operador</th>
                  <th>Cancelada por</th>
                  <th>Motivo</th>
                  <th className="direita">Total</th>
                </tr>
              </thead>
              <tbody>
                {dados.canceladas.map((v) => (
                  <tr key={v.numero}>
                    <td>{v.numero}</td>
                    <td>{new Date(v.cancelado_em).toLocaleString('pt-BR')}</td>
                    <td>{v.operador}</td>
                    <td>{v.cancelado_por}</td>
                    <td>{v.motivo}</td>
                    <td className="direita">{formatar(v.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!dados.canceladas.length && <p className="texto-apagado" style={{ padding: 14 }}>Nenhum cancelamento. 👍</p>}
          </div>
        </>
      )}
    </div>
  )
}

// Linha do caixa: clique para ver o detalhe (esperado × contado e movimentos)
function LinhaCaixa({ caixa: c, aberto, aoClicar }) {
  const formas = ['dinheiro', 'pix', 'credito', 'debito', 'vr']
  return (
    <>
      <tr onClick={aoClicar} style={{ cursor: 'pointer' }}>
        <td>{aberto ? '▾' : '▸'} {c.operador}</td>
        <td>{new Date(c.aberto_em).toLocaleString('pt-BR')}</td>
        <td>{c.fechado_em ? new Date(c.fechado_em).toLocaleString('pt-BR') : '—'}</td>
        <td className="direita">{formatar(c.vendido)}</td>
        <td className="direita">{formatar(c.sangrias)}</td>
        <td>
          {c.status === 'aberto' ? (
            <span className="selo amarelo">Aberto</span>
          ) : c.diferenca === 0 ? (
            <span className="selo verde">Bateu</span>
          ) : (
            <span className="selo vermelho">{c.diferenca > 0 ? 'Sobrou' : 'Faltou'} {formatar(Math.abs(c.diferenca))}</span>
          )}
        </td>
      </tr>
      {aberto && (
        <tr>
          <td colSpan={6} className="painel-detalhe">
            <div>Fundo de troco {formatar(c.fundo_troco)} · Suprimentos {formatar(c.suprimentos)} · Sangrias {formatar(c.sangrias)}</div>
            {c.esperado && (
              <div className="painel-detalhe-formas">
                {formas.map((f) => (
                  <span key={f}>
                    {NOME_FORMA[f]}: esperado {formatar(c.esperado[f])} · contado {formatar(c.contado?.[f] || 0)}
                  </span>
                ))}
              </div>
            )}
            {(c.movimentos || []).map((m, i) => (
              <div key={i} className="texto-apagado">
                {new Date(m.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · {m.tipo} de {formatar(m.valor)} · {m.motivo}
              </div>
            ))}
          </td>
        </tr>
      )}
    </>
  )
}

export default Painel
