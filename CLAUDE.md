# Escola Aquática — regras do projeto

Ferramenta interna dos instrutores do Clube Fluvial Portuense: preparar aulas por nível, consultar a biblioteca técnica de exercícios e criar fichas de treino imprimíveis. Uso principal: telemóvel, no piso da piscina, muitas vezes sem rede.

Fala e escreve sempre em português de Portugal (pt-PT).

## Stack

- TanStack Start (React 19, Vite), TypeScript estrito, Tailwind 4, shadcn/ui (base-nova), lucide-react.
- PostgreSQL com Drizzle ORM; autenticação com Better Auth. **Não é Supabase**: não há RLS; a autorização está no servidor, em `src/server/entities.ts`.
- Arranque local: ver README (`npm run db:up`, `db:migrate`, `db:seed`, `dev`). App em http://localhost:3000 (outra origem dá INVALID_ORIGIN).

## Comandos que têm de passar antes de um PR

```bash
npm run typecheck
npm run build
node scripts/library/build.mjs   # se mexeste em scripts/library/
```

## Produto

- Ferramenta do instrutor, não dos alunos. Sem dados pessoais de alunos.
- Mobile-first: alvos de toque grandes, texto legível ao sol, sem tabelas apertadas. Verifica em telemóvel e desktop.
- Offline é requisito: leitura com cache em `localStorage`; escritas sem rede vão para a fila (`offlineQueue.js`) e sincronizam depois.
- Todo o conteúdo fica atrás de login (rotas em `src/routes/_authed/`).

## Língua e conteúdo técnico

- Interface só em pt-PT. Termos: crol (não "crawl"), anca (não "quadril"), costas, bruços, mariposa, estilos, braçada, ação dos MI/MS, deslize. Nunca: crawl, quadril, nadadeira, placa.
- Não inventes conteúdo de natação. Os níveis e conteúdos vêm do programa do clube (`scripts/cfp/`, `scripts/niveis/`) e da Federação Portuguesa de Natação. Para mudar, altera a fonte e regenera; nunca edites a base à mão.
- Exercícios da biblioteca editam-se em `scripts/library/data/` e validam-se com `node scripts/library/build.mjs` (título único, ≥2 frases, ≥3 passos, ≥2 dicas, ≥2 erros, distâncias e equipamento por nível).
- Ilustrações: crianças de 8 a 11 anos, movimento e equipamento iguais ao exercício. Ficheiros em `public/exercicios/<CÓDIGO>.webp`.

## Interface

- Paleta verde do clube em modo escuro: fundo #062b16, superfícies #0d3f22, destaque #2fe06b, texto secundário #9bd0a8, bordas #186a35.
- Componentes da app em `src/components/swim/`: pequenos (~50 linhas), um por ficheiro, `export default` com o nome do ficheiro.
- `src/routeTree.gen.ts` é gerado (`npm run generate-routes`): não editar.

## Segurança

- Cada função de servidor valida a entrada com zod e verifica a sessão antes de ler ou escrever.
- `id`, `created_by_id`, `role` e datas de sistema nunca vêm do cliente.
- Alterar ou apagar: o autor ou um admin. Os exercícios do programa (CFP e BIB) só um admin.
- Cada regra de permissão tem um teste: autor, outro instrutor, admin, sem sessão.
- Segredos só em `.env` (nunca no git). O código do servidor só é importado dentro das funções de servidor.
- Nenhum dado pessoal em logs ou mensagens de erro. Contas de demo só em local.

## Base de dados

- Mudanças ao schema: editar `src/db/schema.ts` e `npm run db:generate`. Uma migração já aplicada nunca se reescreve nem se renomeia.
- Migrações e índices novos precisam de aprovação do Nuno antes do merge.
- Índice em cada coluna usada para filtrar ou verificar permissões. Listas não se cortam em silêncio.

## Forma de trabalhar

- Lê o código existente antes de alterar e segue o padrão. Diz o que entendeste e que ficheiros vais tocar.
- Não mudes nada fora do pedido. Se o pedido for ambíguo, pergunta antes de mudanças grandes.
- Funcionalidade nova ou grande: plano por fases primeiro (skill `planear-funcionalidade`), código só depois de aprovado.
- Testes primeiro (skill `testes-primeiro`) para cálculos e permissões.
- Revisão antes do PR (skill `revisao-codigo`); segurança com a skill `seguranca-supabase`, adaptada a esta stack.
- Uma branch e um PR por pedido, descrição em pt-PT, capturas de ecrã quando muda a interface.
- Commits: `tipo(área): descrição` em pt-PT (`feat`, `fix`, `docs`, `chore`, `perf`).
- Antes de abrir a app a muitos utilizadores, correr `perf/run.sh` contra staging.
