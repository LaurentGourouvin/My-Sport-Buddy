---
name: ajouter-feature-api
description: Créer une fonctionnalité back-end NestJS en respectant l'architecture en couches presentation/application/domain/infrastructure.
---
# Ajouter une fonctionnalité API

1. **Domaine** (`src/domain/<feature>.ts`) : types, règles pures, interface du repository (`export interface XRepository`) + token (`export const X_REPOSITORY = Symbol('X_REPOSITORY')`). Aucun import Nest/TypeORM.
2. **Infrastructure** (`src/infrastructure/persistence/`) : entité TypeORM + classe `TypeOrmXRepository implements XRepository`.
3. **Application** (`src/application/<feature>.service.ts`) : service `@Injectable()` qui injecte `@Inject(X_REPOSITORY)`.
4. **Présentation** (`src/presentation/<feature>.controller.ts` + `dto/`) : controller fin, DTO `class-validator`, `@UseGuards(JwtAuthGuard)`.
5. **Module** (`src/modules/<feature>.module.ts`) : câbler `{ provide: X_REPOSITORY, useClass: TypeOrmXRepository }`, l'ajouter à `AppModule`.
6. Test unitaire des règles du domaine dans `src/domain/<feature>.spec.ts`.
7. `npm run build -w apps/api && npm test -w apps/api`.
