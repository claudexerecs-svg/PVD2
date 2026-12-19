// TELA DO CLIENTE ("modo vitrine")
// Abre em outra janela/monitor ou num tablet virado para o cliente.
// Mostra em tempo real os itens, o total grande, o QR Code Pix com o valor exato
// e, no fim, "Pedido confirmado!" com os pontos de fidelidade.
// Aqui PODE ter animação: o operador não espera por esta tela.
import { useEffect, useRef, useState } from 'react'
import QrCode from '../../components/QrCode/QrCode'
import { conectarTelaCliente } from '../../lib/telaCliente'
import { formatar } from '../../lib/dinheiro'
import './TelaCliente.css'

function TelaCliente({ codigo }) {
  const [estado, setEstado] = useState({ tipo: 'espera' })
  const voltarTimer = useRef(null)

  useEffect(() => {
    if (!codigo) return
    const conexao = conectarTelaCliente(codigo, (mensagem) => {
      clearTimeout(voltarTimer.current)
      setEstado((anterior) => ({ ...anterior, ...mensagem, pix: mensagem.tipo === 'pix' ? mensagem : mensagem.tipo === 'pedido' ? anterior.pix : null }))

      // Depois da confirmação, volta sozinha para a tela de espera
      if (mensagem.tipo === 'concluida') {
        voltarTimer.current = setTimeout(() => setEstado((a) => ({ tipo: 'espera', loja: a.loja, destaques: a.destaques })), 8000)
      }
    })
    // Pede ao caixa o estado atual (caso a tela tenha aberto no meio da venda)
    setTimeout(() => conexao.enviar({ tipo: 'ola' }), 500)

    // Tela cheia com um clique (o navegador exige um gesto do usuário)
    const telaCheia = () => document.documentElement.requestFullscreen?.().catch(() => {})
    window.addEventListener('click', telaCheia, { once: true })

    return () => {
      conexao.fechar()
      clearTimeout(voltarTimer.current)
    }
  }, [codigo])

  if (!codigo) {
    return <div className="cliente"><p>Abra esta tela pelo botão "Abrir tela do cliente" no caixa.</p></div>
  }

  // ----- Pedido confirmado -----
  if (estado.tipo === 'concluida') {
    return (
      <div className="cliente cliente-concluida">
        <div className="cliente-check">✓</div>
        <h1>Pedido confirmado!</h1>
        <p className="cliente-senha-rotulo">Sua senha</p>
        <p className="cliente-senha">{estado.senha}</p>
        {estado.troco > 0 && <p className="cliente-troco">Seu troco: {formatar(estado.troco)}</p>}
        {estado.pontos_ganhos != null && (
          <div className="cliente-pontos">
            {estado.nome ? `${estado.nome}, você` : 'Você'} ganhou <b>{estado.pontos_ganhos} pontos</b>
            {estado.saldo_pontos != null && (
              <>
                <br />Saldo: {estado.saldo_pontos} pontos · faltam {estado.faltam} para o próximo prêmio 🎁
              </>
            )}
          </div>
        )}
        <p className="cliente-obrigado">Obrigado e bom apetite! 🍔</p>
      </div>
    )
  }

  // ----- Esperando cliente -----
  if (estado.tipo === 'espera') {
    return (
      <div className="cliente cliente-espera">
        <h1>{estado.loja || 'Bem-vindo!'}</h1>
        <p className="cliente-sub">Faça seu pedido no caixa 😋</p>
        {estado.destaques?.length > 0 && (
          <div className="cliente-destaques">
            {estado.destaques.map((d) => (
              <div key={d.nome} className="cliente-destaque">
                <span>{d.nome}</span>
                <strong>{formatar(d.preco)}</strong>
              </div>
            ))}
          </div>
        )}
        <p className="cliente-dica">Informe seu celular no caixa e ganhe pontos de fidelidade!</p>
      </div>
    )
  }

  // ----- Pedido em andamento (com ou sem Pix) -----
  return (
    <div className="cliente cliente-pedido">
      <section className="cliente-itens">
        <h2>{estado.loja}</h2>
        <ul>
          {(estado.itens || []).map((item, i) => (
            <li key={`${item.nome}-${i}`} className="cliente-item">
              {item.foto_url ? <img src={item.foto_url} alt="" /> : <span className="cliente-item-foto">🍔</span>}
              <div>
                <b>{item.quantidade}× {item.nome}</b>
                {item.observacao && <small>{item.observacao}</small>}
              </div>
              <span>{formatar(item.total)}</span>
            </li>
          ))}
        </ul>
      </section>

      <aside className="cliente-lado">
        {estado.cliente && <p className="cliente-fidelidade">⭐ {estado.cliente}</p>}
        {estado.descontos > 0 && <p className="cliente-desconto">Descontos: −{formatar(estado.descontos)}</p>}
        <p className="cliente-total-rotulo">Total</p>
        <p className="cliente-total">{formatar(estado.total || 0)}</p>

        {estado.pix && (
          <div className="cliente-pix">
            <p>Pague com Pix: {formatar(estado.pix.valor)}</p>
            <QrCode texto={estado.pix.payload} tamanho={300} />
            <small>Abra o app do seu banco e escaneie</small>
          </div>
        )}
      </aside>
    </div>
  )
}

export default TelaCliente
