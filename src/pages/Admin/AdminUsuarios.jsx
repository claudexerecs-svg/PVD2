// Aba "Usuários": o dono cria operadores, redefine senha e desativa quem saiu da equipe.
// Desativar (off) derruba na hora as sessões abertas da pessoa.
import { useEffect, useState } from 'react'
import { chamarFuncao } from '../../lib/api'
import { NOME_PERFIL } from '../../components/Sidebar/Sidebar'

const VAZIO = { codigo: null, nome: '', usuario: '', senha: '', perfil: 'operador', status: 'on' }

function AdminUsuarios({ operador }) {
  const [usuarios, setUsuarios] = useState([])
  const [form, setForm] = useState(null)
  const [mensagem, setMensagem] = useState(null)
  const souDev = operador.perfil === 'dev'

  async function carregar() {
    const { dados, erro } = await chamarFuncao('admin_usuarios')
    if (erro) setMensagem({ tipo: 'erro', texto: erro })
    else setUsuarios(dados)
  }

  useEffect(() => {
    carregar()
  }, [])

  async function salvar(u) {
    const { erro } = await chamarFuncao('admin_salvar_usuario', { p: { ...u, senha: u.senha || null } })
    if (erro) return setMensagem({ tipo: 'erro', texto: erro })
    setMensagem({ tipo: 'sucesso', texto: `${u.nome} salvo.` })
    setForm(null)
    carregar()
  }

  return (
    <section>
      <div className="prod-barra">
        <p className="texto-apagado">{usuarios.length} pessoas na equipe</p>
        <button type="button" className="botao principal" onClick={() => setForm(VAZIO)}>+ Novo usuário</button>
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
          <h3>{form.codigo ? `Editar: ${form.nome}` : 'Novo usuário'}</h3>
          <div className="grade-campos">
            <label className="campo">Nome completo<input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} required autoFocus /></label>
            <label className="campo">Usuário (para entrar)<input placeholder="maria.silva" value={form.usuario} onChange={(e) => setForm({ ...form, usuario: e.target.value })} required /></label>
            <label className="campo">
              Senha
              <input
                placeholder={form.codigo ? 'Deixe vazio para não mudar' : ''}
                value={form.senha}
                onChange={(e) => setForm({ ...form, senha: e.target.value })}
                required={!form.codigo}
              />
            </label>
            <label className="campo">
              Perfil
              <select value={form.perfil} onChange={(e) => setForm({ ...form, perfil: e.target.value })}>
                <option value="operador">Operador de caixa (só vende, abre e fecha caixa)</option>
                <option value="admin">Dono (faz tudo)</option>
                {souDev && <option value="dev">Desenvolvedor</option>}
              </select>
            </label>
            <label className="campo-check">
              <input type="checkbox" checked={form.status === 'on'} onChange={(e) => setForm({ ...form, status: e.target.checked ? 'on' : 'off' })} />
              Ativo (pode entrar no sistema)
            </label>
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
            <tr><th>Nome</th><th>Usuário</th><th>Perfil</th><th>Situação</th><th className="acoes">Ações</th></tr>
          </thead>
          <tbody>
            {usuarios.map((u) => {
              const souEu = u.codigo === operador.codigo
              const bloqueado = (!souDev && u.perfil === 'dev') || souEu
              return (
                <tr key={u.codigo} className={u.status === 'on' ? '' : 'linha-apagada'}>
                  <td>{u.nome} {souEu && <span className="texto-apagado">(você)</span>}</td>
                  <td>{u.usuario}</td>
                  <td>{NOME_PERFIL[u.perfil]}</td>
                  <td>{u.status === 'on' ? <span className="selo verde">Ativo</span> : <span className="selo vermelho">Desativado</span>}</td>
                  <td className="acoes">
                    {!bloqueado && (
                      <>
                        <button type="button" className="botao pequeno" onClick={() => setForm({ ...u, senha: '' })}>Editar</button>
                        <button type="button" className="botao pequeno" onClick={() => salvar({ ...u, senha: '', status: u.status === 'on' ? 'off' : 'on' })}>
                          {u.status === 'on' ? 'Desativar' : 'Ativar'}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default AdminUsuarios
