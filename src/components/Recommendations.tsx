import { API_URL } from '../config/api'

import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import './Recommendations.css'

// Uses the current hostname to connect to the backend API.


// Represents marketplace products used to populate the recommendation filters.
type MarketplaceProduct = {
  id: string
  name: string
  unit: string
  categories?: {
    id?: string
    name: string
  } | null
}

// Represents a ranked product returned by the recommendation API.
type RecommendedProduct = {
  id: string
  name: string
  price: string | number
  unit: string
  quality: string
  available_quantity: string | number
  distance: number
  recommendationScore: number
  rank: number
  producer_profiles: {
    business_name: string
    city: string | null
  }
  product_images: {
    id: string
    image_url: string
    is_cover: boolean
    sort_order: number
  }[]
}

// Defines the available products and product details navigation callback.
type RecommendationsProps = {
  products: MarketplaceProduct[]
  onViewDetails: (productId: string) => void
}

// Converts relative image paths into absolute backend URLs.
function imageUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path

  return `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`
}

// Provides a recommendation interface for comparing available product offers.
export default function Recommendations({
  products,
  onViewDetails,
}: RecommendationsProps) {
  // Stores the selected recommendation criteria.
  const [categoryId, setCategoryId] = useState('')
  const [productName, setProductName] = useState('')
  const [unit, setUnit] = useState('')
  const [quantity, setQuantity] = useState('')

  // Tracks recommendation results, loading, errors, and search completion.
  const [results, setResults] = useState<RecommendedProduct[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)

  // Extracts unique categories from the available marketplace products.
  // Recalculates the category list only when the products change.
  const categories = useMemo(() => {
    const items = new Map<string, string>()

    products.forEach((product) => {
      if (product.categories?.id) {
        items.set(
          product.categories.id,
          product.categories.name
        )
      }
    })

    return Array.from(items, ([id, name]) => ({
      id,
      name,
    })).sort((a, b) => a.name.localeCompare(b.name))
  }, [products])

  // Retrieves unique product names belonging to the selected category.
  // Case-insensitive keys prevent duplicate product names.
  const productNames = useMemo(() => {
    const names = new Map<string, string>()

    products
      .filter(
        (product) => product.categories?.id === categoryId
      )
      .forEach((product) => {
        const name = product.name.trim()
        names.set(name.toLowerCase(), name)
      })

    return Array.from(names.values()).sort((a, b) =>
      a.localeCompare(b)
    )
  }, [products, categoryId])

  // Retrieves the available measurement units for the selected product.
  // Normalization and a Set prevent duplicate unit options.
  const units = useMemo(() => {
    return Array.from(
      new Set(
        products
          .filter(
            (product) =>
              product.categories?.id === categoryId &&
              product.name.trim().toLowerCase() ===
                productName.toLowerCase()
          )
          .map((product) =>
            product.unit.trim().toLowerCase()
          )
      )
    ).sort()
  }, [products, categoryId, productName])

  // Removes previous results and feedback when search criteria change.
  function clearResults() {
    setResults([])
    setSearched(false)
    setError('')
  }

  // Restores all recommendation filters to their initial values.
  function resetForm() {
    setCategoryId('')
    setProductName('')
    setUnit('')
    setQuantity('')
    clearResults()
  }

  // Validates the selected criteria and retrieves recommendations.
  async function getRecommendations(event: FormEvent) {
    event.preventDefault()

    // Prevents repeated requests while a search is in progress.
    if (loading) return

    clearResults()

    const requestedQuantity = Number(quantity)

    // Ensures all required criteria are provided and the quantity
    // is a finite number within the permitted range.
    if (
      !categoryId ||
      !productName ||
      !unit ||
      !Number.isFinite(requestedQuantity) ||
      requestedQuantity < 0.01 ||
      requestedQuantity > 99999999.99
    ) {
      setError('Please complete all fields with valid values.')
      return
    }

    setLoading(true)

    try {
      // Encodes the selected criteria as URL query parameters.
      const params = new URLSearchParams({
        categoryId,
        productName,
        unit,
        quantity: String(requestedQuantity),
      })

      // Requests ranked product recommendations from the backend.
      // Authentication cookies identify the current restaurant account.
      const response = await fetch(
        `${API_URL}/recommendations?${params.toString()}`,
        {
          method: 'GET',
          credentials: 'include',
        }
      )

      const data = await response.json()

      // Handles backend errors and validation messages.
      if (!response.ok) {
        const message = Array.isArray(data.message)
          ? data.message.join(' ')
          : data.message

        throw new Error(
          message || 'Unable to load recommendations.'
        )
      }

      // Ensures the API response contains an array of recommendations.
      if (!Array.isArray(data)) {
        throw new Error('Unexpected recommendations response.')
      }

      // Stores the ranked results returned by the backend.
      setResults(data)
      setSearched(true)
    } catch (caughtError) {
      // Displays the error message when the request fails.
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to load recommendations.'
      )
    } finally {
      // Restores the form regardless of the request outcome.
      setLoading(false)
    }
  }

  return (
    <section className="rk-recommendations">

      {/* Recommendation search form. */}
      <form
        className="rk-market-filters rk-recommendation-form"
        onSubmit={getRecommendations}
      >
        <div className="rk-market-filter-header">
          <h2>Find the Best Offer</h2>

          <button
            type="button"
            className="rk-market-reset"
            onClick={resetForm}
            disabled={loading}
          >
            Reset
          </button>
        </div>

        <p className="rk-recommendation-description">
          Compare available products based on price,
          quality and distance from your restaurant.
        </p>

        {/* Prevents changes to the search criteria during an API request. */}
        <fieldset disabled={loading}>
          <div className="rk-market-filter-grid">

            {/* Category selection determines the available product names. */}
            <div className="rk-market-field">
              <label htmlFor="recommendation-category">
                Category
              </label>

              <select
                id="recommendation-category"
                value={categoryId}
                required
                onChange={(event) => {
                  // Resets dependent filters when the category changes.
                  setCategoryId(event.target.value)
                  setProductName('')
                  setUnit('')
                  clearResults()
                }}
              >
                <option value="">Select category</option>

                {categories.map((category) => (
                  <option
                    key={category.id}
                    value={category.id}
                  >
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Displays products belonging to the selected category. */}
            <div className="rk-market-field">
              <label htmlFor="recommendation-product">
                Product
              </label>

              <select
                id="recommendation-product"
                value={productName}
                disabled={!categoryId}
                required
                onChange={(event) => {
                  // Resets the unit when a different product is selected.
                  setProductName(event.target.value)
                  setUnit('')
                  clearResults()
                }}
              >
                <option value="">Select product</option>

                {productNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            {/* Displays measurement units available for the selected product. */}
            <div className="rk-market-field">
              <label htmlFor="recommendation-unit">
                Unit
              </label>

              <select
                id="recommendation-unit"
                value={unit}
                disabled={!productName}
                required
                onChange={(event) => {
                  setUnit(event.target.value)
                  clearResults()
                }}
              >
                <option value="">Select unit</option>

                {units.map((item) => (
                  <option key={item} value={item}>
                    {item.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            {/* Collects the required quantity with numeric input constraints. */}
            <div className="rk-market-field">
              <label htmlFor="recommendation-quantity">
                Required quantity
              </label>

              <input
                id="recommendation-quantity"
                type="number"
                min="0.01"
                max="99999999.99"
                step="0.01"
                placeholder="Enter quantity"
                value={quantity}
                required
                onChange={(event) => {
                  setQuantity(event.target.value)
                  clearResults()
                }}
              />
            </div>
          </div>

          {/* Submits the selected recommendation criteria. */}
          <div className="rk-recommendation-form-actions">
            <button
              type="submit"
              className="rk-market-details-button"
            >
              {loading
                ? 'Finding recommendations...'
                : 'Get Recommendations'}
            </button>
          </div>
        </fieldset>
      </form>

      {/* Displays validation or API error messages. */}
      {error && (
        <p className="rk-market-error" role="alert">
          {error}
        </p>
      )}

      {/* Provides feedback while recommendations are being retrieved. */}
      {loading && (
        <div className="rk-market-message" role="status">
          Finding the best available offers...
        </div>
      )}

      {/* Displays recommendation results after a successful search. */}
      {searched && !loading && (
        <section
          className="rk-market-collection"
          aria-label="Recommended products"
        >
          <div className="rk-market-results-header">
            <div>
              <span className="rk-market-collection-label">
                Personalised Recommendations
              </span>

              <h2>Recommended Products</h2>

              {/* Displays the number of matching offers. */}
              <p role="status">
                {results.length}{' '}
                {results.length === 1 ? 'offer' : 'offers'} found
                {' · '}Ranked by recommendation score
              </p>
            </div>
          </div>

          {/* Handles searches that return no eligible product offers. */}
          {results.length === 0 ? (
            <div className="rk-market-message">
              <h3>No matching offers</h3>

              <p>
                No available products meet your requirements.
                Try changing the product or reducing the quantity.
              </p>
            </div>
          ) : (
            <>
              {/* Explains the weights used by the backend recommendation algorithm. */}
              <div className="rk-recommendation-explanation">
                <span>Price: 40%</span>
                <span>Quality: 35%</span>
                <span>Distance: 25%</span>
              </div>

              {/* Renders product offers in the order returned by the backend. */}
              <div className="rk-recommendation-results">
                {results.map((product) => {
                  // Prioritizes the cover image, followed by the configured
                  // image order, without modifying the original image array.
                  const photos = [
                    ...(product.product_images ?? []),
                  ].sort(
                    (a, b) =>
                      Number(b.is_cover) -
                        Number(a.is_cover) ||
                      a.sort_order - b.sort_order
                  )

                  return (
                    <article
                      key={product.id}
                      className="rk-recommendation-card"
                    >

                      {/* Displays the preferred product image or a fallback. */}
                      <div className="rk-recommendation-photo">
                        {photos[0] ? (
                          <img
                            src={imageUrl(photos[0].image_url)}
                            alt={product.name}
                            loading="lazy"
                          />
                        ) : (
                          <div className="rk-market-no-photo">
                            <span aria-hidden="true">🌱</span>
                            <p>No image available</p>
                          </div>
                        )}
                      </div>

                      {/* Displays product rank, producer information, and location. */}
                      <div className="rk-recommendation-info">
                        <div className="rk-recommendation-rank">
                          Rank #{product.rank}
                        </div>

                        <h3>{product.name}</h3>

                        <p className="rk-market-producer">
                          {product.producer_profiles.business_name}
                        </p>

                        <p className="rk-recommendation-location">
                          {product.producer_profiles.city ??
                            'Location not specified'}
                        </p>

                        {/* Displays the product attributes relevant to comparison. */}
                        <div className="rk-recommendation-facts">
                          <div>
                            <span>Quality</span>
                            <strong>{product.quality}</strong>
                          </div>

                          <div>
                            <span>Available</span>
                            <strong>
                              {Number(product.available_quantity)}{' '}
                              {product.unit.toUpperCase()}
                            </strong>
                          </div>

                          <div>
                            <span>Distance</span>
                            <strong>
                              {product.distance.toFixed(1)} km
                            </strong>
                          </div>
                        </div>
                      </div>

                      {/* Displays the recommendation score and offer price. */}
                      <div className="rk-recommendation-offer">
                        <div className="rk-recommendation-score">
                          <span>Recommendation score</span>

                          {/* Converts the normalized score to a 100-point scale. */}
                          <strong>
                            {(product.recommendationScore * 100)
                              .toFixed(1)}
                            /100
                          </strong>

                          {/* Visualizes the original normalized score. */}
                          <progress
                            max={1}
                            value={product.recommendationScore}
                            aria-label="Recommendation score"
                          />
                        </div>

                        {/* Formats the product price in euros per measurement unit. */}
                        <div className="rk-market-price">
                          <strong>
                            €{Number(product.price).toFixed(2)}
                          </strong>

                          <span>
                            per {product.unit.toUpperCase()}
                          </span>
                        </div>

                        {/* Navigates to the selected product's details page. */}
                        <button
                          type="button"
                          className="rk-market-details-button"
                          onClick={() =>
                            onViewDetails(product.id)
                          }
                        >
                          View Details
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>

              {/* Clarifies the interpretation of distances and recommendation scores. */}
              <p className="rk-recommendation-note">
                Distances are approximate straight-line distances.
                Scores are relative to the matching offers and do
                not represent customer ratings.
              </p>
            </>
          )}
        </section>
      )}
    </section>
  )
}
