// Dinheiro no sistema é SEMPRE guardado em centavos (número inteiro).
// R$ 12,50 vira 1250. Isso evita erro de arredondamento no fechamento do caixa.

// 1250 -> "R$ 12,50"
export function formatar(centavos) {
  return (Number(centavos || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

// 1250 -> "12,50" (para preencher campos de texto)
export function paraTexto(centavos) {
  return (Number(centavos || 0) / 100).toFixed(2).replace('.', ',')
}

// "12,50", "12.50", "R$ 12,50" ou "12" -> 1250. Texto inválido -> null
export function paraCentavos(texto) {
  if (typeof texto === 'number') return Math.round(texto * 100)
  const limpo = String(texto ?? '').trim().replace(/[R$\s]/g, '')
  if (!limpo) return null

  // Com vírgula: "1.234,50" -> 1234.50 ; sem vírgula: "12.5" -> 12.5
  const numero = limpo.includes(',') ? Number(limpo.replace(/\./g, '').replace(',', '.')) : Number(limpo)
  return Number.isFinite(numero) ? Math.round(numero * 100) : null
}
