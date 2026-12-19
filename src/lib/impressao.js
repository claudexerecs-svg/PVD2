// Impressão em impressora térmica de 80 mm (ou "Salvar como PDF").
// Usa um iframe escondido: não abre janela nova e não é bloqueado pelo navegador.
// Dica: para imprimir sem a janela de confirmação, abra o Chrome com --kiosk-printing.
import { formatar } from './dinheiro'

const NOMES_PAGAMENTO = { dinheiro: 'Dinheiro', pix: 'Pix', credito: 'Crédito', debito: 'Débito', vr: 'Vale-refeição' }

// Evita que um nome de produto com "<" quebre o HTML
function esc(texto) {
  return String(texto ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
}

const ESTILO = `
  @page { size: 80mm auto; margin: 0; }
  * { box-sizing: border-box; }
  body { width: 72mm; margin: 0 auto; padding: 4mm 0; font: 12px/1.35 'Courier New', monospace; color: #000; }
  h1 { font-size: 15px; text-align: center; margin: 0 0 2px; }
  .centro { text-align: center; }
  .linha { display: flex; justify-content: space-between; gap: 6px; }
  .grande { font-size: 18px; font-weight: bold; }
  .enorme { font-size: 34px; font-weight: bold; text-align: center; margin: 6px 0; }
  .obs { padding-left: 10px; font-style: italic; }
  hr { border: none; border-top: 1px dashed #000; margin: 6px 0; }
  .quebra { page-break-after: always; break-after: page; }
`

// Imprime uma ou mais "vias" (cada uma numa página)
export function imprimir(vias) {
  const iframe = document.createElement('iframe')
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;'
  document.body.appendChild(iframe)

  const doc = iframe.contentDocument
  doc.open()
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><style>${ESTILO}</style></head><body>
    ${vias.map((via, i) => `<div class="${i < vias.length - 1 ? 'quebra' : ''}">${via}</div>`).join('')}
  </body></html>`)
  doc.close()

  // Espera o navegador montar a página antes de imprimir
  setTimeout(() => {
    const focoAnterior = document.activeElement
    iframe.contentWindow.focus()
    iframe.contentWindow.print() // no Chrome, espera a janela de impressão fechar

    // Devolve o teclado para a tela do caixa (senão as teclas "somem" no iframe)
    window.focus()
    if (focoAnterior && focoAnterior !== document.body) focoAnterior.focus()
    else iframe.blur()
    setTimeout(() => iframe.remove(), 1000)
  }, 150)
}

function cabecalho(loja) {
  return `
    <h1>${esc(loja?.nome)}</h1>
    ${loja?.cnpj ? `<div class="centro">CNPJ ${esc(loja.cnpj)}</div>` : ''}
    ${loja?.endereco ? `<div class="centro">${esc(loja.endereco)}</div>` : ''}
    ${loja?.telefone ? `<div class="centro">${esc(loja.telefone)}</div>` : ''}
    <hr>`
}

// Comprovante do cliente (não fiscal)
export function viaComprovante(venda, loja) {
  const data = new Date(venda.criado_em).toLocaleString('pt-BR')
  const itens = venda.itens
    .map(
      (i) => `
      <div>${i.quantidade} x ${esc(i.nome)}</div>
      <div class="linha"><span>&nbsp;&nbsp;${formatar(i.preco)} cada</span><span>${formatar(i.quantidade * i.preco - (i.desconto || 0))}</span></div>
      ${i.desconto ? `<div class="obs">desconto -${formatar(i.desconto)}</div>` : ''}
      ${i.observacao ? `<div class="obs">${esc(i.observacao)}</div>` : ''}`,
    )
    .join('')

  const pagamentos = venda.pagamentos
    .map((p) => `<div class="linha"><span>${NOMES_PAGAMENTO[p.forma]}</span><span>${formatar(p.valor)}</span></div>`)
    .join('')

  const descontos = (venda.desconto_venda || 0) + (venda.desconto_resgate || 0)

  return `
    ${cabecalho(loja)}
    <div class="centro grande">SENHA ${venda.senha_pedido}</div>
    <div class="centro">${data}</div>
    <hr>
    ${itens}
    <hr>
    <div class="linha"><span>Subtotal</span><span>${formatar(venda.subtotal - (venda.desconto_itens || 0))}</span></div>
    ${descontos ? `<div class="linha"><span>Descontos</span><span>-${formatar(descontos)}</span></div>` : ''}
    <div class="linha grande"><span>TOTAL</span><span>${formatar(venda.total)}</span></div>
    <hr>
    ${pagamentos}
    ${venda.troco ? `<div class="linha grande"><span>TROCO</span><span>${formatar(venda.troco)}</span></div>` : ''}
    ${venda.cliente_celular ? `<hr><div>Cliente: ${esc(venda.cliente_nome || venda.cliente_celular)}</div><div>Pontos ganhos: ${venda.pontos_estimados ?? 0}</div>` : ''}
    <hr>
    <div class="centro"><b>NÃO É DOCUMENTO FISCAL</b></div>
    ${loja?.mensagem_cupom ? `<div class="centro">${esc(loja.mensagem_cupom)}</div>` : ''}
    <div class="centro">Venda ${esc(venda.id.slice(0, 8))}</div>`
}

// Comanda da cozinha: só itens e observações, letras grandes
export function viaComanda(venda) {
  const hora = new Date(venda.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  return `
    <div class="centro">COZINHA · ${hora}</div>
    <div class="enorme">SENHA ${venda.senha_pedido}</div>
    ${venda.cliente_nome ? `<div class="centro grande">${esc(venda.cliente_nome)}</div>` : ''}
    <hr>
    ${venda.itens
      .map((i) => `<div class="grande">${i.quantidade}x ${esc(i.nome)}</div>${i.observacao ? `<div class="obs grande">» ${esc(i.observacao)}</div>` : ''}`)
      .join('')}
    <hr>`
}

// Resumo do fechamento de caixa
export function viaFechamento({ loja, operador, caixa, esperado, contado, diferencas }) {
  const formas = ['dinheiro', 'pix', 'credito', 'debito', 'vr']
  return `
    ${cabecalho(loja)}
    <div class="centro grande">FECHAMENTO DE CAIXA</div>
    <div>Operador: ${esc(operador)}</div>
    <div>Abertura: ${new Date(caixa.aberto_em).toLocaleString('pt-BR')}</div>
    <div>Fechamento: ${new Date().toLocaleString('pt-BR')}</div>
    <hr>
    <div class="linha"><span>Fundo de troco</span><span>${formatar(esperado.fundo_troco)}</span></div>
    <div class="linha"><span>Suprimentos</span><span>${formatar(esperado.suprimentos)}</span></div>
    <div class="linha"><span>Sangrias</span><span>-${formatar(esperado.sangrias)}</span></div>
    <div class="linha"><span>Vendas (${esperado.qtd_vendas})</span><span>${formatar(esperado.total_vendido)}</span></div>
    <div class="linha"><span>Canceladas</span><span>${esperado.qtd_canceladas}</span></div>
    <hr>
    ${formas
      .map(
        (f) => `<div><b>${NOMES_PAGAMENTO[f]}</b></div>
        <div class="linha"><span>Esperado</span><span>${formatar(esperado[f])}</span></div>
        <div class="linha"><span>Contado</span><span>${formatar(contado[f] || 0)}</span></div>
        <div class="linha"><span>Diferença</span><span>${formatar(diferencas[f])}</span></div>`,
      )
      .join('')}
    <hr>
    <div class="linha grande"><span>DIFERENÇA</span><span>${formatar(formas.reduce((s, f) => s + diferencas[f], 0))}</span></div>
    <br><br><div class="centro">_____________________________</div><div class="centro">Assinatura</div>`
}
