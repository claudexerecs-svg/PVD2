// Aba "Importar planilha": o dono baixa o modelo, preenche e envia.
// O sistema mostra uma prévia ("38 válidos, 2 com erro na linha 14") e só grava depois de confirmar.
// Produtos que já existem (mesmo código curto, código de barras ou nome) são ATUALIZADOS.
import { useState } from 'react'
import { chamarFuncao } from '../../lib/api'
import { formatar, paraCentavos } from '../../lib/dinheiro'

const COLUNAS = ['nome', 'categoria', 'preco', 'custo', 'codigo_barras', 'codigo_curto', 'estoque', 'estoque_minimo']

const MODELO = [
  COLUNAS.join(';'),
  'Clássico;Hambúrgueres;24,90;9,80;;H1;60;15',
  'Coca-Cola Lata 350ml;Bebidas;6,90;3,20;7894900011517;B1;120;24',
  'Batata Frita P;Acompanhamentos;12,90;3,80;;A1;;',
].join('\n')

// Baixa o arquivo modelo (abre no Excel/Google Sheets)
function baixarModelo() {
  const arquivo = new Blob(['\ufeff' + MODELO], { type: 'text/csv;charset=utf-8' }) // \ufeff = acentos certos no Excel
  const link = document.createElement('a')
  link.href = URL.createObjectURL(arquivo)
  link.download = 'modelo-produtos.csv'
  link.click()
  URL.revokeObjectURL(link.href)
}

// Lê o CSV: aceita ";" ou "," como separador e campos entre aspas
function lerCsv(texto) {
  const linhas = texto.replace(/^\ufeff/, '').split(/\r?\n/).filter((l) => l.trim())
  if (!linhas.length) return []
  const separador = (linhas[0].match(/;/g) || []).length >= (linhas[0].match(/,/g) || []).length ? ';' : ','

  const dividir = (linha) => {
    const campos = []
    let atual = ''
    let aspas = false
    for (const ch of linha) {
      if (ch === '"') aspas = !aspas
      else if (ch === separador && !aspas) {
        campos.push(atual)
        atual = ''
      } else atual += ch
    }
    campos.push(atual)
    return campos.map((c) => c.trim())
  }

  const cabecalho = dividir(linhas[0]).map((c) => c.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_'))
  return linhas.slice(1).map((linha, i) => {
    const valores = dividir(linha)
    const obj = Object.fromEntries(cabecalho.map((c, j) => [c, valores[j] ?? '']))
    return { numeroLinha: i + 2, ...obj }
  })
}

// Confere cada linha e converte preços para centavos
function validar(linhas) {
  return linhas.map((l) => {
    const erros = []
    const preco = paraCentavos(l.preco)
    if (!l.nome) erros.push('nome vazio')
    if (!l.categoria) erros.push('categoria vazia')
    if (preco === null || preco < 0) erros.push('preço vazio ou inválido')
    const custo = l.custo ? paraCentavos(l.custo) : null
    if (l.custo && custo === null) erros.push('custo inválido')
    const estoque = l.estoque === '' || l.estoque === undefined ? null : parseInt(l.estoque, 10)
    if (l.estoque && Number.isNaN(estoque)) erros.push('estoque inválido')

    return {
      numeroLinha: l.numeroLinha,
      erros,
      dados: {
        nome: l.nome,
        categoria: l.categoria,
        preco,
        custo,
        codigo_barras: l.codigo_barras || null,
        codigo_curto: l.codigo_curto || null,
        estoque,
        estoque_minimo: l.estoque_minimo ? parseInt(l.estoque_minimo, 10) : null,
      },
    }
  })
}

function Importacao({ aoMudar }) {
  const [previa, setPrevia] = useState(null)
  const [mensagem, setMensagem] = useState(null)
  const [enviando, setEnviando] = useState(false)

  async function escolherArquivo(evento) {
    const arquivo = evento.target.files?.[0]
    if (!arquivo) return
    setMensagem(null)
    const linhas = validar(lerCsv(await arquivo.text()))
    if (!linhas.length) return setMensagem({ tipo: 'erro', texto: 'A planilha está vazia.' })
    setPrevia(linhas)
    evento.target.value = ''
  }

  const validas = previa?.filter((l) => l.erros.length === 0) ?? []
  const comErro = previa?.filter((l) => l.erros.length > 0) ?? []

  async function importar() {
    setEnviando(true)
    const { dados, erro } = await chamarFuncao('admin_importar_produtos', { p_linhas: validas.map((l) => l.dados) })
    setEnviando(false)
    if (erro) return setMensagem({ tipo: 'erro', texto: erro })
    setMensagem({ tipo: 'sucesso', texto: `Pronto! ${dados.novos} produto(s) novo(s) e ${dados.atualizados} atualizado(s).` })
    setPrevia(null)
    aoMudar()
  }

  return (
    <section>
      <div className="cartao import-passos">
        <div>
          <b>1.</b> Baixe o modelo e preencha (uma linha por produto). Preço no formato 12,50. Categoria que não existe é criada.
        </div>
        <div className="import-acoes">
          <button type="button" className="botao" onClick={baixarModelo}>⬇ Baixar modelo (.csv)</button>
          <label className="botao principal">
            ⬆ Escolher planilha preenchida
            <input type="file" accept=".csv,text/csv" onChange={escolherArquivo} hidden />
          </label>
        </div>
        <div className="texto-apagado">No Excel: Arquivo → Salvar como → "CSV (separado por ponto e vírgula)".</div>
      </div>

      {mensagem && <p className={`aviso ${mensagem.tipo}`} style={{ marginTop: 12 }}>{mensagem.texto}</p>}

      {previa && (
        <>
          <p className={`aviso ${comErro.length ? 'atencao' : 'sucesso'}`} style={{ marginTop: 12 }}>
            {validas.length} produto(s) válido(s){comErro.length ? `, ${comErro.length} com erro (não serão importados)` : ''}.
          </p>

          {comErro.length > 0 && (
            <ul className="import-erros">
              {comErro.map((l) => (
                <li key={l.numeroLinha}>Linha {l.numeroLinha}: {l.erros.join(', ')}</li>
              ))}
            </ul>
          )}

          <div className="tabela-caixa" style={{ maxHeight: 360 }}>
            <table className="tabela">
              <thead>
                <tr><th>Linha</th><th>Produto</th><th>Categoria</th><th className="direita">Preço</th><th>Código</th><th className="direita">Estoque</th></tr>
              </thead>
              <tbody>
                {validas.map((l) => (
                  <tr key={l.numeroLinha}>
                    <td>{l.numeroLinha}</td>
                    <td>{l.dados.nome}</td>
                    <td>{l.dados.categoria}</td>
                    <td className="direita">{formatar(l.dados.preco)}</td>
                    <td>{l.dados.codigo_curto || l.dados.codigo_barras || '—'}</td>
                    <td className="direita">{l.dados.estoque ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="modal-acoes">
            <button type="button" className="botao" onClick={() => setPrevia(null)}>Cancelar</button>
            <button type="button" className="botao principal" disabled={!validas.length || enviando} onClick={importar}>
              {enviando ? 'Importando...' : `Importar ${validas.length} produto(s)`}
            </button>
          </div>
        </>
      )}
    </section>
  )
}

export default Importacao
