// Aba "Loja e configurações": dados do comprovante, chave Pix, fidelidade e regras do caixa
import { useEffect, useState } from 'react'
import { chamarFuncao } from '../../lib/api'
import { paraCentavos, paraTexto, formatar } from '../../lib/dinheiro'

function AdminLoja({ aoMudar }) {
  const [loja, setLoja] = useState(null)
  const [mensagem, setMensagem] = useState(null)
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    chamarFuncao('admin_loja').then(({ dados, erro }) => {
      if (erro) setMensagem({ tipo: 'erro', texto: erro })
      // valor do prêmio vira texto "24,90" para o campo
      else setLoja({ ...dados, valor_resgate: paraTexto(dados.valor_resgate_centavos) })
    })
  }, [])

  if (!loja) return <p className="texto-apagado">{mensagem?.texto || 'Carregando...'}</p>

  const mudar = (campo, valor) => setLoja({ ...loja, [campo]: valor })

  async function salvar(evento) {
    evento.preventDefault()
    setSalvando(true)
    const { erro } = await chamarFuncao('admin_salvar_loja', {
      l: {
        ...loja,
        valor_resgate_centavos: paraCentavos(loja.valor_resgate) ?? 0,
        pontos_por_real: parseInt(loja.pontos_por_real, 10) || 0,
        pontos_para_resgate: parseInt(loja.pontos_para_resgate, 10) || 100,
        desconto_max_pct: parseInt(loja.desconto_max_pct, 10) || 0,
      },
    })
    setSalvando(false)
    if (erro) return setMensagem({ tipo: 'erro', texto: erro })
    setMensagem({ tipo: 'sucesso', texto: 'Configurações salvas.' })
    aoMudar()
  }

  return (
    <form onSubmit={salvar}>
      {mensagem && <p className={`aviso ${mensagem.tipo}`}>{mensagem.texto}</p>}

      <div className="cartao loja-bloco">
        <h3>Dados da loja (saem no comprovante)</h3>
        <div className="grade-campos">
          <label className="campo">Nome da loja<input value={loja.nome || ''} onChange={(e) => mudar('nome', e.target.value)} required /></label>
          <label className="campo">CNPJ (opcional)<input value={loja.cnpj || ''} onChange={(e) => mudar('cnpj', e.target.value)} /></label>
          <label className="campo">Telefone<input value={loja.telefone || ''} onChange={(e) => mudar('telefone', e.target.value)} /></label>
          <label className="campo">Endereço<input value={loja.endereco || ''} onChange={(e) => mudar('endereco', e.target.value)} /></label>
          <label className="campo">Mensagem no fim do comprovante<input value={loja.mensagem_cupom || ''} onChange={(e) => mudar('mensagem_cupom', e.target.value)} /></label>
        </div>
      </div>

      <div className="cartao loja-bloco">
        <h3>Pix</h3>
        <div className="grade-campos">
          <label className="campo">Chave Pix (e-mail, celular, CPF/CNPJ ou aleatória)<input value={loja.chave_pix || ''} onChange={(e) => mudar('chave_pix', e.target.value)} /></label>
          <label className="campo">Cidade (como no banco)<input value={loja.cidade_pix || ''} onChange={(e) => mudar('cidade_pix', e.target.value)} /></label>
        </div>
        <p className="texto-apagado">O QR Code sai com o valor exato. O operador confirma o recebimento olhando o app do banco.</p>
      </div>

      <div className="cartao loja-bloco">
        <h3>Fidelidade pelo celular</h3>
        <div className="grade-campos">
          <label className="campo">Pontos por R$ 1,00 gasto<input inputMode="numeric" value={loja.pontos_por_real} onChange={(e) => mudar('pontos_por_real', e.target.value)} /></label>
          <label className="campo">Pontos para ganhar um prêmio<input inputMode="numeric" value={loja.pontos_para_resgate} onChange={(e) => mudar('pontos_para_resgate', e.target.value)} /></label>
          <label className="campo">Valor do prêmio (desconto em R$)<input inputMode="decimal" value={loja.valor_resgate} onChange={(e) => mudar('valor_resgate', e.target.value)} /></label>
        </div>
        <p className="texto-apagado">
          Exemplo: com {loja.pontos_por_real || 0} ponto(s) por real, quem juntar {loja.pontos_para_resgate || 0} pontos
          {Number(loja.pontos_por_real) > 0 && ` (gastando ${formatar(Math.ceil((loja.pontos_para_resgate / loja.pontos_por_real) * 100))})`} ganha{' '}
          {formatar(paraCentavos(loja.valor_resgate) || 0)} de desconto.
        </p>
      </div>

      <div className="cartao loja-bloco">
        <h3>Regras do caixa</h3>
        <div className="grade-campos">
          <label className="campo">Desconto máximo sem senha do dono (%)<input inputMode="numeric" value={loja.desconto_max_pct} onChange={(e) => mudar('desconto_max_pct', e.target.value)} /></label>
        </div>
        <div className="loja-checks">
          <label className="campo-check"><input type="checkbox" checked={loja.fechamento_cego} onChange={(e) => mudar('fechamento_cego', e.target.checked)} /> Fechamento às cegas (operador conta antes de ver o esperado)</label>
          <label className="campo-check"><input type="checkbox" checked={loja.imprimir_comprovante} onChange={(e) => mudar('imprimir_comprovante', e.target.checked)} /> Imprimir comprovante em toda venda</label>
          <label className="campo-check"><input type="checkbox" checked={loja.imprimir_comanda} onChange={(e) => mudar('imprimir_comanda', e.target.checked)} /> Imprimir comanda da cozinha em toda venda</label>
        </div>
      </div>

      <div className="modal-acoes">
        <button type="submit" className="botao principal grande" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar configurações'}</button>
      </div>
    </form>
  )
}

export default AdminLoja
