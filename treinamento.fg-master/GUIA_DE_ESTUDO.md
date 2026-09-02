# Guia de estudo — Sistema de Gestão de Treinamentos

> Análise do repositório em 02/09/2026. Este material distingue o que está planejado na documentação do que foi realmente implementado no código.

## Resumo para apresentar

É uma API REST em **Node.js, TypeScript e Express** para administrar treinamentos corporativos presenciais. O produto previsto controla usuários, perfis/permissões, funcionários, instrutores, treinamentos, assinaturas, evidências, certificados e auditoria. A arquitetura planejada é **DDD Light**: o domínio organiza os módulos e o fluxo é `Controller → Service → Repository → Prisma`.

O código atual é a fundação técnica, não o produto completo. Ele inicia Express, valida variáveis de ambiente, possui health check e rota de teste, padroniza erros, registra logs e tem testes desses componentes. Ainda não existem autenticação, RBAC, CRUDs, entidades/tabelas Prisma, consultas MySQL, Swagger ou módulos de negócio.

## Problema e escopo

A solução substitui controles manuais e registros físicos por uma aplicação web centralizada, rastreável e auditável.

```text
Cadastros → planejamento → responsáveis/instrutores/participantes
→ execução presencial → assinaturas e fotos → encerramento
→ certificados → histórico e auditoria
```

O treinamento é presencial e ocorre em uma única data. Usuários autorizados acessam o sistema; participantes e instrutores externos não o acessam diretamente, exceto para assinatura presencial quando aplicável.

| Módulo previsto | Responsabilidade |
|---|---|
| Usuários | Login, cadastro, inativação, senha e consulta; cada usuário vincula-se a funcionário. |
| Perfis | RBAC: permissões chegam por perfis, não diretamente; usuário pode ter vários. |
| Funcionários | Cadastro, importação de planilha, atualização, inativação e histórico. |
| Instrutores | Cadastro interno/externo, atualização, inativação e treinamentos ministrados. |
| Treinamentos | Planejamento, vínculos, execução, assinaturas, fotos, encerramento e certificado. |
| Auditoria | Registrar usuário, data/hora, operação e estados anterior/posterior. |

Regras principais: só autenticados acessam; inativos não fazem login; remover perfil revoga permissões; funcionário pode existir sem usuário; instrutor externo não acessa o sistema. Treinamento precisa de responsável e instrutor e, para encerrar, de participante. Assinaturas só são coletadas durante a execução, guardam data/hora/IP/geolocalização e não mudam após encerramento. Fotos são evidências prévias; certificado é posterior e único. Dados históricos usam exclusão lógica (`deleted_at`).

## Arquitetura e endpoints

```text
Cliente → Express (app.ts)
             ├─ express.json()
             ├─ GET /health
             ├─ /api → Router
             ├─ fallback 404
             └─ errorMiddleware → log + resposta segura

Planejado: Controller → Service/caso de uso → Repository → Prisma → MySQL
```

**DDD Light** é DDD pragmático: usa linguagem do negócio e módulos por conceito, mas não aggregates, value objects, domain events, factories complexas ou CRUD genérico. Prefere composição a herança. A estrutura esperada de um módulo inclui controller, routes, schema Zod, repository e um service para cada caso de uso. Esses módulos ainda não existem.

| Endpoint | Resultado | Observação |
|---|---|---|
| `GET /health` | `200 { status: "UP", timestamp: ISO }` | Processo HTTP vivo; não testa banco. |
| `GET /api/teste` | `200 { message: "API is running" }` | Rota temporária. |
| rota inexistente | `404 { success:false, error:{ code:"NOT_FOUND", message:"Rota não encontrada." } }` | Fallback. |

### Fluxo de erro

```text
Rota/service lança erro → asyncHandler encaminha rejeição com next(error)
→ errorMiddleware normaliza → Pino registra → cliente recebe JSON seguro
```

Zod inválido vira 400/`VALIDATION_ERROR` com issues. Prisma `P2002` (unicidade) vira 409/`CONFLICT`; `P2025` (registro ausente) vira 404/`NOT_FOUND`; erro desconhecido vira 500/`INTERNAL_ERROR`, sem detalhes técnicos para o cliente.

## Arquivos do código

| Arquivo | Função |
|---|---|
| `src/server.ts` | Entrada executável: inicia `app.listen(env.PORT)` e registra porta, ambiente e URL. |
| `src/app.ts` | Cria Express, JSON parser, `/health`, router `/api`, fallback 404 e, por último, middleware de erro. A ordem importa no Express. |
| `src/routes/index.ts` | Cria Router e contém somente `GET /teste`. Importa Zod, `asyncHandler` e erros sem uso: preparação para evolução. |
| `src/config/env.ts` | Único acesso ao ambiente: dotenv + schema Zod; falha cedo se houver variável inválida/ausente. |
| `src/config/openapi.ts` | Vazio: OpenAPI/Swagger ainda não implementado. |
| `core/errors/error-types.ts` | Catálogo tipado: 500, 400, 404, 401, 403 e 409; `satisfies` confere forma sem perder tipos. |
| `core/errors/app-error.ts` | Erro da aplicação com código, status, mensagem, detalhes e causa. |
| `core/errors/error-normalizer.ts` | Traduz Zod, Prisma e outros erros para `AppError`. |
| `core/errors/index.ts` | Reexporta a API de erros (*barrel*). |
| `core/middleware/async-handler.ts` | Encaminha rejeições assíncronas a `next(error)`; está pronto, mas ainda sem rota usando-o. |
| `core/middleware/error-middleware.ts` | Normaliza, registra método/URL/IP e responde `{ success:false, error:{code,message,details?} }`. |
| `core/logger/options.ts` | Configura nível; em desenvolvimento usa `pino-pretty`. |
| `core/logger/index.ts` | Cria uma instância única do Pino. |
| `core/logger/redact.ts` | Lista dados para mascarar, mas não foi conectada a Pino ainda. |
| `core/routing/*.ts` | Tipos/registro de metadados de rota; possível base de OpenAPI, não integrado. |
| `core/utils/calcular-desconto.ts` | Utilitário-exemplo: valida intervalo e calcula desconto; não é do domínio. |
| `prisma/schema.prisma` | Gera cliente e define MySQL por `DATABASE_URL`, mas não contém `model`; não há tabelas/migrações. |

## Modelo de dados esperado

MySQL é o banco planejado; Prisma é o ORM (*Object-Relational Mapping*): gera cliente TypeScript, consultas e migrações. O modelo conceitual prevê Usuários, Funcionários, Instrutores, Treinamentos, Perfis, Permissões, Participações, Responsáveis, Assinaturas, Evidências, Certificados e Auditoria. Relações N:N exigem tabelas associativas: Usuário–Perfil, Perfil–Permissão, Funcionário–Treinamento, Instrutor–Treinamento e Responsável–Treinamento. A documentação pede PK numérica, FKs `<entidade>_id`, timestamps e exclusão lógica.

Isso é planejado: o schema físico não foi construído e anexos/DER são placeholders.

## Bibliotecas diretas

### Produção

| Biblioteca | O que faz | Uso atual |
|---|---|---|
| `express` | Framework HTTP de rotas e middlewares. | Em uso. |
| `zod` | Validação em runtime e inferência de tipos. | Ambiente e erros. |
| `dotenv` | Carrega `.env` em `process.env`. | Em uso por `dotenv/config`. |
| `pino` | Logger estruturado rápido. | Em uso. |
| `pino-pretty` | Formata logs Pino para terminal. | Desenvolvimento. |
| `pino-http` | Middleware de logs automáticos HTTP. | Declarado, não integrado. |
| `@prisma/client` | Cliente tipado para Prisma. | Apenas classes de erro; sem queries. |
| `bcrypt` | Hash adaptativo de senha. | Login futuro; sem uso. |
| `jsonwebtoken` | Assina/verifica JWT. | Login futuro; sem uso. |
| `@asteasolutions/zod-to-openapi` | Converte Zod para OpenAPI. | Declarado; sem implementação. |
| `swagger-ui-express` | UI para explorar/testar OpenAPI. | Declarado; sem implementação. |

### Desenvolvimento

| Grupo | Biblioteca(s) | Papel |
|---|---|---|
| Linguagem/build | `typescript`, `tsx`, `tsc-alias` | Compila TS, executa em watch e corrige alias `@/` no `dist`. |
| Banco | `prisma` | CLI para gerar cliente, migrações e Prisma Studio. |
| Testes | `vitest`, `supertest` | Runner/assertions e HTTP ao app sem abrir porta real. |
| Estilo | `eslint`, `@eslint/js`, `typescript-eslint`, `globals`, `eslint-config-prettier`, `prettier` | Análise estática e formatação. |
| Tipos | pacotes `@types/*` | Tipos TypeScript para bibliotecas JS; não executam em runtime. |
| Git | `husky`, `lint-staged` | Hooks e lint/format somente nos arquivos staged. |

`package-lock.json` fixa versões transitivas para instalações reproduzíveis.

## Configuração e comandos

Variáveis exigidas: `NODE_ENV` (`development|test|production`), `PORT`, `DATABASE_URL`, segredos JWT de no mínimo 32 caracteres, duração dos tokens e `LOG_LEVEL` (`fatal` a `trace`). Nunca exponha valores reais de `.env`.

| Comando | Efeito |
|---|---|
| `npm install` | Instala dependências. |
| `npm run dev` | Roda `tsx watch src/server.ts`. |
| `npm run build` | Compila para `dist` e corrige aliases. |
| `npm start` | Roda produção após build. |
| `npm run typecheck` | Verifica tipos sem emitir. |
| `npm run test` / `test:run` | Vitest watch / uma execução. |
| `npm run lint`, `lint:fix` | Analisa / corrige lint. |
| `npm run format`, `format:check` | Formata / confere formato. |
| `npm run prisma:generate`, `migrate`, `deploy`, `studio` | Gera cliente, migra em dev, aplica migrações e abre Studio. |

O `Makefile` repete atalhos; no Windows, use `npm run ...` se não tiver `make`. TypeScript usa `strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `noImplicitOverride` e `noFallthroughCasesInSwitch`; `ES2023` é alvo, `NodeNext` é o modelo de módulos e `@/*` aponta a `src/*`.

## Testes e verificação

- `app-error.test.ts`: propriedades do `AppError`.
- `error-normalizer.test.ts`: mapeamento de Prisma, Zod e erros desconhecidos.
- `error-middleware.test.ts`: contrato HTTP de erro, inclusive `details`.
- `calcular-desconto.test.ts`: valores normais e limites.
- `tests/app.test.ts`: no arquivo atual há uma conta simulada; não testa HTTP e é redundante. Deve ser substituído por testes de `/health` e 404.

`node_modules` não existe no diretório analisado. Por isso `typecheck`, `test:run` e `lint` não executaram: os binários `tsc`, `vitest` e `eslint` não estão instalados. Isso não prova erro nos testes. Próximo passo: instalar dependências e executar esses três comandos.

## Pendências/riscos importantes

1. Documentação detalha o sistema inteiro; código implementa só infraestrutura.
2. Sem models/migrações Prisma, não há persistência MySQL.
3. Auth/JWT, bcrypt, RBAC, OpenAPI/Swagger e `pino-http` são intenções, não funcionalidades concluídas.
4. `redact.ts` não foi aplicado ao Pino; segredos não são mascarados automaticamente nos logs.
5. Documento prevê sucesso como `{ success:true, data, meta }`, mas endpoints atuais respondem formatos diferentes.
6. Anexos e diagramas são placeholders.
7. `docs/01-Proposta-Comercial.md` está duplicado.
8. `.gitignore` possui `!.env`: isso deixa `.env` fora do ignore e pode permitir commit de segredos. Deve ignorar `.env` e liberar apenas `!.env.example`; rotacione chaves se já foram compartilhadas/versionadas.

## Perguntas prováveis

**Por que TypeScript?** Tipos detectam erros antes da execução e tornam contratos/refatoração mais seguros.

**Por que Zod se há TypeScript?** TypeScript não valida dados reais em runtime; Zod valida ambiente e futuras requisições e ainda infere tipos.

**Por que Prisma?** Cliente tipado e migrações; repositórios impedem que regra de negócio fique acoplada ao SQL.

**Por que `asyncHandler`?** No Express 4, rejeição de Promise pode não chegar ao middleware; ele chama `next(error)`.

**O que são P2002/P2025?** Códigos Prisma: violação de unicidade (409) e registro não encontrado (404).

**Por que 404 fica após rotas?** Express executa em ordem; antes delas interceptaria endpoints válidos.

**RBAC?** *Role-Based Access Control*: permissões são atribuídas por perfil/papel.

**Bcrypt é criptografia?** Não: é hash unidirecional para verificar senha. JWT é token assinado usado após login.

**Health check testa banco?** O atual não; só prova que o processo HTTP responde. Um readiness check futuro pode testar dependências críticas.

**Requisito funcional versus não funcional?** Funcional: emitir certificado. Não funcional: HTTPS, tempo de resposta, auditoria, disponibilidade.

## Fala de 60 segundos

“Este é o início de uma API REST para gerir todo o ciclo de treinamentos presenciais e substituir controles manuais. O escopo prevê usuários, RBAC, funcionários, instrutores, treinamentos, assinaturas, evidências, certificados e auditoria. A base usa Node, TypeScript e Express; Zod valida dados; Prisma será a persistência MySQL; Pino registra logs. A arquitetura é DDD Light, separando controller, caso de uso, repositório e banco. No estado atual, a fundação está pronta — ambiente validado, health check, rota de teste, erros padronizados e testes — enquanto os módulos de negócio são os próximos incrementos.”