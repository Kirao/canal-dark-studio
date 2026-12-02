# Canal Dark Studio

Painel para canal dark: encontra vídeos que viralizaram **acima do normal do próprio criador**, desmonta a fórmula,
escreve roteiros novos, narra com voz de IA (ou a sua voz clonada) e monta o vídeo com legenda palavra por palavra,
pronto para Shorts, Reels, TikTok e YouTube.

## Fluxo

| Etapa | O que faz | Ferramenta |
|---|---|---|
| 1. Buscador | Busca vídeos por tema/nicho e calcula o **x o normal** (views ÷ média do canal) | YouTube Data API |
| 2. Escolhidos | Você marca os virais que quer usar de referência | — |
| 3. Desmontagem | Transcreve (upload do vídeo ou texto colado) e separa gancho, passos, prova e chamada | ElevenLabs Scribe + Claude |
| 4. Roteiro-máquina | Escreve roteiro original na mesma fórmula, com 3 ganchos para teste e regras de gancho | Claude (`src/lib/hook-rules.ts`) |
| 5. Montagem | Narração + legenda palavra por palavra + clipe/foto por cena, com prévia no navegador | ElevenLabs + Pexels |
| 6. Aprovar e agenda | Ao aprovar, o robô gera o MP4 final e sobe para download | FFmpeg no GitHub Actions + Vercel Blob |

## Configuração (uma vez)

1. **Vercel**: importe este repositório em vercel.com/new.
2. **Banco**: no projeto Vercel → Storage → crie um **Neon Postgres** (preenche `DATABASE_URL`).
3. **Arquivos**: Storage → crie um **Blob** (preenche `BLOB_READ_WRITE_TOKEN`).
4. **Chaves**: em Settings → Environment Variables, adicione as chaves do `.env.example`.
5. **Tabelas**: no seu computador, com `DATABASE_URL` no `.env`, rode `npm install && npx drizzle-kit push`.
6. **Robô de render**: no GitHub → Settings → Secrets and variables → Actions, crie os secrets
   `DATABASE_URL` e `BLOB_READ_WRITE_TOKEN`. O robô roda a cada 15 min (aba Actions → "Render" → Run para rodar na hora).

## Rodar localmente

```bash
cp .env.example .env.local   # preencha as chaves
npm install
npx drizzle-kit push         # cria as tabelas
npm run dev                  # http://localhost:3000
npm run render               # renderiza os vídeos aprovados (precisa de ffmpeg)
```

## Custos aproximados por Short (~45 s)

- Roteiro + desmontagem (Claude Opus 5.5): ~US$ 0,05 a 0,15
- Narração ElevenLabs: ~700 caracteres (plano Creator cobre ~140 Shorts/mês)
- YouTube API, Pexels, GitHub Actions: grátis nos limites normais

## Cuidados com monetização

Desde 2025 o YouTube não monetiza conteúdo "produzido em massa ou repetitivo". O app gera roteiros originais,
varia ganchos e visuais, e exige sua aprovação antes de cada vídeo. Revise fatos antes de publicar e não reposte
vídeos de terceiros: use as referências só para entender a fórmula.

## Próximos passos

- Referências do Instagram e TikTok (via Apify)
- Testes A/B automáticos de gancho, cor e enquadramento
- Imagens geradas por IA por cena (Higgsfield / ElevenLabs) no lugar do banco de imagens
- Postagem automática agendada (Metricool / APIs oficiais)
- Vídeos longos com dublagem em vários idiomas
