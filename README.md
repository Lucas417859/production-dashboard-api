# Production Dashboard API

API REST de apontamento de produção por turno e linha: meta, quantidade produzida, refugos e indicadores agregados de eficiência e taxa de refugo para alimentar um dashboard.

> Projeto de estudo/portfólio desenvolvido com apoio de IA e revisado/testado localmente (testes unitários e build). Os dados de seed são fictícios. Não é um sistema em produção e não contém dados reais de nenhuma empresa.

## Problema

Sem apontamento estruturado, o fechamento do turno vira número solto em papel ou planilha: não dá para comparar linhas, turnos ou dias, nem saber se a meta foi batida com qualidade ou com refugo alto. Esta API registra a produção por data/turno/linha com validações de consistência e expõe os indicadores já agregados, prontos para um front-end de dashboard consumir.

## Funcionalidades

- Registro de produção por data, turno (`MORNING`/`AFTERNOON`/`NIGHT`), linha e produto
- Meta do turno, quantidade produzida e refugos, com peças boas calculadas (`produced - scrap`)
- Indicadores por registro: atingimento da meta, eficiência e taxa de refugo
- Resumo agregado do período (`/dashboard/summary`) com totais e indicadores ponderados
- Quebras por linha (`/dashboard/by-line`) e por turno (`/dashboard/by-shift`)
- Filtros por período, linha e turno na listagem de registros
- Validação de consistência e erros em JSON consistente (`400`/`404`/`409`)

## Regras de domínio

- Meta deve ser maior que zero; produzido e refugo não podem ser negativos.
- Refugo nunca pode ser maior que o produzido (`scrap <= produced`) — senão `400`.
- Um registro por combinação data + turno + linha + produto; duplicar retorna `409`.
- **Peças boas** = `produced - scrap`. **Atingimento** = `produced / target`. **Eficiência** = `boas / target` (meta batida com qualidade). **Taxa de refugo** = `scrap / produced` (0 quando nada foi produzido).
- Nos agregados, os indicadores são **ponderados pelos totais** (soma das boas ÷ soma das metas), não média simples dos percentuais — assim um turno pequeno não distorce o período.
- Percentuais são devolvidos como número com 2 casas (ex.: `92.5` significa 92,5%).

## Stack

- Node.js + TypeScript
- Express (API HTTP)
- MySQL 8 + `mysql2` (pool de conexões e placeholders/prepared statements)
- `dotenv` para variáveis de ambiente
- Testes com o runner nativo `node:test` (via `tsx`), sem precisar de banco
- Docker Compose apenas para subir o MySQL local

## Estrutura de pastas

```text
.
├── sql/
│   ├── schema.sql                    # tabela production_records
│   └── seed.sql                      # registros fictícios
├── src/
│   ├── app.ts / server.ts
│   ├── config/env.ts
│   ├── db/pool.ts
│   ├── domain/production.ts          # indicadores e validação (puros)
│   ├── repositories/productionRepository.ts
│   ├── services/productionService.ts
│   ├── routes/                       # production-records e dashboard
│   ├── middleware/  errors/  validation/
├── tests/production.test.ts
├── docker-compose.yml                # somente o MySQL 8
└── .env.example
```

A separação é proposital: **rotas** cuidam de HTTP, **services** orquestram o caso de uso, **domain** guarda as regras puras (testáveis sem banco) e **repositories** concentram o SQL.

## Como rodar

Pré-requisitos: Node.js 20+ e Docker (para o MySQL local).

```bash
# 1. Subir o MySQL 8
docker compose up -d

# 2. Criar as tabelas e (opcional) inserir dados fictícios de exemplo
#    Aguarde o container ficar "healthy" antes deste passo.
docker exec -i production-dashboard-api-db mysql -uapp_user -papp_password production_dashboard < sql/schema.sql
docker exec -i production-dashboard-api-db mysql -uapp_user -papp_password production_dashboard < sql/seed.sql

# 3. Configurar o ambiente
cp .env.example .env

# 4. Instalar dependências e rodar em desenvolvimento
npm install
npm run dev
```

A API sobe em `http://localhost:3005`. Para rodar o build compilado: `npm run build && npm start`.

## Variáveis de ambiente

| Variável | Exemplo | Descrição |
|---|---|---|
| `PORT` | `3005` | Porta HTTP da API |
| `DB_HOST` | `127.0.0.1` | Host do MySQL |
| `DB_PORT` | `33065` | Porta do MySQL (mapeada no Docker Compose) |
| `DB_USER` | `app_user` | Usuário do banco |
| `DB_PASSWORD` | `app_password` | Senha do banco (exemplo local; nunca commite um `.env` real) |
| `DB_NAME` | `production_dashboard` | Nome do banco |

## Endpoints

| Método | Rota | Descrição |
|---|---|---|
| GET | `/health` | Status da API |
| POST | `/production-records` | Registra a produção de um turno/linha |
| GET | `/production-records` | Lista registros (filtros `from`, `to`, `line`, `shift`) |
| GET | `/production-records/:id` | Detalha um registro com indicadores |
| GET | `/dashboard/summary` | Totais e indicadores do período (`from`/`to` opcionais) |
| GET | `/dashboard/by-line` | Indicadores agregados por linha |
| GET | `/dashboard/by-shift` | Indicadores agregados por turno |

Erros seguem sempre o formato `{ "error": { "code": "...", "message": "..." } }`, com `400` para validação, `404` para recurso não encontrado e `409` para conflito de regra de negócio.

### Exemplos com curl

```bash
# Registrar a producao de um turno (meta 1000, produzido 980, refugo 20)
curl -X POST http://localhost:3005/production-records \
  -H "Content-Type: application/json" \
  -d '{"productionDate":"2026-01-10","shift":"MORNING","lineName":"Linha 1 (ficticio)","productName":"Produto de exemplo","targetQuantity":1000,"producedQuantity":980,"scrapQuantity":20}'
# Resposta inclui goodQuantity=960, attainmentPercent=98, efficiencyPercent=96,
# scrapRatePercent=2.04
```

```bash
# Refugo maior que o produzido e recusado (400)
curl -X POST http://localhost:3005/production-records \
  -H "Content-Type: application/json" \
  -d '{"productionDate":"2026-01-10","shift":"NIGHT","lineName":"Linha 1 (ficticio)","productName":"Produto de exemplo","targetQuantity":100,"producedQuantity":10,"scrapQuantity":11}'
```

```bash
# Dashboard: resumo do periodo e quebra por linha/turno
curl "http://localhost:3005/dashboard/summary?from=2026-01-01&to=2026-01-31"
curl "http://localhost:3005/dashboard/by-line?from=2026-01-01&to=2026-01-31"
curl "http://localhost:3005/dashboard/by-shift?from=2026-01-01&to=2026-01-31"
```

```bash
# Listar registros de uma linha em um periodo
curl "http://localhost:3005/production-records?line=Linha%201%20(ficticio)&from=2026-01-01&to=2026-01-31"
```

## Testes

```bash
npm test
```

Os testes cobrem as regras de domínio e a validação de entrada e rodam **sem banco de dados** — a integração com o MySQL é exercitada manualmente ao subir o Docker Compose e aplicar `sql/schema.sql`/`sql/seed.sql`.

## Aprendizados

- Indicador agregado correto é ponderado: somar numeradores e denominadores antes de dividir, em vez de tirar média de percentuais.
- Separar atingimento (produziu quanto da meta) de eficiência (quanto da meta virou peça boa) evita "bater meta" escondendo refugo.
- Validação de consistência na borda (`scrap <= produced`) protege todos os indicadores a jusante.
- Chave única data+turno+linha+produto no banco impede apontamento duplicado do mesmo turno.

## Próximos passos

- Front-end simples de dashboard consumindo `/dashboard/*` (gráficos por dia/linha).
- Motivos de refugo e paradas (categorias) para análise de Pareto.
- Meta por hora e acompanhamento intra-turno, não só fechamento.
- Exportação CSV do período para análise em planilha/BI.

## Licença

MIT — veja [LICENSE](LICENSE).
