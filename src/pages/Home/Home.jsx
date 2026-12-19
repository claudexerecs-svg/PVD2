// Tela de login do operador do caixa (PVD)
import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import './Home.css'

// onLogin: função recebida do App, chamada quando o login dá certo
function Home({ onLogin }) {
  // Estados que guardam o que o operador digita no formulário.
  // O usuário já vem preenchido com o último que entrou neste computador.
  const [usuario, setUsuario] = useState(() => localStorage.getItem('pdv_ultimo_usuario') || '')
  const [senha, setSenha] = useState('')

  // Controla se a senha aparece em texto ou como bolinhas
  const [mostrarSenha, setMostrarSenha] = useState(false)

  // Checkbox "Manter conectado neste terminal" (já vem marcado)
  const [manterConectado, setManterConectado] = useState(true)

  // Mensagem de erro mostrada abaixo do formulário
  const [erro, setErro] = useState('')

  // true enquanto espera a resposta do Supabase (desativa o botão)
  const [carregando, setCarregando] = useState(false)

  // Executado quando o formulário é enviado (botão ou Enter)
  async function handleSubmit(evento) {
    evento.preventDefault() // impede a página de recarregar
    setErro('')

    // Validação simples antes de ir ao banco
    if (!usuario || !senha) {
      setErro('Preencha usuário e senha.')
      return
    }

    setCarregando(true)

    // Chama a função "login_operador" criada no Supabase.
    // Ela confere a senha no banco e devolve o operador com um token de sessão
    // (ou nada, se usuário/senha estiverem errados).
    const { data, error } = await supabase.rpc('login_operador', {
      p_usuario: usuario,
      p_senha: senha,
    })

    setCarregando(false)

    // Erro de conexão / servidor
    if (error) {
      setErro('Não foi possível conectar. Tente novamente.')
      console.error(error)
      return
    }

    // Lista vazia = usuário ou senha errados
    const operador = data[0]
    if (!operador) {
      setErro('Usuário ou senha incorretos.')
      return
    }

    // Usuário existe, mas está desativado (status "off")
    if (operador.status === 'off' || !operador.token) {
      setErro('Este usuário está desativado. Procure o gerente.')
      return
    }

    // Lembra o usuário (só o nome de usuário, nunca a senha)
    localStorage.setItem('pdv_ultimo_usuario', operador.usuario)

    // Login OK: avisa o App, que salva o cookie (com o token) e abre o sistema
    onLogin(operador, manterConectado)
  }

  return (
    <main className="home">
      <form className="login-card" onSubmit={handleSubmit}>
        {/* Título e subtítulo */}
        <h1 className="login-titulo">Entrar</h1>
        <p className="login-subtitulo">Use seu usuário e senha de operador.</p>

        {/* Campo Usuário */}
        <label className="login-label" htmlFor="usuario">
          Usuário
        </label>
        <div className="login-campo">
          {/* Ícone de pessoa */}
          <svg className="login-icone" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
          </svg>
          <input
            id="usuario"
            type="text"
            placeholder="ex.: carlos.souza"
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
            autoComplete="username"
            autoFocus={!usuario}
          />
        </div>

        {/* Linha com o rótulo Senha e o link "Esqueci a senha" */}
        <div className="login-linha">
          <label className="login-label" htmlFor="senha">
            Senha
          </label>
          <a href="#" className="login-link">
            Esqueci a senha
          </a>
        </div>

        {/* Campo Senha */}
        <div className="login-campo">
          {/* Ícone de cadeado */}
          <svg className="login-icone" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <input
            id="senha"
            // Alterna entre "password" (escondida) e "text" (visível)
            type={mostrarSenha ? 'text' : 'password'}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            autoComplete="current-password"
            autoFocus={!!usuario}
          />
          {/* Botão do olho que mostra/esconde a senha */}
          <button
            type="button"
            className="login-olho"
            onClick={() => setMostrarSenha(!mostrarSenha)}
            aria-label={mostrarSenha ? 'Esconder senha' : 'Mostrar senha'}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
        </div>

        {/* Checkbox manter conectado */}
        <label className="login-checkbox">
          <input
            type="checkbox"
            checked={manterConectado}
            onChange={(e) => setManterConectado(e.target.checked)}
          />
          Manter conectado neste terminal
        </label>

        {/* Botão de entrar (desativado enquanto carrega) */}
        <button type="submit" className="login-botao" disabled={carregando}>
          {carregando ? 'Entrando...' : 'Entrar no caixa'}
          {!carregando && <span aria-hidden="true">→</span>}
        </button>

        {/* Mensagem de erro (só aparece se houver erro) */}
        {erro && <p className="login-erro">{erro}</p>}
      </form>
    </main>
  )
}

export default Home
