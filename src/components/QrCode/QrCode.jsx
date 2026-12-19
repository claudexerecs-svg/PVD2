// Desenha um QR Code a partir de um texto (usado no Pix).
// Usa a biblioteca "qrcode" (instale com: npm install qrcode)
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

function QrCode({ texto, tamanho = 240 }) {
  const [imagem, setImagem] = useState('')

  useEffect(() => {
    if (!texto) return
    QRCode.toDataURL(texto, { width: tamanho, margin: 1, errorCorrectionLevel: 'M' })
      .then(setImagem)
      .catch((erro) => console.error('QR Code:', erro))
  }, [texto, tamanho])

  if (!texto || !imagem) return null
  return <img src={imagem} width={tamanho} height={tamanho} alt="QR Code Pix" style={{ background: '#fff', borderRadius: 8 }} />
}

export default QrCode
