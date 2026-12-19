// Bolinha que mostra se o caixa está online e quantas vendas esperam envio.
// Verde = tudo enviado | Amarelo = sem internet ou enviando | Vermelho = precisa de atenção
import { usePdv } from '../../lib/pdv'
import './IndicadorConexao.css'

function IndicadorConexao() {
  const { fila } = usePdv()

  let cor = 'verde'
  let texto = 'Online · tudo enviado'

  if (fila.erros > 0) {
    cor = 'vermelho'
    texto = `${fila.erros} envio(s) com erro · avise o responsável`
  } else if (fila.sessaoExpirada) {
    cor = 'vermelho'
    texto = 'Sessão vencida · entre de novo para enviar'
  } else if (!fila.online || fila.semServidor) {
    cor = 'amarelo'
    texto = fila.pendentes ? `Offline · ${fila.pendentes} aguardando envio` : 'Offline · vendendo normalmente'
  } else if (fila.pendentes > 0) {
    cor = 'amarelo'
    texto = `Enviando ${fila.pendentes}...`
  }

  return (
    <div className="indicador" role="status" title={texto}>
      <span className={`indicador-bolinha ${cor}`} aria-hidden="true" />
      <span className="indicador-texto">{texto}</span>
    </div>
  )
}

export default IndicadorConexao
