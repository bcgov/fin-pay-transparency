# edx

> Simple EDX UI.

## Build Setup

``` bash
# install dependencies
npm install

# serve with hot reload at localhost:8080
npm run serve

# build for production with minification
npm run build

# build for production and view the bundle analyzer report
npm run build --report

# run unit tests
npm run test:unit

```

For a detailed explanation on how things work, check out the [guide](http://vuejs-templates.github.io/webpack/) and [docs for vue-loader](http://vuejs.github.io/vue-loader).

## PR admin E2E fixture

PR deployments seed the 2024 CrownCorpDev1 report with a known external URL.
The admin E2E workflow enables `E2E_ADMIN_USE_PR_SEED_FIXTURE` to check that
specific report and exclude its employer from the withdrawal test. Keep the
fixture values in `e2e/search-reports.spec.ts` and the Helm seed synchronized.
The flag is disabled in other environments. A fresh PR deployment recreates the
seed; rerunning the admin job alone does not reset other withdrawn reports.
