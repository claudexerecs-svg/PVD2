// PRODUTOS (só o dono): cadastro, categorias, importação de planilha e estoque.
// Produto nunca é apagado: é desativado (sai do caixa, mas continua no histórico).
import { useState } from 'react'
import ListaProdutos from './ListaProdutos'
import Categorias from './Categorias'
import Importacao from './Importacao'
import Estoque from './Estoque'
import { usePdv } from '../../lib/pdv'
import './Produtos.css'

const ABAS = [
  { id: 'produtos', nome: 'Produtos', Componente: ListaProdutos },
  { id: 'categorias', nome: 'Categorias', Componente: Categorias },
  { id: 'importar', nome: 'Importar planilha', Componente: Importacao },
  { id: 'estoque', nome: 'Estoque', Componente: Estoque },
]

function Produtos() {
  const { atualizarCatalogo } = usePdv()
  const [aba, setAba] = useState('produtos')
  const { Componente } = ABAS.find((a) => a.id === aba)

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Produtos</h1>
          <p>O que for alterado aqui chega aos caixas em até 5 minutos (ou na hora, neste computador).</p>
        </div>
      </header>

      <div className="abas">
        {ABAS.map((a) => (
          <button key={a.id} type="button" className={aba === a.id ? 'ativa' : ''} onClick={() => setAba(a.id)}>
            {a.nome}
          </button>
        ))}
      </div>

      {/* aoMudar: atualiza o catálogo do caixa deste computador na hora */}
      <Componente aoMudar={atualizarCatalogo} />
    </div>
  )
}

export default Produtos
