// Funções simples para salvar, ler e apagar o cookie de login.
// O cookie guarda os dados do operador e o TOKEN da sessão.
// Quem decide se o token vale é o banco (Supabase), não o navegador:
// mesmo que alguém edite o cookie, um token falso é recusado.

const NOME_COOKIE = 'pdv_operador'

// manterConectado = true  -> cookie dura 16 horas (mesmo tempo da sessão no banco)
// manterConectado = false -> some ao fechar o navegador
export function salvarOperador(operador, manterConectado) {
  const valor = encodeURIComponent(JSON.stringify(operador))

  let cookie = `${NOME_COOKIE}=${valor}; path=/; SameSite=Strict`

  if (manterConectado) {
    cookie += `; max-age=${60 * 60 * 16}`
  }

  // Em HTTPS (produção) o cookie só trafega por conexão segura
  if (window.location.protocol === 'https:') {
    cookie += '; Secure'
  }

  document.cookie = cookie
}

// Lê o operador do cookie. Retorna null se não houver ou estiver estragado.
export function lerOperador() {
  const item = document.cookie
    .split('; ')
    .find((parte) => parte.startsWith(`${NOME_COOKIE}=`))

  if (!item) return null

  try {
    const operador = JSON.parse(decodeURIComponent(item.split('=')[1]))
    // Cookie antigo (sem token) não serve mais
    return operador.token ? operador : null
  } catch {
    return null
  }
}

// Apaga o cookie (botão Sair ou sessão vencida)
export function apagarOperador() {
  document.cookie = `${NOME_COOKIE}=; path=/; max-age=0`
}
