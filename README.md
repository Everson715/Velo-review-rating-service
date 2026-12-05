# VELO — Review & Rating Service (`Velo-review-rating-service`)

Microsserviço responsável por avaliações pós-corrida, cálculo agregado de notas, estatísticas e moderação de denúncias no ecossistema **VELO**.

## Stack & Segurança
- **Linguagem / Framework:** TypeScript + NestJS 11 + TypeORM + `@nestjs/cache-manager` + `@nestjs/terminus`
- **Banco de Dados:** PostgreSQL 15 dedicado (`velo_reviews` — tabelas `reviews` e `reports`) + cache isolado em memória (ou Redis dedicado via `REDIS_HOST`)
- **Autenticação & RBAC:** Validação criptográfica **RS256 via JWKS** nativa (`node:crypto` consumindo `/api/v1/auth/certs` com cache de chaves e checagem de `iss`, `aud` e `exp`); `RolesGuard` (`PASSENGER`, `DRIVER`, `ADMIN`) e proteção contra **IDOR** (`403 Forbidden`)
- **Container:** Multi-stage build (`node:20-alpine`), execução non-root (`USER node`), healthcheck em `/health`

## Principais Endpoints (via API Gateway `/api/v1`)

| Método | Rota | Papel (RBAC) | Descrição |
|---|---|---|---|
| `POST` | `/api/v1/reviews` | `PASSENGER`, `DRIVER` | Cria avaliação (bloqueia autoavaliação com `400`) |
| `GET` | `/api/v1/reviews/:id` | Autenticado | Consulta avaliação por UUID |
| `GET` | `/api/v1/reviews/drivers/:driver_id/rating` | Autenticado | Nota média e total de avaliações do motorista (cacheada) |
| `GET` | `/api/v1/reviews/passengers/:passenger_id/rating` | Autenticado | Nota média e total de avaliações do passageiro |
| `GET` | `/api/v1/reviews/stats/drivers/:driver_id` | Autenticado | Distribuição de notas (1 a 5 estrelas) |
| `POST` | `/api/v1/reviews/:review_id/report` | `PASSENGER`, `DRIVER` (somente o avaliado) | Denuncia avaliação recebida (protegido contra IDOR -> `403`) |
| `PATCH` | `/api/v1/reviews/reports/:report_id/resolve` | **`ADMIN`** | Modera e resolve denúncia (`RESOLVED` + ocultação da review) |
| `GET` | `/health` | Interno | Healthcheck do serviço e conexão PostgreSQL |

## Testes & Build

```bash
npm run build
npm test
```
Suite Jest valida regras de negócio do `ReviewsService` (bloqueio de autoavaliação e invalidação de cache) e `RolesGuard` (`200`/`403`).
