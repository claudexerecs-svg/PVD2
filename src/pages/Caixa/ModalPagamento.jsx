// Janela de pagamento (F10). Aceita pagamento DIVIDIDO.
//
// Como usar só com o teclado:
//   1 Dinheiro · 2 Pix · 3 Crédito · 4 Débito · 5 Vale-refeição
//   -> o valor que falta já vem preenchido; digite outro valor se for dividir
//   -> Enter confirma aquela parte
//   Enter (sem escolher forma) = pagar o que falta em dinheiro
//   Backspace (sem escolher forma) = apaga a última parte
//   Esc = volta / fecha
// Regras: troco só sai do dinheiro; Pix, cartão e VR não passam do que falta.
import { useEffect, useMemo, useRef, useState } from 'react'
import Modal from '../../components/Modal/Modal'
import QrCode from '../../components/QrCode/QrCode'
import { formatar, paraCentavos, paraTexto } from '../../lib/dinheiro'
import { gerarPixCopiaECola } from '../../lib/pix'

export const FORMAS = [
  { id: 'dinheiro', nome: 'Dinheiro', tecla: '1' },
  { id: 'pix', nome: 'Pix', tecla: '2' },
  { id: 'credito', nome: 'Crédito', tecla: '3' },
  { id: 'debito', nome: 'Débito', tecla: '4' },
  { id: 'vr', nome: 'Vale-refeição', tecla: '5' },
]
const NOME_FORMA = Object.fromEntries(FORMAS.map((f) => [f.id, f.nome]))

function ModalPagamento({ total, loja, aoFechar, aoConcluir, enviarCliente }) {
  const [pagamentos, setPagamentos] = useState([])
  const [forma, setForma] = useState(null) // forma escolhida esperando o valor
  const [valorTexto, setValorTexto] = useState('')
  const [erro, setErro] = useState('')
  const [concluindo, setConcluindo] = useState(false)
  const campoValor = useRef(null)

  const pago = pagamentos.reduce((s, p) => s + p.valor, 0)
  const restante = Math.max(total - pago, 0)
  const troco = Math.max(pago - total, 0)

  // Pix: texto "copia e cola" com o valor digitado
  const valorDigitado = paraCentavos(valorTexto) ?? restante
  const pixTexto = useMemo(() => {
    if (forma !== 'pix' || !loja?.chave_pix || valorDigitado <= 0) return ''
    return gerarPixCopiaECola({ chave: loja.chave_pix, centavos: valorDigitado, nome: loja.nome, cidade: loja.cidade_pix })
  }, [forma, loja, valorDigitado])

  // Mostra o QR do Pix também na tela do cliente
  useEffect(() => {
    if (pixTexto) enviarCliente({ tipo: 'pix', payload: pixTexto, valor: valorDigitado })
  }, [pixTexto, valorDigitado, enviarCliente])

  function escolher(idForma) {
    setErro('')
    setForma(idForma)
    setValorTexto(paraTexto(restante))
    // Seleciona o valor para o operador já digitar por cima, se quiser
    setTimeout(() => campoValor.current?.select(), 0)
  }

  async function concluir(lista) {
    if (concluindo) return
    setConcluindo(true)
    await aoConcluir(lista)
  }

  function adicionar() {
    const valor = valorTexto.trim() === '' ? restante : paraCentavos(valorTexto)
    if (!valor || valor <= 0) {
      setErro('Digite um valor maior que zero.')
      return
    }
    if (forma !== 'dinheiro' && valor > restante) {
      setErro(`${NOME_FORMA[forma]} não pode passar do que falta (${formatar(restante)}). Troco só sai do dinheiro.`)
      return
    }

    const lista = [...pagamentos, { forma, valor }]
    setPagamentos(lista)
    setForma(null)
    setValorTexto('')
    setErro('')

    // Pagou tudo: finaliza sozinho
    if (lista.reduce((s, p) => s + p.valor, 0) >= total) concluir(lista)
  }

  // Teclas da janela (quando nenhuma forma está escolhida)
  useEffect(() => {
    function tecla(evento) {
      if (forma) return
      const escolhida = FORMAS.find((f) => f.tecla === evento.key)
      if (escolhida) {
        evento.preventDefault()
        escolher(escolhida.id)
      } else if (evento.key === 'Enter' || evento.key === 'F10') {
        evento.preventDefault()
        if (restante <= 0) concluir(pagamentos)
        else escolher('dinheiro')
      } else if (evento.key === 'Backspace' && pagamentos.length) {
        evento.preventDefault()
        setPagamentos(pagamentos.slice(0, -1))
      }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })

  return (
    <Modal titulo="Pagamento" largura={560} aoFechar={() => (forma ? setForma(null) : aoFechar())}>
      <div className="pag-resumo">
        <div>
          <span>Total</span>
          <strong>{formatar(total)}</strong>
        </div>
        <div>
          <span>Falta pagar</span>
          <strong className={restante > 0 ? 'falta' : ''}>{formatar(restante)}</strong>
        </div>
        <div>
          <span>Troco</span>
          <strong className={troco > 0 ? 'troco' : ''}>{formatar(troco)}</strong>
        </div>
      </div>

      {/* Botões das formas (também funcionam com as teclas 1 a 5) */}
      <div className="pag-formas">
        {FORMAS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`pag-forma ${forma === f.id ? 'ativa' : ''}`}
            onClick={() => escolher(f.id)}
            disabled={restante <= 0}
          >
            <kbd>{f.tecla}</kbd> {f.nome}
          </button>
        ))}
      </div>

      {/* Valor da parte escolhida */}
      {forma && (
        <div className="pag-valor">
          <label className="campo">
            Valor em {NOME_FORMA[forma]}
            <input
              ref={campoValor}
              className="entrada pag-valor-campo"
              inputMode="decimal"
              value={valorTexto}
              onChange={(e) => setValorTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  e.stopPropagation()
                  adicionar()
                }
              }}
              autoFocus
            />
          </label>
          {forma === 'dinheiro' && paraCentavos(valorTexto) > restante && (
            <p className="pag-troco-previa">Troco: {formatar(paraCentavos(valorTexto) - restante)}</p>
          )}
          {forma === 'pix' &&
            (pixTexto ? (
              <div className="pag-pix">
                <QrCode texto={pixTexto} tamanho={180} />
                <p>QR Code também aparece na tela do cliente. Confira o recebimento no app do banco e aperte <kbd>Enter</kbd>.</p>
              </div>
            ) : (
              <p className="aviso atencao">Chave Pix da loja não cadastrada (Usuários e loja → Loja).</p>
            ))}
          <button type="button" className="botao principal" onClick={adicionar}>
            Confirmar {NOME_FORMA[forma]} <kbd>Enter</kbd>
          </button>
        </div>
      )}

      {erro && <p className="aviso erro">{erro}</p>}

      {/* Partes já lançadas */}
      {pagamentos.length > 0 && (
        <ul className="pag-lista">
          {pagamentos.map((p, i) => (
            <li key={i}>
              <span>{NOME_FORMA[p.forma]}</span>
              <span>{formatar(p.valor)}</span>
              <button type="button" onClick={() => setPagamentos(pagamentos.filter((_, j) => j !== i))} aria-label="Remover">
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="modal-acoes">
        <span className="texto-apagado">
          {forma ? 'Enter confirma · Esc volta' : 'Enter = dinheiro no valor que falta · Backspace apaga a última parte'}
        </span>
        <button type="button" className="botao principal" disabled={restante > 0 || concluindo} onClick={() => concluir(pagamentos)}>
          Finalizar venda
        </button>
      </div>
    </Modal>
  )
}

export default ModalPagamento
