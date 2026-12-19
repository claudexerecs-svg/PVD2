// Estrutura do sistema depois do login: menu lateral + página escolhida
import { useState } from 'react'
import Sidebar, { ITENS_MENU } from '../Sidebar/Sidebar'
import { usePdv } from '../../lib/pdv'
import Caixa from '../../pages/Caixa/Caixa'
import Vendas from '../../pages/Vendas/Vendas'
import Fechamento from '../../pages/Fechamento/Fechamento'
import Painel from '../../pages/Painel/Painel'
import Produtos from '../../pages/Produtos/Produtos'
import Admin from '../../pages/Admin/Admin'
import Ajuda from '../../pages/Ajuda/Ajuda'
import Dev from '../../pages/Dev/Dev'
import './Layout.css'

// Liga o id do menu ao componente da página
const PAGINAS = { caixa: Caixa, vendas: Vendas, fechamento: Fechamento, painel: Painel, produtos: Produtos, admin: Admin, ajuda: Ajuda, dev: Dev }

function Layout({ onSair }) {
  const { operador, loja, fila } = usePdv()

  // O dono abre no painel; quem vende abre no caixa
  const [paginaAtual, setPaginaAtual] = useState(operador.perfil === 'operador' ? 'caixa' : 'painel')

  // Página proibida para o perfil -> volta para o caixa
  const item = ITENS_MENU.find((i) => i.id === paginaAtual)
  const permitido = item && item.perfis.includes(operador.perfil)
  const Pagina = PAGINAS[permitido ? paginaAtual : 'caixa']

  // Avisa antes de sair se ainda há vendas no navegador esperando envio
  function sair() {
    if (fila.pendentes > 0) {
      const ok = window.confirm(
        `Ainda há ${fila.pendentes} operação(ões) esperando internet para subir.\n` +
          'Elas NÃO se perdem: serão enviadas quando alguém entrar de novo neste computador.\n\nSair mesmo assim?',
      )
      if (!ok) return
    }
    onSair()
  }

  return (
    <div className="layout">
      <Sidebar
        paginaAtual={paginaAtual}
        onTrocarPagina={setPaginaAtual}
        operador={operador}
        nomeLoja={loja?.nome}
        onSair={sair}
      />
      <main className="layout-conteudo">
        <Pagina irPara={setPaginaAtual} />
      </main>
    </div>
  )
}

export default Layout
