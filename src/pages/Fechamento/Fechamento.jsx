// FECHAMENTO DE CAIXA
// O sistema mostra quanto deveria ter em cada forma de pagamento,
// o operador digita quanto contou e a diferença aparece na hora
// (verde = bateu, vermelho = sobrou/faltou).
//
// "Fechamento às cegas" (configurado pelo dono): o operador digita o que contou
// ANTES de ver o esperado. Isso reduz fraude.
import { useEffect, useState } from 'react'
import { usePdv } from '../../lib/pdv'
import { formatar, paraCentavos } from '../../lib/dinheiro'
import { ler } from '../../offline/db'
import { imprimir, viaFechamento } from '../../lib/impressao'
import './Fechamento.css'

const FORMAS = [
  { id: 'dinheiro', nome: 'Dinheiro (gaveta)' },
  { id: 'pix', nome: 'Pix' },
  { id: 'credito', nome: 'Cartão de crédito' },
  { id: 'debito', nome: 'Cartão de débito' },
  { id: 'vr', nome: 'Vale-refeição' },
]

function Fechamento({ irPara }) {
  const { caixa, loja, operador, fila, calcularEsperado, fecharCaixa, enviarAgora } = usePdv()
  const [esperado, setEsperado] = useState(null)
  const [contado, setContado] = useState({ dinheiro: '', pix: '', credito: '', debito: '', vr: '' })
  const [resultado, setResultado] = useState(null)
  const [confirmado, setConfirmado] = useState(null) // resposta do servidor
  const [fechando, setFechando] = useState(false)

  const cego = loja?.fechamento_cego

  useEffect(() => {
    if (caixa) calcularEsperado().then(setEsperado)
  }, [caixa, calcularEsperado, fila.pendentes])

  // Antes de fechar, tenta mandar o que estiver pendente
  useEffect(() => {
    if (caixa && fila.online && fila.pendentes > 0) enviarAgora()
  }, [caixa, fila.online, fila.pendentes, enviarAgora])

  // Depois de fechar, espera a confirmação do servidor
  useEffect(() => {
    if (!resultado) return
    const verificar = () =>
      ler('fechamento_servidor').then((r) => {
        if (r?.caixa_id === resultado.caixa.id) setConfirmado(r)
      })
    verificar()
    const intervalo = setInterval(verificar, 2000)
    return () => clearInterval(intervalo)
  }, [resultado])

  async function fechar() {
    const valores = Object.fromEntries(FORMAS.map((f) => [f.id, paraCentavos(contado[f.id]) ?? 0]))
    if (fila.pendentes > 0 && fila.online) {
      const ok = window.confirm('Ainda há vendas sendo enviadas. Fechar mesmo assim? (elas sobem antes do fechamento)')
      if (!ok) return
    }
    setFechando(true)
    setResultado(await fecharCaixa(valores))
    setFechando(false)
  }

  // ---------- Depois de fechar ----------
  if (resultado) {
    const totalDif = FORMAS.reduce((s, f) => s + resultado.diferencas[f.id], 0)
    return (
      <div className="pagina">
        <header className="pagina-topo">
          <div>
            <h1>Caixa fechado</h1>
            <p>{confirmado ? '✓ Confirmado pelo servidor' : fila.online ? 'Enviando ao servidor...' : 'Sem internet: o fechamento sobe quando a conexão voltar.'}</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="botao"
              onClick={() => imprimir([viaFechamento({ loja, operador: operador.nome, ...resultado })])}
            >
              Imprimir resumo
            </button>
            <button type="button" className="botao principal" onClick={() => irPara('caixa')}>
              Abrir novo caixa
            </button>
          </div>
        </header>

        <div className={`fech-total ${totalDif === 0 ? 'bateu' : 'nao-bateu'}`}>
          {totalDif === 0 ? '✓ O caixa bateu!' : `${totalDif > 0 ? 'Sobrou' : 'Faltou'} ${formatar(Math.abs(totalDif))}`}
        </div>
        <TabelaComparacao esperado={resultado.esperado} contado={resultado.contado} diferencas={resultado.diferencas} />
      </div>
    )
  }

  if (!caixa) {
    return (
      <div className="pagina">
        <h1 style={{ color: 'var(--texto-forte)' }}>Fechar caixa</h1>
        <p className="texto-apagado">Nenhum caixa aberto neste computador.</p>
      </div>
    )
  }

  // ---------- Antes de fechar ----------
  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Fechar caixa</h1>
          <p>Aberto em {new Date(caixa.aberto_em).toLocaleString('pt-BR')} · {operador.nome}</p>
        </div>
      </header>

      {fila.pendentes > 0 && (
        <p className="aviso atencao">
          {fila.pendentes} operação(ões) ainda não subiram para o servidor.{' '}
          {fila.online ? 'Enviando agora...' : 'Sem internet: o fechamento fica guardado e sobe depois, sem perder nada.'}
        </p>
      )}

      {esperado && !cego && (
        <div className="cartoes" style={{ marginBottom: 18 }}>
          <div className="cartao cartao-numero"><span>Fundo de troco</span><strong>{formatar(esperado.fundo_troco)}</strong></div>
          <div className="cartao cartao-numero"><span>Vendas</span><strong>{formatar(esperado.total_vendido)}</strong><small>{esperado.qtd_vendas} vendas · {esperado.qtd_canceladas} canceladas</small></div>
          <div className="cartao cartao-numero"><span>Sangrias</span><strong>−{formatar(esperado.sangrias)}</strong></div>
          <div className="cartao cartao-numero"><span>Suprimentos</span><strong>{formatar(esperado.suprimentos)}</strong></div>
        </div>
      )}

      {cego && <p className="aviso atencao">Fechamento às cegas: conte e digite os valores. O esperado aparece depois de fechar.</p>}

      <div className="tabela-caixa">
        <table className="tabela fech-tabela">
          <thead>
            <tr>
              <th>Forma</th>
              {!cego && <th className="direita">Esperado</th>}
              <th className="direita">Contado</th>
              {!cego && <th className="direita">Diferença</th>}
            </tr>
          </thead>
          <tbody>
            {FORMAS.map((f, i) => {
              const valor = paraCentavos(contado[f.id])
              const dif = esperado && valor !== null ? valor - esperado[f.id] : null
              return (
                <tr key={f.id}>
                  <td>{f.nome}</td>
                  {!cego && <td className="direita">{esperado ? formatar(esperado[f.id]) : '...'}</td>}
                  <td className="direita">
                    <input
                      className="entrada fech-campo"
                      inputMode="decimal"
                      placeholder="0,00"
                      value={contado[f.id]}
                      onChange={(e) => setContado({ ...contado, [f.id]: e.target.value })}
                      autoFocus={i === 0}
                    />
                  </td>
                  {!cego && (
                    <td className={`direita ${dif === null ? '' : dif === 0 ? 'fech-ok' : 'fech-erro'}`}>
                      {dif === null ? '—' : `${dif > 0 ? '+' : ''}${formatar(dif)}`}
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="modal-acoes">
        <button type="button" className="botao principal grande" onClick={fechar} disabled={fechando}>
          {fechando ? 'Fechando...' : 'Fechar caixa'}
        </button>
      </div>
    </div>
  )
}

function TabelaComparacao({ esperado, contado, diferencas }) {
  return (
    <div className="tabela-caixa">
      <table className="tabela">
        <thead>
          <tr>
            <th>Forma</th>
            <th className="direita">Esperado</th>
            <th className="direita">Contado</th>
            <th className="direita">Diferença</th>
          </tr>
        </thead>
        <tbody>
          {FORMAS.map((f) => (
            <tr key={f.id}>
              <td>{f.nome}</td>
              <td className="direita">{formatar(esperado[f.id])}</td>
              <td className="direita">{formatar(contado[f.id] || 0)}</td>
              <td className={`direita ${diferencas[f.id] === 0 ? 'fech-ok' : 'fech-erro'}`}>
                {diferencas[f.id] > 0 ? '+' : ''}
                {formatar(diferencas[f.id])}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default Fechamento
