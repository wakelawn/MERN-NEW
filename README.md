# Task 5 · React Custom Hooks

Stockroom is a searchable product catalog built with React 19, Vite and CSS. It uses a reusable [`useFetch` hook](./useFetch.js) to load product names, photos and USD prices from the [Platzi Fake Store API](https://api.escuelajs.co/api/v1/products).

## Run locally

Use Node.js 22.12 or newer and npm. The assignment lives on the `task-5-usefetch` branch.

```bash
git clone --branch task-5-usefetch https://github.com/wakelawn/MERN-NEW.git
cd MERN-NEW
npm ci
npm run dev
```

Open the local URL printed by Vite. The catalog needs an internet connection to load products. Type part of a product name to filter the results.

## Use the hook

Call `useFetch(url)` inside a React component. Changing the URL starts a new request.

```jsx
import useFetch from './useFetch.js'

function ProductCount() {
  const { data, loading, error, retry } = useFetch(
    'https://api.escuelajs.co/api/v1/products'
  )

  if (loading) return <p>Loading products…</p>
  if (error) return <button onClick={retry}>Try again</button>
  if (!Array.isArray(data)) return <p>Unexpected product data.</p>

  return <p>{data.length} products</p>
}
```

| Return value | Meaning |
| --- | --- |
| `data` | Parsed JSON on success, or `null` while loading or after a failure |
| `loading` | `true` while the current request is pending |
| `error` | The network, HTTP or JSON parsing error, or `null` |
| `retry` | A function that requests the same URL again without reloading the page |

## Design decisions

- **Keep the hook reusable.** The hook checks HTTP status and parses JSON. The [catalog](./main.jsx) validates product fields and provides a fallback for missing photos.
- **Prevent stale results.** `useEffect` cancels obsolete requests with `AbortController` when the URL changes, the user retries or the component unmounts.
- **Keep search local.** Filtering the loaded products avoids a network request on every keystroke.

## Test and build

Run `npm test` to check loading, URL changes, cancellation, HTTP errors, malformed JSON, network failures and retries. The [tests](./useFetch.test.js) use mocked responses and run without the live API.

Run `npm run build` to generate the production files in `dist/`.
