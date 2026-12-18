# WF Phone Store — catálogo + painel /admin

Catálogo de **iPhone e Xiaomi** da WF Phone Store (Sertãozinho - SP), com painel para a equipe controlar o estoque.

- `index.html` — catálogo público (filtro por marca, condição e modelo; botão de WhatsApp com o aparelho na mensagem)
- `admin/` — painel da loja (`seusite.com.br/admin/`)
- `assets/config.js` — **único arquivo para editar**: URL e chave pública do Supabase
- `setup.sql` — cria o banco no Supabase (rodar uma vez)

Sem o Supabase configurado, o site roda em **modo demonstração** (dados só no navegador).
Login de teste: `dono@wfphonestore.com` / `wf2026`.

## Quem faz o quê no painel

| | Dono | Funcionário |
|---|:---:|:---:|
| Cadastrar, editar e excluir aparelhos | ✓ | ✓ |
| Marcar disponível / reservado / vendido | ✓ | ✓ |
| Adicionar e remover pessoas da equipe | ✓ | |
| Alterar WhatsApp, Instagram e endereço da loja | ✓ | |

Cada aparelho mostra quem mexeu por último.

## Deixar funcionando de verdade (≈10 min)

1. Crie um projeto grátis no [supabase.com](https://supabase.com) (região São Paulo).
2. No `setup.sql`, troque `email-do-dono-da-wf@gmail.com` pelo e-mail do dono (minúsculas).
   Supabase → **SQL Editor** → cole tudo → **Run**.
3. Supabase → **Authentication → Sign In / Providers → Email**: desligue **Confirm email**
   (assim as contas que o dono cria para os funcionários já funcionam na hora).
4. Supabase → **Authentication → URL Configuration**: coloque o endereço do site em *Site URL*
   e `https://SEUSITE/admin/` em *Redirect URLs* (para o "Esqueci minha senha").
5. Supabase → **Project Settings → API**: copie *Project URL* e a chave *anon public*
   (ou *publishable*) para `assets/config.js`.
6. Suba os arquivos (GitHub Pages ou Hostinger `public_html`).
7. O dono abre `/admin/`, toca em **Primeiro acesso**, cria a senha e já entra como dono.
   Em **Equipe** ele adiciona os funcionários (com senha pronta ou para eles criarem em "Primeiro acesso").
   Em **Conta** coloca o WhatsApp da loja.

## Fotos rápidas

O painel reduz cada foto no próprio celular antes de subir e gera duas versões em WebP:
uma miniatura (~10–20 KB) para os cards e uma grande (~1200 px) que só carrega ao abrir o aparelho.
O catálogo lê o estoque direto da API, sem carregar biblioteca extra.
