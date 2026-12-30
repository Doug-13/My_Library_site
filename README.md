# Bibliotech: site

Site do Bibliotech (React + Vite). Usa a mesma conta e a mesma API do app.

- **Início**: sequência de leitura, meta do ano, livros em andamento e indicações.
- **Meus livros / Meus empréstimos**: a biblioteca pessoal, com progresso, nota, resenha e diário de cada livro.
- **Amigos / Mensagens**: seguir leitores, ver estantes, pedir livros emprestados.
- **Comunidades / Desafios**: publicações, enquetes, comentários, leitura em grupo e ranking.
- **Estatísticas / Perfil**: conquistas, pontos, preferências, convites e importação do Goodreads.
- **Ranking**: pódio, classificação com quem você segue, origem dos pontos e Leiturômetro, como no app. A posição também aparece no Início.
- **Bibliotecas**: gestão de bibliotecas reais, com acervo, exemplares (tombo), leitores, empréstimos, renovação, devolução, atrasos, regras e equipe.

## Rodar no computador (PowerShell)

```powershell
npm install
npm run dev
```

Abra http://localhost:5173. A API precisa aceitar esse endereço em `CORS_ORIGINS`.

Para usar o back local, crie um `.env.local` com `VITE_API_URL=http://localhost:3000`.

## O que a API precisa ter

1. A branch `feat/gestao-bibliotecas` do MyLibrary_Back na main (rotas `/libraries`).
2. No Render, `CORS_ORIGINS=https://mylibrary-90151.web.app,http://localhost:5173`.
3. A credencial do Firebase Admin configurada. As rotas `/libraries` sempre exigem login, mesmo com `AUTH_MODE=permissive`.

4. Para enviar fotos, capas e PDFs: no bucket do Cloudflare R2, em Settings > CORS policy, liberar o site:

```json
[
  {
    "AllowedOrigins": ["https://mylibrary-90151.web.app", "http://localhost:5173"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["content-type"],
    "MaxAgeSeconds": 3600
  }
]
```

## Publicar (Firebase Hosting)

```powershell
npx firebase-tools login
npm run deploy
```

Vai para https://mylibrary-90151.web.app, substituindo o que estiver publicado nesse endereço.

## Pastas

- `src/lib`: API, login, datas e busca de livros
- `src/components`: peças de interface
- `src/pages`: páginas; `src/pages/library` é a gestão de bibliotecas
