// Gera um identificador único (UUID) no próprio computador do caixa.
// É ele que impede venda duplicada: se a mesma venda for enviada duas vezes,
// o banco percebe que o identificador já existe e ignora a segunda cópia.
export function novoId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID()

  // Alternativa para navegadores sem randomUUID (endereço sem HTTPS)
  const bytes = window.crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

// Data de hoje no fuso do computador, no formato "2026-12-18"
export function dataLocal(data = new Date()) {
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${data.getFullYear()}-${mes}-${dia}`
}
