# VELO — Review & Rating Service (`Velo-review-rating-service`)

Microsserviço responsável por avaliações pós-corrida, agregação de reputação (nota média e distribuição), denúncias com proteção contra IDOR e moderação administrativa no ecossistema **VELO**.

---

## Stack & Segurança
- **Linguagem / Framework:** TypeScript + NestJS 11 + TypeORM + `@nestjs/cache-manager` + `@nestjs/terminus`
- **Banco de Dados:** PostgreSQL 15 dedicado (`velo_reviews` — tabelas `reviews` e `reports`) + cache isolado em memória (ou Redis dedicado via `REDIS_HOST`)
- **Validação JWT (JWKS):** Verificação criptográfica **RS256** nativa (`node:crypto`) consumindo `/api/v1/auth/certs` com cache JWKS, validando assinatura, `exp`, `iss` (`velo-identity`) e `aud` (`velo-ecosystem`)
- **RBAC & IDOR:** `RolesGuard` restringindo criação de reviews a `PASSENGER`/`DRIVER` e moderação de denúncias a `ADMIN` (`403 Forbidden`); denúncia protegida contra IDOR (somente o usuário avaliado pode denunciar -> `403 Forbidden`); bloqueio de autoavaliação (`400 Bad Request`)
- **Container:** Multi-stage build (`node:20-alpine`), execução non-root (`USER node`), healthcheck em `/health`

---

## Diagrama UML de Classes (Domínio, Segurança e Módulos)

```mermaid
classDiagram
    class JwtAuthGuard {
        -jwksCache
        +canActivate(ExecutionContext) Promise~boolean~
        -getJwks(boolean) Promise~JwkKey[]~
    }

    class RolesGuard {
        -Reflector reflector
        +canActivate(ExecutionContext) boolean
    }

    class ReviewsController {
        -ReviewsService reviewsService
        +create(CreateReviewDto, user) Review
        +getDriverRating(driverId) RatingSummary
        +getPassengerRating(passengerId) RatingSummary
        +getDriverStats(driverId) RatingDistribution
        +findOne(id) Review
    }

    class ReportsController {
        -ReportsService reportsService
        +createReport(reviewId, CreateReportDto, user) Report
        +resolveReport(reportId, ResolveReportDto) Report
    }

    class ReviewsService {
        -Repository~Review~ reviewRepository
        -Cache cacheManager
        +createReview(CreateReviewDto, raterId) Review
        +getReviewById(id) Review
        +getRating(userId) RatingSummary
        +getStats(userId) RatingDistribution
    }

    class ReportsService {
        -Repository~Report~ reportRepository
        -DataSource dataSource
        +createReport(reviewId, reporterId, CreateReportDto) Report
        +resolveReport(reportId, note, hideReview) Report
    }

    class Review {
        <<entity>>
        +UUID id
        +UUID trip_id
        +UUID rater_id
        +UUID rated_id
        +int rating
        +string comment
        +ReviewStatus status
    }

    class Report {
        <<entity>>
        +UUID id
        +UUID review_id
        +UUID reporter_id
        +string reason
        +ReportStatus status
        +string moderator_note
    }

    ReviewsController ..> JwtAuthGuard
    ReviewsController ..> RolesGuard
    ReportsController ..> JwtAuthGuard
    ReportsController ..> RolesGuard
    ReviewsController --> ReviewsService
    ReportsController --> ReportsService
    ReviewsService --> Review
    ReportsService --> Report
    Report "0..*" --> "1" Review : references
```

---

## Estrutura de Diretórios

```text
Velo-review-rating-service/
├── Dockerfile                          # Multi-stage non-root (node:20-alpine, USER node)
├── .dockerignore / .gitignore
├── src/
│   ├── main.ts                         # Prefixo global api/v1 (exceto /health) + ValidationPipe
│   ├── app.module.ts
│   ├── config/{typeorm,cache}.config.ts
│   ├── common/
│   │   ├── decorators/{roles,user}.decorator.ts
│   │   ├── filters/http-exception.filter.ts
│   │   └── guards/{jwt-auth.guard,roles.guard,roles.guard.spec}.ts
│   └── modules/
│       ├── health/{health.controller,health.module}.ts
│       ├── reviews/{dto/create-review.dto,entities/review.entity,reviews.controller,reviews.service,reviews.service.spec,reviews.module}.ts
│       └── reports/{dto/{create,resolve}-report.dto,entities/report.entity,reports.controller,reports.service,reports.module}.ts
└── test/app.e2e-spec.ts
```

---

## Variáveis de Ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `PORT` | `3004` | Porta HTTP interna |
| `DB_HOST` / `DB_PORT` / `DB_NAME` | `velo-postgres-reviews` / `5432` / `velo_reviews` | PostgreSQL dedicado |
| `DB_USERNAME` / `DB_PASSWORD` | `velo_reviews_user` / `velo_reviews_pass` | Credenciais do banco |
| `JWKS_URI` | `http://identity-driver:8000/api/v1/auth/certs` | Endpoint JWKS do IAM |
| `JWT_ISSUER` / `JWT_AUDIENCE` | `velo-identity` / `velo-ecosystem` | Validação estrita de claims |
| `REDIS_HOST` *(opcional)* | *(in-memory)* | Se omitido, usa cache em memória isolado |

---

## Endpoints e Exemplos `curl` (via API Gateway)

| Método | Rota | Papel (RBAC) | Descrição |
|---|---|---|---|
| `POST` | `/api/v1/reviews` | `PASSENGER`, `DRIVER` | Cria avaliação (`400` se autoavaliação) |
| `GET` | `/api/v1/reviews/:id` | Autenticado | Busca avaliação por UUID |
| `GET` | `/api/v1/reviews/drivers/:driver_id/rating` | Autenticado | Média e contagem de avaliações (cacheada) |
| `GET` | `/api/v1/reviews/passengers/:passenger_id/rating` | Autenticado | Média e contagem do passageiro |
| `GET` | `/api/v1/reviews/stats/drivers/:driver_id` | Autenticado | Distribuição de estrelas (1 a 5) |
| `POST` | `/api/v1/reviews/:review_id/report` | `PASSENGER`, `DRIVER` (avaliado) | Denuncia avaliação (IDOR -> `403`) |
| `PATCH` | `/api/v1/reviews/reports/:report_id/resolve` | **`ADMIN`** | Modera e resolve denúncia (`RESOLVED`) |

```bash
# Criar avaliação (PASSENGER avaliando DRIVER)
curl -s -X POST http://localhost/api/v1/reviews \
  -H "Authorization: Bearer $PASSENGER_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"trip_id\":\"$TRIP_ID\",\"rated_id\":\"$DRIVER_ID\",\"rating\":5,\"comment\":\"Excelente!\"}"

# Resolver denúncia (ADMIN)
curl -s -X PATCH http://localhost/api/v1/reviews/reports/$REPORT_ID/resolve \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"moderator_note":"Revisado pela moderação","hide_review":true}'
```

---

## Execução e Testes

```bash
npm ci
npm run build
npm test          # 2 suites / 4 testes unitários Jest
```
