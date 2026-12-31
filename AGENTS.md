# Copilot instructions

## Repository structure

This monorepo has no root `package.json`. Run npm scripts from a project directory or with `npm --prefix <project>`.

- `frontend` is the employer-facing Vue SPA, authenticated through BCeID.
- `admin-frontend` is the internal GEO staff portal, also a Vue SPA, authenticated via Azure.
- `backend` is the main Express REST API and uses PostgreSQL through Prisma.
- `backend-external` is a separate API for internal/external processing.
- `doc-gen-service` generates report PDFs.
- `clamav-service` provides virus scanning.
- `packages/@bcgov_vuetify-theme` contains the shared Vuetify theme package.

The backend is organized around Express routes in `src/v1/routes`, business logic in `src/v1/services`, and API types/validation in `src/v1/types`. In the admin portal, API calls live in `src/services`, Pinia stores in `src/store`, and page/filter UI in `src/components`.

## Build and test

Run commands from the repository root using `npm --prefix <project>`, or from the project directory. There is no root npm script.

| Project | Unit tests | Build | Other checks |
| --- | --- | --- | --- |
| `backend` | `npm --prefix backend test` (Vitest) | `npm --prefix backend run build` | `npm --prefix backend run test:integration` |
| `backend-external` | `npm --prefix backend-external test` (Jest) | `npm --prefix backend-external run build` | `npm --prefix backend-external run test:integration` |
| `admin-frontend` | `npm --prefix admin-frontend test` (Vitest) | `npm --prefix admin-frontend run build` | `npm --prefix admin-frontend run e2e` |
| `frontend` | `npm --prefix frontend test` (Vitest) | `npm --prefix frontend run build` | `npm --prefix frontend run e2e` |
| `doc-gen-service` | `npm --prefix doc-gen-service test` (Jest) | `npm --prefix doc-gen-service run build` | — |
| `clamav-service` | No test script | `npm --prefix clamav-service run build` | — |

Run one test by passing its path after `--`, for example:

```sh
npm --prefix backend test -- src/v1/services/admin-report-service.spec.ts
npm --prefix admin-frontend test -- src/components/__tests__/ReportsPage.spec.ts
npm --prefix backend-external test -- src/app.spec.ts
```

Backend and backend-external integration tests require their configured services. Frontend E2E tests require the relevant `.env.playwright` configuration.

## Project conventions

- For backend endpoints, keep request handling in routes and delegate business logic to services. Follow existing Zod validation and error-handling patterns.
- When changing a report-search filter, keep its accepted key, value, and operation consistent between the admin frontend filter builder/types and backend validation/query conversion.
- Make database changes through migrations and the existing Prisma pull/generate workflow. Do not hand-edit generated Prisma client files.
- Use existing Vue/Vuetify and Pinia patterns. Keep API calls in the project's API service rather than embedding HTTP calls in components.

## Formatting and line endings

- `.gitattributes` declares LF as the default line ending, with CRLF exceptions for `.cmd` and `.bat`. Normalize line endings for specific files with `git` like this `git add --renormalize path/to/file1 path/to/file2`.
- Use the package's Prettier configuration. Avoid formatting an entire source tree for a narrow change; inspect the diff after formatting.
