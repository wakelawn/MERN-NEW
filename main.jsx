import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import useFetch from './useFetch.js'
import './style.css'

const endpoint = 'https://api.escuelajs.co/api/v1/products'
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

function Product({ product }) {
  const [failed, setFailed] = useState(false)
  const photo = product.images?.[0]
  return (
    <article>
      <div className="photo">
        {!failed && typeof photo === 'string' && /^https?:\/\//.test(photo)
          ? <img src={photo} alt={product.title} loading="lazy" onError={() => setFailed(true)} />
          : 'No photo available'}
      </div>
      <h2>{product.title}</h2>
      <span>{currency.format(product.price)}</span>
    </article>
  )
}

function Catalog() {
  const { data, loading, error, retry } = useFetch(endpoint)
  const [query, setQuery] = useState('')
  const products = Array.isArray(data) && data.filter(item =>
    typeof item?.title === 'string' && Number.isFinite(item.price)
  )
  if (loading) return <p role="status">Loading products…</p>
  if (error || !products || (data.length && !products.length)) {
    return <p role="alert">
      {error && !(error instanceof SyntaxError)
        ? 'Couldn’t load products. Check your connection and try again.'
        : 'The API returned invalid product data.'}
      <button onClick={retry}>Try again</button>
    </p>
  }

  const matches = products.filter(item =>
    item.title.toLowerCase().includes(query.trim().toLowerCase())
  )
  return <>
    <header>
      <h1>Products <sup>{matches.length}</sup></h1>
      <input type="search" aria-label="Search products" placeholder="Search products"
        value={query} onChange={event => setQuery(event.target.value)} />
    </header>
    {matches.length === 0 && <p role="status">
      {products.length ? 'No matches. Try another name.' : 'No products available.'}
    </p>}
    <section aria-label="Products">
      {matches.map((item, index) =>
        <Product key={item.id ?? index} product={item} />
      )}
    </section>
  </>
}

createRoot(document.getElementById('root')).render(
  <main>
    <div className="brand"><i aria-hidden="true" />Stockroom</div>
    <Catalog />
  </main>
)
