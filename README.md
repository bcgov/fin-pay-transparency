[![Lifecycle:Maturing](https://img.shields.io/badge/Lifecycle-Stable-97ca00)](https://github.com/bcgov/fin-pay-transparency)

| Service in Monorepo | SonarCloud                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| frontend          | [![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=fin-pay-transparency_frontend&metric=alert_status)](https://sonarcloud.io/project/overview?id=fin-pay-transparency_frontend) [![Coverage](https://sonarcloud.io/api/project_badges/measure?project=fin-pay-transparency_frontend&metric=coverage)](https://sonarcloud.io/summary/new_code?id=fin-pay-transparency_frontend)                                 |
| admin-frontend    | [![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=fin-pay-transparency_admin-frontend&metric=alert_status)](https://sonarcloud.io/project/overview?id=fin-pay-transparency_admin-frontend) [![Coverage](https://sonarcloud.io/api/project_badges/measure?project=fin-pay-transparency_admin-frontend&metric=coverage)](https://sonarcloud.io/summary/new_code?id=fin-pay-transparency_admin-frontend)                     |
| backend           | [![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=fin-pay-transparency_backend&metric=alert_status)](https://sonarcloud.io/project/overview?id=fin-pay-transparency_backend) [![Coverage](https://sonarcloud.io/api/project_badges/measure?project=fin-pay-transparency_backend&metric=coverage)](https://sonarcloud.io/summary/new_code?id=fin-pay-transparency_backend)                                     |
| doc-gen-service   | [![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=fin-pay-transparency_doc-gen-service&metric=alert_status)](https://sonarcloud.io/project/overview?id=fin-pay-transparency_doc-gen-service) [![Coverage](https://sonarcloud.io/api/project_badges/measure?project=fin-pay-transparency_doc-gen-service&metric=coverage)](https://sonarcloud.io/summary/new_code?id=fin-pay-transparency_doc-gen-service)     |
| backend-external  | [![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=fin-pay-transparency_backend-external&metric=alert_status)](https://sonarcloud.io/project/overview?id=fin-pay-transparency_backend-external) [![Coverage](https://sonarcloud.io/api/project_badges/measure?project=fin-pay-transparency_backend-external&metric=coverage)](https://sonarcloud.io/summary/new_code?id=fin-pay-transparency_backend-external) |

# Pay Transparency Reporting Tool

Pay Transparency Reporting Tool is a webapp that employers use to generate a pdf report. The [Gender equity - Pay transparency](http://https://www2.gov.bc.ca/gov/content/gender-equity/pay-transparency-in-bc "Gender equity - Pay transparency") website has more information and a link to the tool.

## Key Technologies Used

- OpenShift and helm charts
- PostgreSQL and Prisma
- node.js
- Vue and Vuetify
- Vite
- jest, vitest, and playwright
- ESLint and Prettier
- SonarCloud

## OpenShift Route annotations

The frontend, admin frontend, and external API Routes accept extra annotations through
`<component>.route.annotations` in the chart values (`frontend`, `admin-frontend`,
`backend-external`). Values must be strings. The external API Route sets
`haproxy.router.openshift.io/timeout: "180s"` by default.

HAProxy connection limits can be applied per component with the OpenShift router
annotations, for example:

```yaml
frontend:
  route:
    annotations:
      haproxy.router.openshift.io/rate-limit-connections: "true"
      haproxy.router.openshift.io/rate-limit-connections.concurrent-tcp: "<value>"
      haproxy.router.openshift.io/rate-limit-connections.rate-http: "<value>"
      haproxy.router.openshift.io/rate-limit-connections.rate-tcp: "<value>"
```

No limits are enabled by default. Thresholds are set per environment by the application
team after review.

## GitHub Actions

### Automatic actions

- Pull requests automatically create a temporary instance on OpenShift and are automatically removed when merged to main
- Unit tests, integration tests, and end-to-end test are automatically performed.
- SonarCloud scans

### Manual actions

- Deploy to Test environment
- Deploy to Prod environment

## Local Environment Setup

### Prerequisites

1. BC Gov VPN
1. Keycloak and BCeID authorization
1. Podman (or equivalent for running docker containers)
1. Node.js or DevContainers
1. Ports need to be available for the application to work locally
   - 8081 frontend
   - 8084 admin-frontend
   - 3000 backend
   - 3001 doc-gen-service
   - 3002 backend-external
   - 3011 clamav-service ( node.js api)
   - 3310 clamav (clamav daemon)
   - 5432 postgres

### Repo setup

1. Clone repo
1. Create and populate environment variable files
   ```
   /backend/.env
   /frontend/env.js
   /admin-frontend/env.js
   ```
1. (Optional) Reopen in DevContainers
1. (Optional) A VSCode workspace is provided in .vscode/fin-pay-transparency.code-workspace
1. (Optional) Tasks.json and launch.json are fully configured for intalling all packages and launching the app.
1. Install npm packages for each project in repo
   ```
   npm -C backend ci
   npm -C backend-external ci
   npm -C doc-gen-service ci
   npm -C frontend ci
   npm -C admin-frontend ci
   ```
1. Build and start the database container
   ```
   podman-compose up --build -d database
   ```
1. Run the database migrations to create/update the database for this project
   ```
   podman-compose up -d database-migrations
   ```
1. Run the clamav container
   ```
   podman-compose up -d clamav
   ```

### Start servers

- The backend requires the doc-gen-service and the database docker container to be running.
- The backend-external requires the backend service to be running.
- The frontend requires the backend to be running in order to login.
```
npm -C backend run dev
npm -C backend-external run dev
npm -C doc-gen-service run dev
npm -C clamav-service run dev
npm -C frontend run serve
npm -C admin-frontend run serve
```

### Tests

#### Unit

**All projects** have unit tests and can be run with
```
npm run test
```

#### Integration

The **backend** and **backend-external** have integration tests. Requires that the services be running to run tests.
```
npm run test:integration
```

#### End-to-end

The **frontend** and **admin-frontend** end-to-end tests are performed by Playwright.

1. Install playwright tools:
   ```
   npx playwright install --with-deps
   ```

1. Create and populate the environment variable files
   ```
   /frontend/.env.playwright
   /admin-frontend/.env.playwright
   ```

1. Run the tests:
   ```
   npm run e2e
   ```

## Hotfix Process

```mermaid
flowchart 
   A[Last Released To Production Tag ex: 1.17.2] -->|create a hotfix branch from the tag ex: hotfix/1.17.2_hotfix.1| B(Make Changes)
    A[Last Released To Production Tag ex: 1.17.2] -->|create releases/hotfix branch from the tag | C( Branch to Which pull request will be raised)
    B --> C[Create pull request to releases/hotfix branch, from the hotfix/x.x.x_hotfix.x branch]
    C --> D[Changes Deployed to Dev environment with Postgres DB, follow .github/workflows/ci_cd_on_pr_hotfix.yml]
    D -->|On Approval and Merge to releases/hotfix| E[Clean up PR environment and create the new Docker Tags and GitHub Tag]
    E -->|Promote to PROD, using the tag that was generated in previous step | F[Promote to Prod using branch releases/hotfix using existing github workflow, check the is hostfix deployment to true, cd-to-prod-on-workflow-dispatch.yml]
    F -->|Create a PR to main branch from releases/hotfix| G[Resolve Merge Conflicts here and promote through, DEV and TEST] 
    G --> H[Close the releases/hotfix branch]  

```
