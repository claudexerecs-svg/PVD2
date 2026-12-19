// Menu lateral do sistema
import IndicadorConexao from '../IndicadorConexao/IndicadorConexao'
import './Sidebar.css'

// Itens do menu e quem pode ver cada um.
// "admin" aparece na tela como "Dono". O Layout usa esta lista para bloquear
// página proibida, e o banco bloqueia de novo (segurança não fica só na tela).
export const ITENS_MENU = [
  { id: 'caixa', nome: 'Caixa', icone: '🧾', perfis: ['operador', 'admin', 'dev'] },
  { id: 'vendas', nome: 'Vendas do caixa', icone: '📋', perfis: ['operador', 'admin', 'dev'] },
  { id: 'fechamento', nome: 'Fechar caixa', icone: '🔒', perfis: ['operador', 'admin', 'dev'] },
  { id: 'painel', nome: 'Painel do dono', icone: '📊', perfis: ['admin', 'dev'] },
  { id: 'produtos', nome: 'Produtos', icone: '🍔', perfis: ['admin', 'dev'] },
  { id: 'admin', nome: 'Usuários e loja', icone: '🛠️', perfis: ['admin', 'dev'] },
  { id: 'ajuda', nome: 'Ajuda', icone: '❓', perfis: ['operador', 'admin', 'dev'] },
  { id: 'dev', nome: 'Desenvolvedor', icone: '💻', perfis: ['dev'] },
]

export const NOME_PERFIL = { operador: 'Operador de caixa', admin: 'Dono', dev: 'Desenvolvedor' }

function Sidebar({ paginaAtual, onTrocarPagina, operador, nomeLoja, onSair }) {
  const itensVisiveis = ITENS_MENU.filter((item) => item.perfis.includes(operador.perfil))

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span className="sidebar-logo-icone">PDV</span>
        <span className="sidebar-logo-texto">{nomeLoja || operador.loja_nome || 'Hamburgueria'}</span>
      </div>

      <nav className="sidebar-menu">
        {itensVisiveis.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`sidebar-item ${paginaAtual === item.id ? 'ativo' : ''}`}
            onClick={() => onTrocarPagina(item.id)}
          >
            <span className="sidebar-item-icone" aria-hidden="true">
              {item.icone}
            </span>
            {item.nome}
          </button>
        ))}
      </nav>

      <div className="sidebar-rodape">
        <IndicadorConexao />
        <div className="sidebar-operador">
          <span className="sidebar-avatar">{operador.nome[0]}</span>
          <div>
            <strong>{operador.nome}</strong>
            <small>{NOME_PERFIL[operador.perfil]}</small>
          </div>
        </div>
        <button type="button" className="sidebar-sair" onClick={onSair}>
          Sair
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
