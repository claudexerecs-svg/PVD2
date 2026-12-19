// Cria a conexão com o Supabase uma única vez e exporta para o projeto todo
import { createClient } from '@supabase/supabase-js'

// Usa o arquivo .env.local se existir (VITE_SUPABASE_URL / VITE_SUPABASE_KEY);
// senão, usa os valores do projeto PVD abaixo.
// A chave "publishable" é pública e pode ficar no front-end.
// NUNCA coloque aqui a chave secreta / service_role.
const url =
  import.meta.env.VITE_SUPABASE_URL || 'https://zphabeecyugnksarndyh.supabase.co'
const chave =
  import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_2ko059M1tLXa0IxqsspMtg_acDer5Tt'

export const supabase = createClient(url, chave)
