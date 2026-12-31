# Task 5 · React custom hooks

Stockroom displays searchable product photos, names and USD prices from the [Platzi Fake Store API](https://api.escuelajs.co/api/v1/products).

Run `npm ci` followed by `npm run dev` with Node 22.12 or newer. Use `npm test` for mocked request tests and `npm run build` for production. Netlify builds the site and publishes `dist` using netlify.toml.

## Design decisions

- `useFetch(url)` returns `{ data, loading, error, retry }`. It checks HTTP status and parses JSON, leaving product validation to the catalog so other components can use different response shapes.
- The effect aborts obsolete requests on URL changes and unmount. A stable retry callback starts a fresh request without reloading the page.
- Search filters locally. The responsive gallery handles empty results and missing photos independently of request failures.
