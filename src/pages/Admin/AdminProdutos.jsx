// Aba "Produtos" da Administração: criar, editar e tirar produtos do cardápio
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { chamarFuncao, formatarPreco } from '../../lib/api'

// Formulário vazio (usado no "Novo produto")
const PRODUTO_VAZIO = { codigo: null, nome: '', categoria_codigo: '', preco: '', ativo: true }

function AdminProdutos() {
  const [produtos, setProdutos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [mensagem, setMensagem] = useState(null) // { tipo, texto }

  // Produto sendo editado (null = formulário fechado)
  const [formulario, setFormulario] = useState(null)
  const [salvando, setSalvando] = useState(false)

  // Busca produtos (inclusive os fora do cardápio) e categorias
  async function carregar() {
    const [respProdutos, respCategorias] = await Promise.all([
      chamarFuncao('admin_listar_produtos'),
      supabase.from('categorias').select('codigo, nome').order('ordem'),
    ])

    if (respProdutos.erro) {
      setMensagem({ tipo: 'erro', texto: respProdutos.erro })
    } else {
      setProdutos(respProdutos.dados)
    }
    if (respCategorias.data) setCategorias(respCategorias.data)
    setCarregando(false)
  }

  useEffect(() => {
    carregar()
  }, [])

  // Grava no banco (novo ou alteração)
  async function salvar(produto) {
    setSalvando(true)
    setMensagem(null)

    const { erro } = await chamarFuncao('admin_salvar_produto', {
      p_codigo: produto.codigo,
      p_nome: produto.nome,
      p_categoria: Number(produto.categoria_codigo),
      // Aceita "12,50" ou "12.50"
      p_preco: Number(String(produto.preco).replace(',', '.')),
      p_ativo: produto.ativo,
    })

    setSalvando(false)

    if (erro) {
      setMensagem({ tipo: 'erro', texto: erro })
      return false
    }

    setMensagem({ tipo: 'sucesso', texto: `"${produto.nome}" foi salvo.` })
    setFormulario(null)
    carregar()
    return true
  }

  // Botão rápido: tira do cardápio ou volta a vender
  function alternarAtivo(produto) {
    salvar({ ...produto, ativo: !produto.ativo })
  }

  // Envio do formulário
  function enviarFormulario(evento) {
    evento.preventDefault()
    if (!formulario.categoria_codigo) {
      setMensagem({ tipo: 'erro', texto: 'Escolha a categoria.' })
      return
    }
    salvar(formulario)
  }

  // Atualiza um campo do formulário
  function mudarCampo(campo, valor) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
  }

  return (
    <section>
      <div className="admin-barra">
        <p>{produtos.length} produtos cadastrados</p>
        <button type="button" className="admin-botao" onClick={() => setFormulario(PRODUTO_VAZIO)}>
          + Novo produto
        </button>
      </div>

      {mensagem && <p className={`admin-mensagem ${mensagem.tipo}`}>{mensagem.texto}</p>}

      {/* Formulário de criar/editar */}
      {formulario && (
        <form className="admin-form" onSubmit={enviarFormulario}>
          <h3>{formulario.codigo ? 'Editar produto' : 'Novo produto'}</h3>

          <div className="admin-form-campos">
            <label>
              Nome
              <input value={formulario.nome} onChange={(e) => mudarCampo('nome', e.target.value)} required />
            </label>

            <label>
              Categoria
              <select
                value={formulario.categoria_codigo}
                onChange={(e) => mudarCampo('categoria_codigo', e.target.value)}
              >
                <option value="">Escolha...</option>
                {categorias.map((c) => (
                  <option key={c.codigo} value={c.codigo}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Preço (R$)
              <input
                inputMode="decimal"
                placeholder="0,00"
                value={formulario.preco}
                onChange={(e) => mudarCampo('preco', e.target.value)}
                required
              />
            </label>

            <label className="admin-check">
              <input
                type="checkbox"
                checked={formulario.ativo}
                onChange={(e) => mudarCampo('ativo', e.target.checked)}
              />
              À venda no cardápio
            </label>
          </div>

          <div className="admin-form-acoes">
            <button type="button" className="admin-botao-secundario" onClick={() => setFormulario(null)}>
              Cancelar
            </button>
            <button type="submit" className="admin-botao" disabled={salvando}>
              {salvando ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      )}

      {/* Tabela de produtos */}
      <div className="pagina-tabela-caixa">
        <table className="pagina-tabela">
          <thead>
            <tr>
              <th>Produto</th>
              <th>Categoria</th>
              <th className="direita">Preço</th>
              <th>Situação</th>
              <th className="direita">Ações</th>
            </tr>
          </thead>
          <tbody>
            {produtos.map((p) => (
              <tr key={p.codigo} className={p.ativo ? '' : 'admin-linha-apagada'}>
                <td>{p.nome}</td>
                <td>{p.categoria}</td>
                <td className="direita">{formatarPreco(p.preco)}</td>
                <td>
                  <span className={`admin-selo ${p.ativo ? 'verde' : 'cinza'}`}>
                    {p.ativo ? 'À venda' : 'Fora do cardápio'}
                  </span>
                </td>
                <td className="direita admin-acoes">
                  <button type="button" onClick={() => setFormulario({ ...p, preco: String(p.preco) })}>
                    Editar
                  </button>
                  <button type="button" onClick={() => alternarAtivo(p)}>
                    {p.ativo ? 'Tirar do cardápio' : 'Voltar a vender'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {carregando && <p className="pagina-aviso">Carregando...</p>}
      </div>
    </section>
  )
}

export default AdminProdutos
