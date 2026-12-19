// Aba "Estoque": entrada de mercadoria (soma) e ajuste por contagem (define o valor certo).
// Cada movimento fica no histórico (tabela movimentos_estoque).
import { useEffect, useState } from 'react'
import { chamarFuncao } from '../../lib/api'
import { paraCentavos } from '../../lib/dinheiro'

function Estoque({ aoMudar }) {
  const [produtos, setProdutos] = useState([])
  const [form, setForm] = useState({ produto: '', tipo: 'entrada', quantidade: '', custo: '', motivo: '' })
  const [mensagem, setMensagem] = useState(null)

  async function carregar() {
    const { dados } = await chamarFuncao('admin_produtos')
    if (dados) setProdutos(dados.filter((p) => p.controla_estoque))
  }

  useEffect(() => {
    carregar()
  }, [])

  async function enviar(evento) {
    evento.preventDefault()
    const quantidade = parseInt(form.quantidade, 10)
    if (!form.produto || Number.isNaN(quantidade)) return setMensagem({ tipo: 'erro', texto: 'Escolha o produto e a quantidade.' })

    const { dados, erro } = await chamarFuncao('admin_movimentar_estoque', {
      p_produto: Number(form.produto),
      p_tipo: form.tipo,
      p_quantidade: quantidade,
      p_custo: paraCentavos(form.custo),
      p_motivo: form.motivo,
    })
    if (erro) return setMensagem({ tipo: 'erro', texto: erro })

    const nome = produtos.find((p) => String(p.codigo) === String(form.produto))?.nome
    setMensagem({ tipo: 'sucesso', texto: `${nome}: estoque agora é ${dados}.` })
    setForm({ ...form, quantidade: '', custo: '', motivo: '' })
    carregar()
    aoMudar()
  }

  const baixos = produtos.filter((p) => p.estoque_atual <= p.estoque_minimo)

  return (
    <section>
      <form className="cartao prod-form" onSubmit={enviar}>
        <div className="opcoes-linha">
          <button type="button" className={`botao ${form.tipo === 'entrada' ? 'principal' : ''}`} onClick={() => setForm({ ...form, tipo: 'entrada' })}>
            Entrada de mercadoria (+)
          </button>
          <button type="button" className={`botao ${form.tipo === 'ajuste' ? 'principal' : ''}`} onClick={() => setForm({ ...form, tipo: 'ajuste' })}>
            Ajuste por contagem (=)
          </button>
        </div>
        <div className="grade-campos">
          <label className="campo">
            Produto
            <select value={form.produto} onChange={(e) => setForm({ ...form, produto: e.target.value })}>
              <option value="">Escolha...</option>
              {produtos.map((p) => <option key={p.codigo} value={p.codigo}>{p.nome} (hoje: {p.estoque_atual})</option>)}
            </select>
          </label>
          <label className="campo">
            {form.tipo === 'entrada' ? 'Quantidade que chegou' : 'Quantidade contada na prateleira'}
            <input inputMode="numeric" value={form.quantidade} onChange={(e) => setForm({ ...form, quantidade: e.target.value })} />
          </label>
          {form.tipo === 'entrada' && (
            <label className="campo">Custo por unidade (R$, opcional)<input inputMode="decimal" value={form.custo} onChange={(e) => setForm({ ...form, custo: e.target.value })} /></label>
          )}
          <label className="campo">Motivo / nota<input value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} placeholder="ex.: NF 1234 do fornecedor" /></label>
        </div>
        <div className="modal-acoes">
          <button type="submit" className="botao principal">Registrar</button>
        </div>
      </form>

      {mensagem && <p className={`aviso ${mensagem.tipo}`} style={{ marginTop: 12 }}>{mensagem.texto}</p>}

      <h2 className="secao-titulo">Abaixo do mínimo ({baixos.length})</h2>
      <div className="tabela-caixa">
        <table className="tabela">
          <thead><tr><th>Produto</th><th className="direita">Estoque</th><th className="direita">Mínimo</th></tr></thead>
          <tbody>
            {baixos.map((p) => (
              <tr key={p.codigo}><td>{p.nome}</td><td className="direita"><span className="selo vermelho">{p.estoque_atual}</span></td><td className="direita">{p.estoque_minimo}</td></tr>
            ))}
          </tbody>
        </table>
        {!baixos.length && <p className="texto-apagado" style={{ padding: 14 }}>Nenhum produto abaixo do mínimo. 👍</p>}
      </div>
    </section>
  )
}

export default Estoque
