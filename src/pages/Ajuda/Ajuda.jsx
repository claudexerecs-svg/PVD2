// Página de ajuda de 1 tela: abrir caixa, vender, receber Pix e fechar caixa
import './Ajuda.css'

const ATALHOS = [
  ['Digitar direto ou F2', 'Buscar produto por nome, código curto (ex.: H1) ou código de barras'],
  ['Enter', 'Adicionar o produto destacado / confirmar'],
  ['3*H1', 'Quantidade: digite 3* antes do código para adicionar 3 unidades'],
  ['↑ ↓', 'Andar pelos itens do pedido (ou pelos resultados da busca)'],
  ['+ / −', 'Aumentar ou diminuir a quantidade do item selecionado'],
  ['F4', 'Desconto no item ou na venda (acima do limite pede senha do dono)'],
  ['F6 ou Delete', 'Remover o item selecionado'],
  ['F7', 'Observação no item ("sem cebola") – sai na comanda'],
  ['F8', 'Celular do cliente (fidelidade)'],
  ['F9', 'Sangria / suprimento'],
  ['F10', 'Pagar'],
  ['Esc', 'Voltar / cancelar a ação atual'],
]

function Ajuda() {
  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Ajuda rápida</h1>
          <p>Tudo o que o operador precisa saber, numa tela.</p>
        </div>
      </header>

      <div className="ajuda-grade">
        <section className="cartao">
          <h2>1. Abrir o caixa</h2>
          <p>Conte o dinheiro da gaveta, digite o valor (fundo de troco) e aperte <kbd>Enter</kbd>. Sem caixa aberto não dá para vender.</p>
        </section>
        <section className="cartao">
          <h2>2. Vender</h2>
          <p>Digite o nome ou o código, ou passe o leitor de código de barras. <kbd>Enter</kbd> adiciona. Ajuste com <kbd>+</kbd> <kbd>−</kbd>. Depois <kbd>F10</kbd>.</p>
        </section>
        <section className="cartao">
          <h2>3. Receber</h2>
          <p>
            <kbd>1</kbd> Dinheiro · <kbd>2</kbd> Pix · <kbd>3</kbd> Crédito · <kbd>4</kbd> Débito · <kbd>5</kbd> VR. O valor que falta já vem preenchido. Para dividir, digite
            outro valor. <kbd>Enter</kbd> direto = tudo em dinheiro. O troco aparece sozinho.
          </p>
        </section>
        <section className="cartao">
          <h2>4. Pix</h2>
          <p>Aperte <kbd>2</kbd>: o QR Code com o valor certo aparece na tela do cliente. Confira no app do banco e aperte <kbd>Enter</kbd>.</p>
        </section>
        <section className="cartao">
          <h2>5. Internet caiu?</h2>
          <p>Continue vendendo normalmente. A bolinha fica amarela e as vendas sobem sozinhas quando a internet voltar. Nada se perde.</p>
        </section>
        <section className="cartao">
          <h2>6. Fechar o caixa</h2>
          <p>Menu "Fechar caixa": conte a gaveta e os comprovantes, digite os valores e veja a diferença. Imprima o resumo e assine.</p>
        </section>
      </div>

      <h2 className="secao-titulo">Atalhos do teclado</h2>
      <div className="tabela-caixa">
        <table className="tabela">
          <tbody>
            {ATALHOS.map(([tecla, acao]) => (
              <tr key={tecla}>
                <td style={{ width: 180 }}><kbd>{tecla}</kbd></td>
                <td>{acao}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="texto-apagado" style={{ marginTop: 12 }}>Evite F5 (recarrega), F11, F12 e Ctrl+W. Se recarregar sem querer, o pedido em andamento continua lá.</p>
    </div>
  )
}

export default Ajuda
