// Janelas menores da tela de venda:
// Desconto (F4), Autorização do dono, Observação (F7), Cliente/fidelidade (F8),
// Sangria/Suprimento (F9) e Venda concluída.
import { useEffect, useState } from 'react'
import Modal from '../../components/Modal/Modal'
import { chamarFuncao } from '../../lib/api'
import { formatar, paraCentavos } from '../../lib/dinheiro'

// ---------------------------------------------------------------- DESCONTO (F4)
export function ModalDesconto({ itemSelecionado, descontoVendaAtual, maximoVenda, aoAplicar, aoFechar }) {
  // Alvo: um item ou a venda toda
  const [alvo, setAlvo] = useState(itemSelecionado ? 'item' : 'venda')
  const [tipo, setTipo] = useState('pct') // 'pct' = porcentagem | 'reais' = valor em R$
  const [valor, setValor] = useState('')
  const [erro, setErro] = useState('')

  // Base do cálculo: valor do item (qtd × preço) ou o que sobra da venda
  const base = alvo === 'item' ? itemSelecionado.quantidade * itemSelecionado.preco : maximoVenda + descontoVendaAtual

  function calcularCentavos(texto) {
    if (String(texto).trim() === '' || String(texto).trim() === '0') return 0
    if (tipo === 'pct') {
      const pct = Number(String(texto).replace(',', '.'))
      return Number.isFinite(pct) ? Math.round((base * pct) / 100) : null
    }
    return paraCentavos(texto)
  }

  function aplicar(texto = valor) {
    const centavos = calcularCentavos(texto)
    if (centavos === null || centavos < 0) return setErro('Valor inválido.')
    if (centavos > base) return setErro(`O desconto não pode passar de ${formatar(base)}.`)
    aoAplicar(alvo, centavos)
  }

  const previa = calcularCentavos(valor)

  return (
    <Modal titulo="Desconto" aoFechar={aoFechar}>
      <div className="opcoes-linha">
        <button type="button" className={`botao ${alvo === 'item' ? 'principal' : ''}`} disabled={!itemSelecionado} onClick={() => setAlvo('item')}>
          Item: {itemSelecionado?.nome ?? '—'}
        </button>
        <button type="button" className={`botao ${alvo === 'venda' ? 'principal' : ''}`} onClick={() => setAlvo('venda')}>
          Venda toda
        </button>
      </div>
      <div className="opcoes-linha">
        <button type="button" className={`botao pequeno ${tipo === 'pct' ? 'principal' : ''}`} onClick={() => setTipo('pct')}>
          %
        </button>
        <button type="button" className={`botao pequeno ${tipo === 'reais' ? 'principal' : ''}`} onClick={() => setTipo('reais')}>
          R$
        </button>
        {tipo === 'pct' &&
          [5, 10, 15].map((p) => (
            <button key={p} type="button" className="botao pequeno" onClick={() => aplicar(String(p))}>
              {p}%
            </button>
          ))}
      </div>

      <label className="campo">
        {tipo === 'pct' ? 'Porcentagem' : 'Valor em R$'} (0 tira o desconto)
        <input
          className="entrada"
          inputMode="decimal"
          value={valor}
          onChange={(e) => {
            setValor(e.target.value)
            setErro('')
          }}
          onKeyDown={(e) => e.key === 'Enter' && aplicar()}
          autoFocus
        />
      </label>
      {previa > 0 && <p className="texto-apagado">Desconto de {formatar(previa)}</p>}
      {erro && <p className="aviso erro">{erro}</p>}

      <div className="modal-acoes">
        <button type="button" className="botao" onClick={aoFechar}>
          Cancelar
        </button>
        <button type="button" className="botao principal" onClick={() => aplicar()}>
          Aplicar <kbd>Enter</kbd>
        </button>
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------- AUTORIZAÇÃO DO DONO
// Usada quando o desconto passa do limite configurado pela loja.
export function ModalAutorizacao({ motivo, aoAutorizar, aoFechar }) {
  const [usuario, setUsuario] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento) {
    evento.preventDefault()
    if (!navigator.onLine) return setErro('Sem internet não dá para autorizar. Use um desconto dentro do limite.')
    setEnviando(true)
    const { dados, erro: erroFuncao } = await chamarFuncao('autorizar_desconto', { p_usuario: usuario, p_senha: senha })
    setEnviando(false)
    if (erroFuncao) return setErro(erroFuncao)
    aoAutorizar(dados.token, dados.dono)
  }

  return (
    <Modal titulo="Autorização do dono" aoFechar={aoFechar}>
      <form onSubmit={enviar}>
        <p className="aviso atencao">{motivo}</p>
        <div className="grade-campos">
          <label className="campo">
            Usuário do dono
            <input value={usuario} onChange={(e) => setUsuario(e.target.value)} autoFocus />
          </label>
          <label className="campo">
            Senha
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} />
          </label>
        </div>
        {erro && <p className="aviso erro" style={{ marginTop: 12 }}>{erro}</p>}
        <div className="modal-acoes">
          <button type="button" className="botao" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="botao principal" disabled={enviando}>
            {enviando ? 'Conferindo...' : 'Autorizar'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// ---------------------------------------------------------------- OBSERVAÇÃO (F7)
const SUGESTOES = ['sem cebola', 'sem picles', 'sem tomate', 'sem molho', 'ponto: mal passado', 'ponto: bem passado', 'pão sem gergelim', 'para viagem']

export function ModalObservacao({ item, aoSalvar, aoFechar }) {
  const [texto, setTexto] = useState(item.observacao || '')

  function alternar(sugestao) {
    const partes = texto.split(',').map((p) => p.trim()).filter(Boolean)
    const nova = partes.includes(sugestao) ? partes.filter((p) => p !== sugestao) : [...partes, sugestao]
    setTexto(nova.join(', '))
  }

  return (
    <Modal titulo={`Observação: ${item.nome}`} aoFechar={aoFechar}>
      <div className="sugestoes">
        {SUGESTOES.map((s) => (
          <button key={s} type="button" className={`botao pequeno ${texto.includes(s) ? 'principal' : ''}`} onClick={() => alternar(s)}>
            {s}
          </button>
        ))}
      </div>
      <label className="campo">
        Observação (sai na comanda da cozinha)
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              aoSalvar(texto.trim())
            }
          }}
          autoFocus
        />
      </label>
      <div className="modal-acoes">
        <button type="button" className="botao" onClick={aoFechar}>
          Cancelar
        </button>
        <button type="button" className="botao principal" onClick={() => aoSalvar(texto.trim())}>
          Salvar <kbd>Enter</kbd>
        </button>
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------- CLIENTE / FIDELIDADE (F8)
export function ModalCliente({ clienteAtual, resgatesAtuais, loja, aoSalvar, aoRemover, aoFechar }) {
  const [celular, setCelular] = useState(clienteAtual?.celular || '')
  const [nome, setNome] = useState(clienteAtual?.nome || '')
  const [encontrado, setEncontrado] = useState(clienteAtual?.pontos != null ? clienteAtual : null)
  const [resgates, setResgates] = useState(resgatesAtuais || 0)
  const [mensagem, setMensagem] = useState('')
  const [buscando, setBuscando] = useState(false)

  const digitos = celular.replace(/\D/g, '')

  async function buscar() {
    if (digitos.length < 10) return setMensagem('Digite o celular com DDD (10 ou 11 números).')
    if (!navigator.onLine) {
      setMensagem('Sem internet: os pontos serão somados quando a conexão voltar.')
      return
    }
    setBuscando(true)
    const { dados } = await chamarFuncao('buscar_cliente', { p_celular: digitos })
    setBuscando(false)
    if (dados) {
      setEncontrado(dados)
      setNome(dados.nome || nome)
      setMensagem('')
    } else {
      setEncontrado(null)
      setMensagem('Cliente novo: será cadastrado ao finalizar a venda.')
    }
  }

  function salvar() {
    if (digitos.length < 10) return setMensagem('Digite o celular com DDD (10 ou 11 números).')
    aoSalvar({ celular: digitos, nome: nome.trim(), pontos: encontrado?.pontos ?? null, resgates_possiveis: encontrado?.resgates_possiveis ?? 0 }, resgates)
  }

  const faltam = encontrado ? loja.pontos_para_resgate - (encontrado.pontos % loja.pontos_para_resgate) : null

  return (
    <Modal titulo="Cliente (fidelidade)" aoFechar={aoFechar}>
      <div className="grade-campos">
        <label className="campo">
          Celular com DDD
          <input
            inputMode="tel"
            placeholder="(11) 98888-7777"
            value={celular}
            onChange={(e) => setCelular(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (encontrado || mensagem ? salvar() : buscar())}
            autoFocus
          />
        </label>
        <label className="campo">
          Nome (opcional)
          <input value={nome} onChange={(e) => setNome(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && salvar()} />
        </label>
      </div>

      <div className="modal-acoes" style={{ justifyContent: 'flex-start' }}>
        <button type="button" className="botao" onClick={buscar} disabled={buscando}>
          {buscando ? 'Buscando...' : 'Buscar pontos'}
        </button>
      </div>

      {encontrado && (
        <div className="cliente-pontos">
          <strong>{encontrado.nome || 'Cliente'} · {encontrado.pontos} pontos</strong>
          {encontrado.resgates_possiveis > 0 ? (
            <div className="opcoes-linha">
              <span>
                Pode resgatar {encontrado.resgates_possiveis}× ({formatar(loja.valor_resgate_centavos)} de desconto cada)
              </span>
              <button type="button" className="botao pequeno" disabled={resgates <= 0} onClick={() => setResgates(resgates - 1)}>−</button>
              <strong>{resgates}</strong>
              <button type="button" className="botao pequeno" disabled={resgates >= encontrado.resgates_possiveis} onClick={() => setResgates(resgates + 1)}>+</button>
            </div>
          ) : (
            <span className="texto-apagado">Faltam {faltam} pontos para o próximo prêmio.</span>
          )}
        </div>
      )}
      {mensagem && <p className="aviso atencao" style={{ marginTop: 12 }}>{mensagem}</p>}

      <div className="modal-acoes">
        {clienteAtual && (
          <button type="button" className="botao perigo" onClick={aoRemover}>
            Tirar cliente
          </button>
        )}
        <button type="button" className="botao principal" onClick={salvar}>
          Usar este cliente <kbd>Enter</kbd>
        </button>
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------- SANGRIA / SUPRIMENTO (F9)
export function ModalMovimento({ aoSalvar, aoFechar }) {
  const [tipo, setTipo] = useState('sangria')
  const [valor, setValor] = useState('')
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')

  function salvar(evento) {
    evento.preventDefault()
    const centavos = paraCentavos(valor)
    if (!centavos || centavos <= 0) return setErro('Digite um valor maior que zero.')
    if (!motivo.trim()) return setErro('Escreva o motivo (ex.: levar ao cofre, mais troco).')
    aoSalvar(tipo, centavos, motivo.trim())
  }

  return (
    <Modal titulo="Sangria ou suprimento" aoFechar={aoFechar}>
      <form onSubmit={salvar}>
        <div className="opcoes-linha">
          <button type="button" className={`botao ${tipo === 'sangria' ? 'principal' : ''}`} onClick={() => setTipo('sangria')}>
            Sangria (tirar da gaveta)
          </button>
          <button type="button" className={`botao ${tipo === 'suprimento' ? 'principal' : ''}`} onClick={() => setTipo('suprimento')}>
            Suprimento (colocar)
          </button>
        </div>
        <div className="grade-campos">
          <label className="campo">
            Valor
            <input inputMode="decimal" placeholder="0,00" value={valor} onChange={(e) => setValor(e.target.value)} autoFocus />
          </label>
          <label className="campo">
            Motivo
            <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder={tipo === 'sangria' ? 'levar ao cofre' : 'mais troco'} />
          </label>
        </div>
        {erro && <p className="aviso erro" style={{ marginTop: 12 }}>{erro}</p>}
        <div className="modal-acoes">
          <button type="button" className="botao" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="botao principal">
            Registrar {tipo} <kbd>Enter</kbd>
          </button>
        </div>
      </form>
    </Modal>
  )
}

// ---------------------------------------------------------------- VENDA CONCLUÍDA
export function ModalConcluida({ venda, aoNovaVenda, aoReimprimir }) {
  useEffect(() => {
    function tecla(evento) {
      if (evento.key === 'Enter') {
        evento.preventDefault()
        aoNovaVenda()
      } else if (evento.key.toLowerCase() === 'p') {
        evento.preventDefault()
        aoReimprimir()
      }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [aoNovaVenda, aoReimprimir])

  return (
    <Modal titulo="Venda concluída" aoFechar={aoNovaVenda}>
      <div className="concluida">
        <span className="concluida-check" aria-hidden="true">✓</span>
        <p>Senha do pedido</p>
        <strong className="concluida-senha">{venda.senha_pedido}</strong>
        <p>Total {formatar(venda.total)}</p>
        {venda.troco > 0 && (
          <div className="concluida-troco">
            Troco <strong>{formatar(venda.troco)}</strong>
          </div>
        )}
        {venda.cliente_celular && <p className="texto-apagado">+{venda.pontos_estimados} pontos para {venda.cliente_nome || venda.cliente_celular}</p>}
      </div>
      <div className="modal-acoes">
        <button type="button" className="botao" onClick={aoReimprimir}>
          Reimprimir <kbd>P</kbd>
        </button>
        <button type="button" className="botao principal" onClick={aoNovaVenda}>
          Nova venda <kbd>Enter</kbd>
        </button>
      </div>
    </Modal>
  )
}
