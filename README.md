# PDV Hamburgueria

Caixa (ponto de venda) web para hamburgueria, feito com **React + Vite + Supabase**.
Rápido no teclado, funciona **sem internet** e tem **tela do cliente** com Pix e fidelidade.

🌐 Site: https://claudexerecs-svg.github.io/PVD2/

## Telas

| Tela | Quem vê |
|------|---------|
| Login | todos |
| Abertura de caixa (fundo de troco) | todos |
| Caixa / venda (busca, código de barras, atalhos, desconto, observação, fidelidade) | todos |
| Pagamento dividido (dinheiro, Pix com QR Code, crédito, débito, VR) + troco | todos |
| Comprovante 80 mm e comanda da cozinha | todos |
| Sangria e suprimento | todos |
| Vendas do caixa (reimprimir, cancelar com senha do dono) | todos |
| Fechamento de caixa (esperado × contado × diferença, modo às cegas) | todos |
| Painel do dono (resumo, formas de pagamento, vendas por hora, mais vendidos, caixas, cancelamentos, estoque baixo, copiloto) | dono |
| Produtos, categorias, importação de planilha CSV e estoque | dono |
| Usuários e configurações da loja (Pix, fidelidade, regras) | dono |
| Tela do cliente (`#cliente/CODIGO`) | monitor/tablet do cliente |
| Desenvolvedor (fila offline, banco local, servidor) | dev |

## Atalhos do caixa

`F2` buscar · `3*H1` quantidade · `↑ ↓` itens · `+ −` quantidade · `F4` desconto · `F6` remover ·
`F7` observação · `F8` cliente · `F9` sangria · `F10` pagar · `Esc` voltar.
No pagamento: `1` dinheiro · `2` Pix · `3` crédito · `4` débito · `5` VR.

## Como rodar

```bash
npm install
npm run dev
```

O modo offline completo (abrir o site sem internet) funciona na versão final:

```bash
npm run build
npm run preview
```

Cada envio para a branch `main` publica o site no GitHub Pages automaticamente
(`.github/workflows/deploy.yml`).

## Como funciona por dentro

- **Dinheiro em centavos** (R$ 12,50 = 1250) para o caixa sempre bater.
- **Offline-first**: a venda é gravada no navegador (IndexedDB, `src/offline/db.js`) e um
  "carteiro" (`src/offline/fila.js`) envia em ordem para o Supabase quando há internet.
- **Sem duplicação**: o id da venda nasce no caixa; o banco ignora a mesma venda enviada duas vezes.
- **Segurança no banco**: todas as tabelas têm RLS e nenhum acesso direto; tudo passa por
  funções do Supabase que conferem o token da sessão, a loja e o perfil (operador, dono, dev).
- **Pix**: QR Code no padrão BR Code com o valor exato (`src/lib/pix.js`).

## Pastas

```
src/
  components/  Sidebar, Layout, Modal, IndicadorConexao, QrCode
  lib/         supabase, api, pdv (estado do caixa), dinheiro, pix, impressao, telaCliente
  offline/     db (IndexedDB) e fila (sincronização)
  pages/       Home (login), Caixa, Vendas, Fechamento, Painel, Produtos, Admin, Ajuda, Dev, TelaCliente
public/
  sw.js        Service Worker (abrir sem internet)
```
