// Abertura de caixa: "Quanto tem na gaveta agora?" (fundo de troco)
// Sem caixa aberto não dá para vender.
import { useState } from 'react'
import { usePdv } from '../../lib/pdv'
import { paraCentavos, formatar } from '../../lib/dinheiro'

function AberturaCaixa() {
  const { abrirCaixa, operador } = usePdv()
  const [valor, setValor] = useState('')
  const [erro, setErro] = useState('')
  const [abrindo, setAbrindo] = useState(false)

  async function enviar(evento) {
    evento.preventDefault()
    const centavos = valor.trim() === '' ? 0 : paraCentavos(valor)
    if (centavos === null || centavos < 0) {
      setErro('Digite um valor válido, por exemplo 100,00')
      return
    }
    setAbrindo(true)
    await abrirCaixa(centavos) // funciona até sem internet: sobe depois
  }

  return (
    <div className="abertura">
      <form className="abertura-cartao" onSubmit={enviar}>
        <h1>Abrir caixa</h1>
        <p>Olá, {operador.nome.split(' ')[0]}! Conte o dinheiro da gaveta antes de começar.</p>

        <label className="campo">
          Quanto tem na gaveta agora? (fundo de troco)
          <input
            className="abertura-valor"
            inputMode="decimal"
            placeholder="0,00"
            value={valor}
            onChange={(e) => {
              setValor(e.target.value)
              setErro('')
            }}
            autoFocus
          />
        </label>
        {valor && paraCentavos(valor) !== null && <p className="texto-apagado">= {formatar(paraCentavos(valor))}</p>}
        {erro && <p className="aviso erro">{erro}</p>}

        <button type="submit" className="botao principal grande" disabled={abrindo}>
          {abrindo ? 'Abrindo...' : 'Abrir caixa'} <kbd>Enter</kbd>
        </button>
      </form>
    </div>
  )
}

export default AberturaCaixa
