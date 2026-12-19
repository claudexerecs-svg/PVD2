// Tela do DESENVOLVEDOR: saúde do sistema, fila offline, banco local e servidor
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { chamarFuncao } from '../../lib/api'
import { formatar } from '../../lib/dinheiro'
import { usePdv } from '../../lib/pdv'
import { listarFila, tentarErrosDeNovo } from '../../offline/fila'
import { todos, ler } from '../../offline/db'
import './Dev.css'

const dataHora = (v) => (v ? new Date(v).toLocaleString('pt-BR') : '—')

function Dev() {
  const { operador, fila, caixa, catalogo, enviarAgora } = usePdv()
  const [info, setInfo] = useState(null)
  const [erro, setErro] = useState('')
  const [latencia, setLatencia] = useState(null)
  const [filaLocal, setFilaLocal] = useState([])
  const [local, setLocal] = useState({})
  const [json, setJson] = useState(false)

  async function carregar() {
    const { dados, erro: e } = await chamarFuncao('dev_info')
    if (e) setErro(e)
    else {
      setErro('')
      setInfo(dados)
    }
    setFilaLocal((await listarFila()).sort((a, b) => a.ordem - b.ordem))
    setLocal({
      vendas: (await todos('vendas')).length,
      movimentos: (await todos('movimentos')).length,
      pedido: (await ler('pedido'))?.pedido?.itens?.length ?? 0,
    })
  }

  async function testarConexao() {
    const inicio = performance.now()
    const { error } = await supabase.rpc('caixa_aberto', { p_token: operador.token })
    setLatencia(error ? 'falhou' : Math.round(performance.now() - inicio))
  }

  useEffect(() => {
    carregar()
    testarConexao()
  }, [fila.pendentes, fila.erros])

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <div>
          <h1>Desenvolvedor</h1>
          <p>Diagnóstico do caixa, da fila offline e do banco.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="botao" onClick={testarConexao}>Testar conexão</button>
          <button type="button" className="botao" onClick={enviarAgora}>Enviar fila agora</button>
          <button type="button" className="botao" onClick={carregar}>Atualizar</button>
        </div>
      </header>

      {erro && <p className="aviso erro">{erro}</p>}

      <div className="cartoes">
        <div className="cartao cartao-numero">
          <span>Supabase (tempo de resposta)</span>
          <strong className={latencia === 'falhou' ? 'dev-ruim' : 'dev-bom'}>{latencia === null ? '...' : latencia === 'falhou' ? 'Falhou' : `${latencia} ms`}</strong>
        </div>
        <div className="cartao cartao-numero">
          <span>Fila offline</span>
          <strong>{fila.pendentes} pendente(s)</strong>
          <small>{fila.erros} com erro · {fila.online ? 'online' : 'OFFLINE'} · último envio {dataHora(fila.ultimoEnvio)}</small>
        </div>
        <div className="cartao cartao-numero">
          <span>Banco do navegador (IndexedDB)</span>
          <strong>{local.vendas ?? 0} vendas</strong>
          <small>{local.movimentos ?? 0} movimentos · pedido em andamento: {local.pedido ?? 0} itens</small>
        </div>
        <div className="cartao cartao-numero">
          <span>Catálogo guardado</span>
          <strong>{catalogo?.produtos?.length ?? 0} produtos</strong>
          <small>baixado em {dataHora(catalogo?.atualizado_em)}</small>
        </div>
      </div>

      {/* Fila de envio */}
      <h2 className="secao-titulo">Fila de envio</h2>
      {fila.erros > 0 && (
        <p className="aviso erro">
          Há operações recusadas pelo banco. Veja o motivo abaixo.{' '}
          <button type="button" className="botao pequeno" onClick={tentarErrosDeNovo}>Tentar de novo</button>
        </p>
      )}
      <div className="tabela-caixa">
        <table className="tabela">
          <thead><tr><th>Quando</th><th>Tipo</th><th>Tentativas</th><th>Situação</th><th>Erro</th></tr></thead>
          <tbody>
            {filaLocal.map((op) => (
              <tr key={op.id}>
                <td>{dataHora(op.criado_em)}</td>
                <td><code>{op.tipo}</code></td>
                <td>{op.tentativas}</td>
                <td>{op.status === 'erro' ? <span className="selo vermelho">erro</span> : <span className="selo amarelo">pendente</span>}</td>
                <td>{op.erro || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filaLocal.length && <p className="texto-apagado" style={{ padding: 14 }}>Fila vazia: tudo enviado. ✓</p>}
      </div>

      {/* Caixa e sessão */}
      <h2 className="secao-titulo">Este computador</h2>
      <div className="dev-lista">
        {[
          ['Usuário', `${operador.usuario} (${operador.perfil}) · loja ${operador.loja_codigo}`],
          ['Token da sessão', `${operador.token.slice(0, 8)}…`],
          ['Caixa aberto', caixa ? `${caixa.id.slice(0, 8)}… desde ${dataHora(caixa.aberto_em)} · fundo ${formatar(caixa.fundo_troco_centavos)}` : 'nenhum'],
          ['Service Worker (offline)', 'serviceWorker' in navigator ? (navigator.serviceWorker.controller ? 'ativo' : 'só na versão final (npm run build)') : 'não suportado'],
          ['Navegador', navigator.userAgent],
          ['Tela', `${window.innerWidth} × ${window.innerHeight}`],
        ].map(([nome, valor]) => (
          <div key={nome} className="dev-lista-item"><span>{nome}</span><code>{valor}</code></div>
        ))}
      </div>

      {info && (
        <>
          <h2 className="secao-titulo">Tabelas do servidor</h2>
          <div className="dev-tabelas">
            {Object.entries(info.tabelas).map(([t, n]) => (
              <div key={t} className="dev-tabela-item"><code>{t}</code><strong>{n}</strong></div>
            ))}
          </div>
          <p className="texto-apagado">{info.versao_banco} · hora do servidor {dataHora(info.hora_servidor)}</p>

          <h2 className="secao-titulo">Últimas vendas recebidas</h2>
          <div className="tabela-caixa">
            <table className="tabela">
              <thead><tr><th>Nº</th><th>Operador</th><th>Situação</th><th>Feita em</th><th>Chegou em</th><th className="direita">Atraso</th><th className="direita">Total</th></tr></thead>
              <tbody>
                {info.ultimas_vendas.map((v) => (
                  <tr key={v.numero}>
                    <td>{v.numero}</td>
                    <td>{v.operador}</td>
                    <td>{v.status}</td>
                    <td>{dataHora(v.criado_em)}</td>
                    <td>{dataHora(v.recebido_em)}</td>
                    <td className="direita">{v.atraso_segundos > 5 ? `${v.atraso_segundos}s (offline)` : `${v.atraso_segundos}s`}</td>
                    <td className="direita">{formatar(v.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="secao-titulo">Sessões abertas</h2>
          <div className="tabela-caixa">
            <table className="tabela">
              <thead><tr><th>Usuário</th><th>Perfil</th><th>Entrou</th><th>Expira</th></tr></thead>
              <tbody>
                {info.sessoes_ativas.map((s, i) => (
                  <tr key={i}><td>{s.usuario}</td><td>{s.perfil}</td><td>{dataHora(s.criada_em)}</td><td>{dataHora(s.expira_em)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <button type="button" className="botao" style={{ marginTop: 18 }} onClick={() => setJson(!json)}>
            {json ? 'Esconder' : 'Ver'} resposta bruta (JSON)
          </button>
          {json && <pre className="dev-json">{JSON.stringify(info, null, 2)}</pre>}
        </>
      )}
    </div>
  )
}

export default Dev
