// Gera o "Pix copia e cola" (padrão BR Code do Banco Central) com o valor exato.
// O QR Code da tela é só esse texto desenhado como QR.
//
// O texto é uma sequência de campos "ID + TAMANHO + VALOR" e termina com um
// código de verificação (CRC16) para o app do banco saber que nada foi alterado.

// Monta um campo: id "59", valor "LOJA" -> "5904LOJA"
function campo(id, valor) {
  const texto = String(valor)
  return id + String(texto.length).padStart(2, '0') + texto
}

// Tira acentos e caracteres que o padrão não aceita
function limpar(texto, tamanhoMaximo) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 $%*+\-./:]/g, '')
    .toUpperCase()
    .slice(0, tamanhoMaximo)
    .trim()
}

// Código de verificação CRC16-CCITT (exigido pelo padrão)
export function crc16(texto) {
  let crc = 0xffff
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1
      crc &= 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

// chave: chave Pix da loja | centavos: valor | nome/cidade: dados da loja | txid: identificador
export function gerarPixCopiaECola({ chave, centavos, nome, cidade, txid = '***' }) {
  const contaPix = campo('00', 'br.gov.bcb.pix') + campo('01', chave.trim())
  const identificador = String(txid).replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***'

  const semCrc =
    campo('00', '01') + //                       versão do padrão
    campo('26', contaPix) + //                   chave Pix
    campo('52', '0000') + //                     categoria do comércio
    campo('53', '986') + //                      moeda: real
    campo('54', (centavos / 100).toFixed(2)) + // valor
    campo('58', 'BR') + //                       país
    campo('59', limpar(nome, 25) || 'LOJA') + // nome de quem recebe
    campo('60', limpar(cidade, 15) || 'SAO PAULO') +
    campo('62', campo('05', identificador)) +
    '6304' //                                    início do CRC

  return semCrc + crc16(semCrc)
}
