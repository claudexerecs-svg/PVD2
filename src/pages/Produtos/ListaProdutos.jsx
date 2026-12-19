// Aba "Produtos": lista com busca, cadastro, edição e ativar/desativar
import { useEffect, useState } from 'react'
import { chamarFuncao } from '../../lib/api'
import { formatar, paraCentavos, paraTexto } from '../../lib/dinheiro'

const VAZIO = {
  codigo: null, nome: '', categoria_codigo: '', preco: '', custo: '', codigo_curto: '', codigo_barras: '',
  foto_url: '', controla_estoque: true, estoque_inicial: '', estoque_minimo: '', ativo: true, ncm: '', cfop: '', cest: '',
}

function ListaProdutos({ aoMudar }) {
  const [produtos, setProdutos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [busca, setBusca] = useState('')
  const [form, setForm] = useState(null)
  const [mensagem, setMensagem] = useState(null)
  const [salvando, setSalvando] = useState(false)

  async function carregar() {
    const [p, c] = await Promise.all([chamarFuncao('admin_produtos'), chamarFuncao('admin_categorias')])
    if (p.erro) setMensagem({ tipo: 'erro', texto: p.erro })
    else setProdutos(p.dados)
    if (c.dados) setCategorias(c.dados)
  }

  useEffect(() => {
    carregar()
  }, [])

  // Abre o formulário convertendo centavos para texto ("12,50")
  function editar(p) {
    setForm({
      ...VAZIO,
      ...p,
      preco: paraTexto(p.preco),
      custo: p.custo ? paraTexto(p.custo) : '',
      codigo_curto: p.codigo_curto || '',
      codigo_barras: p.codigo_barras || '',
      foto_url: p.foto_url || '',
      estoque_minimo: String(p.estoque_minimo ?? ''),
      ncm: p.ncm || '',
      cfop: p.cfop || '',
      cest: p.cest || '',
    })
    setMensagem(null)
  }

  async function salvar(dados) {
    const preco = paraCentavos(dados.preco)
    if (preco === null) return setMensagem({ tipo: 'erro', texto: 'Preço inválido. Use o formato 12,50' })

    setSalvando(true)
    const { erro } = await chamarFuncao('admin_salvar_produto', {
      p: {
        ...dados,
        preco, // guardado em centavos: "12,50" -> 1250
        custo: paraCentavos(dados.custo) ?? 0,
        categoria_codigo: Number(dados.categoria_codigo) || null,
        estoque_inicial: parseInt(dados.estoque_inicial, 10) || 0,
        estoque_minimo: parseInt(dados.estoque_minimo, 10) || 0,
      },
    })
    setSalvando(false)
    if (erro) return setMensagem({ tipo: 'erro', texto: erro })

    setMensagem({ tipo: 'sucesso', texto: `"${dados.nome}" salvo.` })
    setForm(null)
    carregar()
    aoMudar()
  }

  const mudar = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }))
  const filtrados = produtos.filter((p) =>
    `${p.nome} ${p.categoria} ${p.codigo_curto || ''} ${p.codigo_barras || ''}`.toLowerCase().includes(busca.toLowerCase()),
  )

  return (
    <section>
      <div className="prod-barra">
        <input className="entrada" style={{ width: 300 }} placeholder="Buscar produto, categoria ou código..." value={busca} onChange={(e) => setBusca(e.target.value)} />
        <button type="button" className="botao principal" onClick={() => setForm({ ...VAZIO, categoria_codigo: categorias[0]?.codigo ?? '' })}>
          + Novo produto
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
          <h3>{form.codigo ? `Editar: ${form.nome}` : 'Novo produto'}</h3>
          <div className="grade-campos">
            <label className="campo">Nome<input value={form.nome} onChange={(e) => mudar('nome', e.target.value)} required autoFocus /></label>
            <label className="campo">
              Categoria
              <select value={form.categoria_codigo} onChange={(e) => mudar('categoria_codigo', e.target.value)} required>
                <option value="">Escolha...</option>
                {categorias.map((c) => <option key={c.codigo} value={c.codigo}>{c.nome}{c.ativo ? '' : ' (desativada)'}</option>)}
              </select>
            </label>
            <label className="campo">Preço de venda (R$)<input inputMode="decimal" placeholder="12,50" value={form.preco} onChange={(e) => mudar('preco', e.target.value)} required /></label>
            <label className="campo">Custo (R$) · para o lucro<input inputMode="decimal" placeholder="0,00" value={form.custo} onChange={(e) => mudar('custo', e.target.value)} /></label>
            <label className="campo">Código curto (ex.: H1)<input value={form.codigo_curto} onChange={(e) => mudar('codigo_curto', e.target.value)} /></label>
            <label className="campo">Código de barras<input value={form.codigo_barras} onChange={(e) => mudar('codigo_barras', e.target.value)} /></label>
            <label className="campo">Foto (endereço da imagem)<input placeholder="https://..." value={form.foto_url} onChange={(e) => mudar('foto_url', e.target.value)} /></label>
            {!form.codigo && (
              <label className="campo">Estoque inicial<input inputMode="numeric" value={form.estoque_inicial} onChange={(e) => mudar('estoque_inicial', e.target.value)} disabled={!form.controla_estoque} /></label>
            )}
            <label className="campo">Estoque mínimo (alerta)<input inputMode="numeric" value={form.estoque_minimo} onChange={(e) => mudar('estoque_minimo', e.target.value)} disabled={!form.controla_estoque} /></label>
          </div>

          <div className="prod-checks">
            <label className="campo-check"><input type="checkbox" checked={form.controla_estoque} onChange={(e) => mudar('controla_estoque', e.target.checked)} /> Controlar estoque (desmarque para itens feitos na hora)</label>
            <label className="campo-check"><input type="checkbox" checked={form.ativo} onChange={(e) => mudar('ativo', e.target.checked)} /> À venda no caixa</label>
          </div>

          <details className="prod-fiscal">
            <summary>Campos fiscais (para a nota fiscal no futuro)</summary>
            <div className="grade-campos">
              <label className="campo">NCM<input value={form.ncm} onChange={(e) => mudar('ncm', e.target.value)} /></label>
              <label className="campo">CFOP<input value={form.cfop} onChange={(e) => mudar('cfop', e.target.value)} /></label>
              <label className="campo">CEST<input value={form.cest} onChange={(e) => mudar('cest', e.target.value)} /></label>
            </div>
          </details>

          <div className="modal-acoes">
            <button type="button" className="botao" onClick={() => setForm(null)}>Cancelar</button>
            <button type="submit" className="botao principal" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar'}</button>
          </div>
        </form>
      )}

      <div className="tabela-caixa">
        <table className="tabela">
          <thead>
            <tr>
              <th>Código</th>
              <th>Produto</th>
              <th>Categoria</th>
              <th className="direita">Preço</th>
              <th className="direita">Custo</th>
              <th className="direita">Estoque</th>
              <th>Situação</th>
              <th className="acoes">Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtrados.map((p) => (
              <tr key={p.codigo} className={p.ativo ? '' : 'linha-apagada'}>
                <td><code>{p.codigo_curto || '—'}</code></td>
                <td>{p.nome}</td>
                <td>{p.categoria}</td>
                <td className="direita">{formatar(p.preco)}</td>
                <td className="direita">{p.custo ? formatar(p.custo) : '—'}</td>
                <td className="direita">
                  {p.controla_estoque ? (
                    <span className={p.estoque_atual <= p.estoque_minimo ? 'selo vermelho' : ''}>{p.estoque_atual}</span>
                  ) : (
                    <span className="texto-apagado">não controla</span>
                  )}
                </td>
                <td>{p.ativo ? <span className="selo verde">À venda</span> : <span className="selo cinza">Desativado</span>}</td>
                <td className="acoes">
                  <button type="button" className="botao pequeno" onClick={() => editar(p)}>Editar</button>
                  <button type="button" className="botao pequeno" onClick={() => salvar({ ...p, preco: paraTexto(p.preco), custo: paraTexto(p.custo), ativo: !p.ativo })}>
                    {p.ativo ? 'Desativar' : 'Ativar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default ListaProdutos
