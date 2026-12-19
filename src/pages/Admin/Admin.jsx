// USUÁRIOS E LOJA (só o dono): equipe, dados da loja, chave Pix, fidelidade e regras do caixa
import { useState } from 'react'
import AdminUsuarios from './AdminUsuarios'
import AdminLoja from './AdminLoja'
import { usePdv } from '../../lib/pdv'
import './Admin.css'

function Admin() {
  const { operador, atualizarCatalogo } = usePdv()
  const [aba, setAba] = useState('usuarios')

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Usuários e loja</h1>
          <p>Equipe, dados que saem no comprovante, chave Pix, fidelidade e regras do caixa.</p>
        </div>
      </header>

      <div className="abas">
        <button type="button" className={aba === 'usuarios' ? 'ativa' : ''} onClick={() => setAba('usuarios')}>Usuários</button>
        <button type="button" className={aba === 'loja' ? 'ativa' : ''} onClick={() => setAba('loja')}>Loja e configurações</button>
      </div>

      {aba === 'usuarios' ? <AdminUsuarios operador={operador} /> : <AdminLoja aoMudar={atualizarCatalogo} />}
    </div>
  )
}

export default Admin
