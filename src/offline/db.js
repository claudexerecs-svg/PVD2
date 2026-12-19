// Banco de dados DENTRO do navegador (IndexedDB).
// É aqui que o caixa guarda produtos, a venda em andamento e as vendas que
// ainda não subiram para o Supabase. Nunca usamos localStorage para vendas:
// ele é pequeno e frágil.
//
// "Gavetas" (object stores):
// - chaves:     valores soltos (catálogo, caixa aberto, pedido em andamento...)
// - fila:       operações esperando envio ao Supabase (vendas, sangrias...)
// - vendas:     cópia local das vendas do caixa (para fechamento e reimpressão)
// - movimentos: cópia local das sangrias e suprimentos

const NOME_BANCO = 'pdv-offline'
const VERSAO = 1

let conexao = null

function abrir() {
  if (!conexao) {
    conexao = new Promise((resolve, reject) => {
      const pedido = indexedDB.open(NOME_BANCO, VERSAO)

      // Roda só na primeira vez (ou quando a VERSAO muda): cria as gavetas
      pedido.onupgradeneeded = () => {
        const db = pedido.result
        if (!db.objectStoreNames.contains('chaves')) db.createObjectStore('chaves')
        for (const nome of ['fila', 'vendas', 'movimentos']) {
          if (!db.objectStoreNames.contains(nome)) db.createObjectStore(nome, { keyPath: 'id' })
        }
      }

      pedido.onsuccess = () => resolve(pedido.result)
      pedido.onerror = () => reject(pedido.error)
    })
  }
  return conexao
}

// Executa uma ação numa gaveta e espera a gravação terminar de verdade
async function usar(gaveta, modo, acao) {
  const db = await abrir()
  return new Promise((resolve, reject) => {
    const transacao = db.transaction(gaveta, modo)
    const requisicao = acao(transacao.objectStore(gaveta))
    transacao.oncomplete = () => resolve(requisicao?.result)
    transacao.onerror = () => reject(transacao.error)
    transacao.onabort = () => reject(transacao.error)
  })
}

// ----- Valores soltos (gaveta "chaves") -----
export const ler = (chave) => usar('chaves', 'readonly', (g) => g.get(chave))
export const gravar = (chave, valor) => usar('chaves', 'readwrite', (g) => g.put(valor, chave))
export const apagarChave = (chave) => usar('chaves', 'readwrite', (g) => g.delete(chave))

// ----- Registros com id (fila, vendas, movimentos) -----
export const salvar = (gaveta, registro) => usar(gaveta, 'readwrite', (g) => g.put(registro))
export const buscar = (gaveta, id) => usar(gaveta, 'readonly', (g) => g.get(id))
export const todos = (gaveta) => usar(gaveta, 'readonly', (g) => g.getAll())
export const apagar = (gaveta, id) => usar(gaveta, 'readwrite', (g) => g.delete(id))
