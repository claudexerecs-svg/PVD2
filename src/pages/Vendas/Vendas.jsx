// Vendas do caixa aberto: reimprimir comprovante e cancelar venda.
// Cancelar exige a senha do DONO e um motivo (fica registrado quem cancelou e por quê).
import { useCallback, useEffect, useState } from 'react'
import { usePdv } from '../../lib/pdv'
import { chamarFuncao } from '../../lib/api'
import { formatar } from '../../lib/dinheiro'
import { imprimir, viaComprovante, viaComanda } from '../../lib/impressao'
import Modal from '../../components/Modal/Modal'

const NOME_FORMA = { dinheiro: 'Dinheiro', pix: 'Pix', credito: 'Crédito', debito: 'Débito', vr: 'VR' }

function Vendas() {
  const { caixa, loja, vendasDoCaixa, marcarCancelada, fila } = usePdv()
  const [vendas, setVendas] = useState([])
  const [cancelando, setCancelando] = useState(null)
  const [mensagem, setMensagem] = useState(null)

  const carregar = useCallback(async () => setVendas(await vendasDoCaixa()), [vendasDoCaixa])

  // Recarrega quando a fila muda (para mostrar "enviada")
  useEffect(() => {
    carregar()
  }, [carregar, fila.pendentes])

  if (!caixa) {
    return (
      <div className="pagina">
        <h1 style={{ color: 'var(--texto-forte)' }}>Vendas do caixa</h1>
        <p className="texto-apagado">Nenhum caixa aberto neste computador. As vendas de todos os caixas aparecem no Painel do dono.</p>
      </div>
    )
  }

  const concluidas = vendas.filter((v) => v.status === 'concluida')

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Vendas do caixa</h1>
          <p>
            {concluidas.length} vendas · {formatar(concluidas.reduce((s, v) => s + v.total, 0))} · aberto às{' '}
            {new Date(caixa.aberto_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </header>

      {mensagem && <p className={`aviso ${mensagem.tipo}`}>{mensagem.texto}</p>}

      <div className="tabela-caixa">
        <table className="tabela">
          <thead>
            <tr>
              <th>Senha</th>
              <th>Hora</th>
              <th>Itens</th>
              <th>Pagamento</th>
              <th className="direita">Total</th>
              <th>Situação</th>
              <th className="acoes">Ações</th>
            </tr>
          </thead>
          <tbody>
            {vendas.map((v) => (
              <tr key={v.id} className={v.status === 'cancelada' ? 'linha-apagada' : ''}>
                <td><b>{v.senha_pedido}</b></td>
                <td>{new Date(v.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</td>
                <td>{v.itens.map((i) => `${i.quantidade}× ${i.nome}`).join(', ')}</td>
                <td>{v.pagamentos.map((p) => NOME_FORMA[p.forma]).join(' + ')}</td>
                <td className="direita">{formatar(v.total)}</td>
                <td>
                  {v.status === 'cancelada' ? (
                    <span className="selo vermelho" title={v.motivo_cancelamento}>Cancelada</span>
                  ) : v.sincronizada ? (
                    <span className="selo verde">Enviada{v.numero ? ` · nº ${v.numero}` : ''}</span>
                  ) : (
                    <span className="selo amarelo">Aguardando envio</span>
                  )}
                </td>
                <td className="acoes">
                  <button type="button" className="botao pequeno" onClick={() => imprimir([viaComprovante(v, loja)])}>Reimprimir</button>
                  <button type="button" className="botao pequeno" onClick={() => imprimir([viaComanda(v)])}>Comanda</button>
                  {v.status === 'concluida' && (
                    <button type="button" className="botao pequeno perigo" onClick={() => setCancelando(v)}>Cancelar</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {vendas.length === 0 && <p className="texto-apagado" style={{ padding: 16 }}>Nenhuma venda neste caixa ainda.</p>}
      </div>

      {cancelando && (
        <ModalCancelar
          venda={cancelando}
          aoFechar={() => setCancelando(null)}
          aoCancelar={async (motivo, dono) => {
            await marcarCancelada(cancelando.id, motivo)
            setMensagem({ tipo: 'sucesso', texto: `Venda da senha ${cancelando.senha_pedido} cancelada por ${dono}. Estoque e pontos devolvidos.` })
            setCancelando(null)
            carregar()
          }}
        />
      )}
    </div>
  )
}

function ModalCancelar({ venda, aoFechar, aoCancelar }) {
  const [motivo, setMotivo] = useState('')
  const [usuario, setUsuario] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento) {
    evento.preventDefault()
    if (!motivo.trim()) return setErro('Escreva o motivo.')
    if (!navigator.onLine) return setErro('Cancelamento precisa de internet (o dono autoriza pelo servidor).')
    if (!venda.sincronizada) return setErro('Esta venda ainda não subiu para o servidor. Espere alguns segundos.')

    setEnviando(true)
    const { dados, erro: erroFuncao } = await chamarFuncao('cancelar_venda', {
      p_venda: venda.id,
      p_motivo: motivo,
      p_usuario: usuario,
      p_senha: senha,
    })
    setEnviando(false)
    if (erroFuncao) return setErro(erroFuncao)
    aoCancelar(motivo.trim(), dados.cancelado_por)
  }

  return (
    <Modal titulo={`Cancelar venda · senha ${venda.senha_pedido}`} aoFechar={aoFechar}>
      <form onSubmit={enviar}>
        <p className="aviso atencao">
          Total {formatar(venda.total)}. A venda não é apagada: fica marcada como cancelada, com quem cancelou e o motivo.
        </p>
        <label className="campo">
          Motivo
          <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="ex.: cliente desistiu" autoFocus />
        </label>
        <div className="grade-campos" style={{ marginTop: 12 }}>
          <label className="campo">
            Usuário do dono
            <input value={usuario} onChange={(e) => setUsuario(e.target.value)} />
          </label>
          <label className="campo">
            Senha do dono
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} />
          </label>
        </div>
        {erro && <p className="aviso erro" style={{ marginTop: 12 }}>{erro}</p>}
        <div className="modal-acoes">
          <button type="button" className="botao" onClick={aoFechar}>Voltar</button>
          <button type="submit" className="botao principal" disabled={enviando}>
            {enviando ? 'Cancelando...' : 'Cancelar venda'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default Vendas
