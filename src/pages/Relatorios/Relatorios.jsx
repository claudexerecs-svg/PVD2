// Tela de Relatórios: produtos vendidos em um período
import { useEffect, useState } from 'react'
import { chamarFuncao } from '../../lib/api'
// Reaproveita os estilos de tabela da página de Produtos
import '../Produtos/Produtos.css'
import './Relatorios.css'

function formatarPreco(valor) {
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

// Data de hoje no formato do input de data: "2026-12-18"
function hoje() {
  const d = new Date()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mes}-${dia}`
}

function Relatorios() {
  // Período do relatório (começa no dia de hoje)
  const [inicio, setInicio] = useState(hoje())
  const [fim, setFim] = useState(hoje())

  const [linhas, setLinhas] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  // Busca o relatório sempre que as datas mudam
  useEffect(() => {
    async function carregar() {
      setCarregando(true)
      setErro('')

      // Função do Supabase que soma as vendas por produto (só admin e dev)
      const { dados, erro: erroFuncao } = await chamarFuncao('relatorio_produtos', {
        p_inicio: inicio,
        p_fim: fim,
      })

      if (erroFuncao) {
        setErro(erroFuncao)
        setLinhas([])
      } else {
        setLinhas(dados)
      }
      setCarregando(false)
    }

    carregar()
  }, [inicio, fim])

  // Totais do período
  const totalItens = linhas.reduce((soma, l) => soma + Number(l.quantidade), 0)
  const totalValor = linhas.reduce((soma, l) => soma + Number(l.total), 0)

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Relatório de produtos</h1>
          <p>Quantidade e valor vendido por produto no período</p>
        </div>

        {/* Filtro de datas */}
        <div className="relatorio-filtros">
          <label>
            De
            <input className="pagina-data" type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} />
          </label>
          <label>
            Até
            <input className="pagina-data" type="date" value={fim} onChange={(e) => setFim(e.target.value)} />
          </label>
        </div>
      </header>

      {/* Cartões de resumo */}
      <div className="relatorio-resumo">
        <div className="relatorio-cartao">
          <span>Itens vendidos</span>
          <strong>{totalItens}</strong>
        </div>
        <div className="relatorio-cartao">
          <span>Faturamento</span>
          <strong>{formatarPreco(totalValor)}</strong>
        </div>
      </div>

      {erro && <p className="pagina-erro">{erro}</p>}

      <div className="pagina-tabela-caixa">
        <table className="pagina-tabela">
          <thead>
            <tr>
              <th>Produto</th>
              <th>Categoria</th>
              <th className="direita">Qtd.</th>
              <th className="direita">Total</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.produto}>
                <td>{l.produto}</td>
                <td>{l.categoria}</td>
                <td className="direita">{l.quantidade}</td>
                <td className="direita">{formatarPreco(l.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {carregando && <p className="pagina-aviso">Carregando...</p>}
        {!carregando && linhas.length === 0 && !erro && (
          <p className="pagina-aviso">Nenhuma venda neste período.</p>
        )}
      </div>
    </div>
  )
}

export default Relatorios
