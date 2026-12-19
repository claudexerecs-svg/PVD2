// Janela por cima da tela (usada em pagamento, desconto, cliente...)
// Esc fecha a janela. O conteúdo decide os outros atalhos.
import { useEffect } from 'react'
import './Modal.css'

function Modal({ titulo, aoFechar, largura = 460, children }) {
  useEffect(() => {
    function tecla(evento) {
      if (evento.key === 'Escape') {
        evento.preventDefault()
        evento.stopPropagation()
        aoFechar?.()
      }
    }
    // "true" = escuta antes das outras telas, para o Esc fechar só a janela
    window.addEventListener('keydown', tecla, true)
    return () => window.removeEventListener('keydown', tecla, true)
  }, [aoFechar])

  return (
    <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && aoFechar?.()}>
      <div className="modal" style={{ width: largura }} role="dialog" aria-modal="true" aria-label={titulo}>
        <header className="modal-topo">
          <h2>{titulo}</h2>
          <button type="button" className="modal-fechar" onClick={aoFechar} aria-label="Fechar">
            <kbd>Esc</kbd>
          </button>
        </header>
        <div className="modal-corpo">{children}</div>
      </div>
    </div>
  )
}

export default Modal
