// Aba "Categorias": criar, renomear, mudar ordem e cor, ativar/desativar
import { useEffect, useState } from 'react'
import { chamarFuncao } from '../../lib/api'

const CORES = ['#f97316', '#ef4444', '#eab308', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#14b8a6']

function Categorias({ aoMudar }) {
  const [categorias, setCategorias] = useState([])
  const [form, setForm] = useState(null)
  const [mensagem, setMensagem] = useState(null)

  async function carregar() {
    const { dados, erro } = await chamarFuncao('admin_categorias')
    if (erro) setMensagem({ tipo: 'erro', texto: erro })
    else setCategorias(dados)
  }

  useEffect(() => {
    carregar()
  }, [])

  async function salvar(categoria) {
    const { erro } = await chamarFuncao('admin_salvar_categoria', { c: categoria })
    if (erro) return setMensagem({ tipo: 'erro', texto: erro })
    setMensagem(null)
    setForm(null)
    await carregar()
    aoMudar()
  }

  // Troca a posição com a vizinha (setas ↑ ↓)
  async function mover(indice, direcao) {
    const destino = indice + direcao
    if (destino < 0 || destino >= categorias.length) return
    // Troca as duas de lugar e renumera todas (1, 2, 3...)
    const nova = [...categorias]
    ;[nova[indice], nova[destino]] = [nova[destino], nova[indice]]
    for (let i = 0; i < nova.length; i++) {
      if (nova[i].ordem !== i + 1) await chamarFuncao('admin_salvar_categoria', { c: { ...nova[i], ordem: i + 1 } })
    }
    await carregar()
    aoMudar()
  }

  return (
    <section>
      <div className="prod-barra">
        <p className="texto-apagado">A ordem aqui é a ordem das abas no caixa.</p>
        <button type="button" className="botao principal" onClick={() => setForm({ codigo: null, nome: '', cor: CORES[0], ativo: true, ordem: categorias.length + 1 })}>
          + Nova categoria
        </button>
      </div>

      {mensagem && <p className={`aviso ${mensagem.tipo}`}>{mensagem.texto}</p>}

      {form && (
        <form
          className="cartao prod-form"
          onSubmit={(e) => {
            e.preventDefault()
            salvar(form)
          }}
        >
          <div className="grade-campos">
            <label className="campo">Nome<input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} required autoFocus /></label>
            <div className="campo">
              Cor
              <div className="cat-cores">
                {CORES.map((cor) => (
                  <button key={cor} type="button" className={`cat-cor ${form.cor === cor ? 'ativa' : ''}`} style={{ background: cor }} onClick={() => setForm({ ...form, cor })} aria-label={cor} />
                ))}
              </div>
            </div>
            <label className="campo-check"><input type="checkbox" checked={form.ativo} onChange={(e) => setForm({ ...form, ativo: e.target.checked })} /> Ativa (aparece no caixa)</label>
          </div>
          <div className="modal-acoes">
            <button type="button" className="botao" onClick={() => setForm(null)}>Cancelar</button>
            <button type="submit" className="botao principal">Salvar</button>
          </div>
        </form>
      )}

      <div className="tabela-caixa">
        <table className="tabela">
          <thead>
            <tr><th>Ordem</th><th>Categoria</th><th className="direita">Produtos</th><th>Situação</th><th className="acoes">Ações</th></tr>
          </thead>
          <tbody>
            {categorias.map((c, i) => (
              <tr key={c.codigo} className={c.ativo ? '' : 'linha-apagada'}>
                <td>
                  <button type="button" className="botao pequeno" disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Subir">↑</button>{' '}
                  <button type="button" className="botao pequeno" disabled={i === categorias.length - 1} onClick={() => mover(i, 1)} aria-label="Descer">↓</button>
                </td>
                <td><span className="cat-bolinha" style={{ background: c.cor }} /> {c.nome}</td>
                <td className="direita">{c.qtd_produtos}</td>
                <td>{c.ativo ? <span className="selo verde">Ativa</span> : <span className="selo cinza">Desativada</span>}</td>
                <td className="acoes">
                  <button type="button" className="botao pequeno" onClick={() => setForm({ ...c })}>Editar</button>
                  <button type="button" className="botao pequeno" onClick={() => salvar({ ...c, ativo: !c.ativo })}>{c.ativo ? 'Desativar' : 'Ativar'}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default Categorias
