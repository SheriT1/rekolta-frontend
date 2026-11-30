import { API_URL } from '../config/api'

import { useEffect, useMemo, useState } from 'react'
import { useFavorites, FavoriteButton } from './Favorites'
import ReportListing from './ReportListing'
import Recommendations from './Recommendations'
import './Products.css'

// Uses the current hostname to connect to the backend API.


// Defines the supported product quality classifications.
const QUALITY_OPTIONS = [
  'LOW',
  'STANDARD',
  'HIGH',
  'PREMIUM',
]

// Represents a marketplace product and its associated information.
type Product = {
  id: string
  name: string
  description: string | null
  price: string | number
  unit: string
  quality: string | null
  available_quantity: string | number
  categories?: {
    id: string
    name: string
  } | null
  producer_profiles?: {
    business_name: string
    city: string | null
  } | null
  product_images?: {
    id: string
    image_url: string
    is_cover: boolean
    sort_order: number
  }[]
}

// Defines the product navigation callback and restaurant account indicator.
type ProductsProps = {
  onViewDetails: (productId: string) => void
  isRestaurant?: boolean
}

// Converts relative image paths into absolute backend URLs.
function imageUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path

  return `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`
}

// Renders the marketplace search icon.
function SearchIcon() {
  return (
    <svg
      width="23"
      height="23"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 5 5" />
    </svg>
  )
}

// Renders the producer location icon.
function LocationIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  )
}

// Renders the navigation arrow used in product details buttons.
function ArrowIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  )
}

// Provides the marketplace interface for browsing, filtering,
// and discovering agricultural products.
export default function Products({
  onViewDetails,
  isRestaurant = false,
}: ProductsProps) {
  // Initializes favorites functionality for restaurant accounts.
  const favorites = useFavorites(isRestaurant)

  // Stores the retrieved products and their loading and error states.
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Tracks whether the user is browsing products or viewing recommendations.
  const [activeView, setActiveView] = useState<
    'browse' | 'recommendations'
  >('browse')

  // Makes the recommendations view available only to restaurant accounts.
  const showRecommendations =
    isRestaurant && activeView === 'recommendations'

  // Stores the current search query and selected filter values.
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [quality, setQuality] = useState('')
  const [location, setLocation] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  // Retrieves marketplace products when the component is mounted.
  useEffect(() => {
    const controller = new AbortController()

    async function loadProducts() {
      try {
        setLoading(true)
        setError('')

        // Requests the publicly available product listings.
        const response = await fetch(
          `${API_URL}/products`,
          {
            signal: controller.signal,
          }
        )

        // Handles unsuccessful HTTP responses.
        if (!response.ok) {
          throw new Error('Unable to load products.')
        }

        const data: unknown = await response.json()

        // Ensures the API response contains an array of products.
        if (!Array.isArray(data)) {
          throw new Error('Unexpected products response.')
        }

        // Updates the product state only if the request remains active.
        if (!controller.signal.aborted) {
          setProducts(data as Product[])
        }
      } catch (caughtError) {
        // Displays retrieval errors unless the request was cancelled.
        if (!controller.signal.aborted) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : 'Unable to load products.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void loadProducts()

    // Cancels the pending API request when the component unmounts.
    return () => controller.abort()
  }, [])

  // Extracts unique category names from the retrieved products.
  // The list is recalculated only when the products change.
  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          products
            .map((product) => product.categories?.name)
            .filter(
              (name): name is string => Boolean(name)
            )
        )
      ).sort((a, b) => a.localeCompare(b)),
    [products]
  )

  // Extracts unique producer locations and sorts them alphabetically.
  // Empty or missing city values are excluded from the filter options.
  const locations = useMemo(
    () =>
      Array.from(
        new Set(
          products
            .map((product) =>
              product.producer_profiles?.city?.trim()
            )
            .filter(
              (city): city is string => Boolean(city)
            )
        )
      ).sort((a, b) => a.localeCompare(b)),
    [products]
  )

  // Validates that entered prices are finite and non-negative,
  // and that the minimum price does not exceed the maximum.
  const invalidPriceRange =
    (minPrice !== '' &&
      (!Number.isFinite(Number(minPrice)) ||
        Number(minPrice) < 0)) ||
    (maxPrice !== '' &&
      (!Number.isFinite(Number(maxPrice)) ||
        Number(maxPrice) < 0)) ||
    (minPrice !== '' &&
      maxPrice !== '' &&
      Number(minPrice) > Number(maxPrice))

  // Applies the search query and all selected filters on the client side.
  // Results are recalculated only when products or filter values change.
  const visibleProducts = useMemo(() => {
    // Prevents displaying results for an invalid price range.
    if (invalidPriceRange) return []

    // Normalizes the search query for case-insensitive matching.
    const query = search.trim().toLowerCase()

    return products.filter((product) => {
      const price = Number(product.price)

      // Searches across product information and producer details.
      const matchesSearch =
        !query ||
        [
          product.name,
          product.description,
          product.categories?.name,
          product.producer_profiles?.business_name,
          product.producer_profiles?.city,
        ].some((value) =>
          value?.toLowerCase().includes(query)
        )

      // Checks whether the product belongs to the selected category.
      const matchesCategory =
        !category ||
        product.categories?.name === category

      // Checks the selected product quality classification.
      const matchesQuality =
        !quality ||
        product.quality?.toUpperCase() === quality

      // Checks whether the producer is located in the selected city.
      const matchesLocation =
        !location ||
        product.producer_profiles?.city?.trim() === location

      // Applies the minimum and maximum price constraints independently.
      const matchesMinPrice =
        minPrice === '' || price >= Number(minPrice)

      const matchesMaxPrice =
        maxPrice === '' || price <= Number(maxPrice)

      // Includes a product only when all active filters are satisfied.
      return (
        matchesSearch &&
        matchesCategory &&
        matchesQuality &&
        matchesLocation &&
        matchesMinPrice &&
        matchesMaxPrice
      )
    })
  }, [
    products,
    search,
    category,
    quality,
    location,
    minPrice,
    maxPrice,
    invalidPriceRange,
  ])

  // Restores the search query and all filters to their initial values.
  function resetFilters() {
    setSearch('')
    setCategory('')
    setQuality('')
    setLocation('')
    setMinPrice('')
    setMaxPrice('')
  }

  return (
    <main className="rk-market-page">
      <div className="rk-market-container">

        {/* Marketplace hero section with product search functionality. */}

        <header className="rk-market-hero">
          <div className="rk-market-hero-content">
            <span className="rk-market-eyebrow">
              Rekolta Marketplace
            </span>

            <h1>Explore the Harvest.</h1>

            <p>
              Discover local farms and their agricultural products.
            </p>

            {/* Displays the search input only in the product browsing view. */}
            {!showRecommendations && (
              <div className="rk-market-search">
                <SearchIcon />

                <input
                  type="search"
                  aria-label="Search products or farms"
                  placeholder="Search products or farms..."
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                />
              </div>
            )}
          </div>
        </header>

        {/* Restaurant marketplace navigation between browsing and recommendations. */}

        {isRestaurant && (
          <nav
            className="rk-market-tabs"
            aria-label="Marketplace views"
          >
            <button
              type="button"
              className="rk-market-tab"
              aria-pressed={!showRecommendations}
              onClick={() => setActiveView('browse')}
            >
              Browse Products
            </button>

            <button
              type="button"
              className="rk-market-tab"
              aria-pressed={showRecommendations}
              onClick={() =>
                setActiveView('recommendations')
              }
            >
              Recommendations
            </button>
          </nav>
        )}

        {/* Switches between the recommendation interface and product browsing. */}
        {showRecommendations ? (
          <>
            {loading ? (
              <div
                className="rk-market-collection"
                role="status"
              >
                <div className="rk-market-message">
                  Loading products...
                </div>
              </div>
            ) : error ? (
              <div
                className="rk-market-error"
                role="alert"
              >
                {error}
              </div>
            ) : (
              // Passes the retrieved products to the recommendation component.
              <Recommendations
                products={products}
                onViewDetails={onViewDetails}
              />
            )}
          </>
        ) : (
          <>
            {/* Marketplace filters for narrowing the product collection. */}

            <section
              className="rk-market-filters"
              aria-label="Product filters"
            >
              <div className="rk-market-filter-header">
                <h2>Filter Products</h2>

                <button
                  type="button"
                  className="rk-market-reset"
                  onClick={resetFilters}
                >
                  Reset filters
                </button>
              </div>

              <div className="rk-market-filter-grid">

                {/* Category options are generated from the available products. */}
                <div className="rk-market-field">
                  <label htmlFor="market-category">
                    Category
                  </label>

                  <select
                    id="market-category"
                    value={category}
                    onChange={(event) =>
                      setCategory(event.target.value)
                    }
                  >
                    <option value="">All categories</option>

                    {categories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Filters products by their quality classification. */}
                <div className="rk-market-field">
                  <label htmlFor="market-quality">
                    Quality
                  </label>

                  <select
                    id="market-quality"
                    value={quality}
                    onChange={(event) =>
                      setQuality(event.target.value)
                    }
                  >
                    <option value="">All qualities</option>

                    {QUALITY_OPTIONS.map((item) => (
                      <option key={item} value={item}>
                        {item.charAt(0) +
                          item.slice(1).toLowerCase()}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Allows users to specify optional minimum and maximum prices. */}
                <div className="rk-market-field">
                  <label htmlFor="market-min-price">
                    Price range (€)
                  </label>

                  <div className="rk-market-price-range">
                    <input
                      id="market-min-price"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Min"
                      aria-label="Minimum price"
                      aria-invalid={invalidPriceRange}
                      value={minPrice}
                      onChange={(event) =>
                        setMinPrice(event.target.value)
                      }
                    />

                    <span aria-hidden="true">-</span>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Max"
                      aria-label="Maximum price"
                      aria-invalid={invalidPriceRange}
                      value={maxPrice}
                      onChange={(event) =>
                        setMaxPrice(event.target.value)
                      }
                    />
                  </div>
                </div>

                {/* Filters products according to the producer's location. */}
                <div className="rk-market-field">
                  <label htmlFor="market-location">
                    Producer location
                  </label>

                  <select
                    id="market-location"
                    value={location}
                    onChange={(event) =>
                      setLocation(event.target.value)
                    }
                  >
                    <option value="">All locations</option>

                    {locations.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Displays validation feedback for an invalid price range. */}
              {invalidPriceRange && (
                <p className="rk-market-error" role="alert">
                  Enter a valid price range. Prices must be
                  non-negative and the minimum must not
                  exceed the maximum.
                </p>
              )}
            </section>

            {/* Product collection containing the filtered marketplace listings. */}

            <section
              className="rk-market-collection"
              aria-label="Available products"
            >
              <div className="rk-market-results-header">
                <div>
                  <span className="rk-market-collection-label">
                    Harvest Collection
                  </span>

                  <h2>Available Products</h2>

                  {/* Displays the number of products matching the active filters. */}
                  {!loading && !error && !invalidPriceRange && (
                    <p role="status">
                      {visibleProducts.length}{' '}
                      {visibleProducts.length === 1
                        ? 'product'
                        : 'products'}{' '}
                      found
                    </p>
                  )}
                </div>
              </div>

              {/* Provides feedback while products are being retrieved. */}
              {loading && (
                <div
                  className="rk-market-message"
                  role="status"
                >
                  Loading products...
                </div>
              )}

              {/* Displays errors encountered during product retrieval. */}
              {error && (
                <div
                  className="rk-market-error"
                  role="alert"
                >
                  {error}
                </div>
              )}

              {/* Displays errors related to restaurant favorites operations. */}
              {isRestaurant && favorites.error && (
                <p className="rk-market-error" role="alert">
                  {favorites.error}
                </p>
              )}

              {/* Renders product results only when retrieval and validation succeed. */}
              {!loading && !error && !invalidPriceRange && (
                <>
                  {visibleProducts.length === 0 ? (
                    // Provides an empty state when no products match the filters.
                    <div className="rk-market-message">
                      <h3>No products found</h3>

                      <p>
                        Try changing your search or filters.
                      </p>

                      <button
                        type="button"
                        className="rk-market-details-button"
                        onClick={resetFilters}
                      >
                        Reset filters
                      </button>
                    </div>
                  ) : (
                    <div className="rk-market-grid">
                      {visibleProducts.map((product) => {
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
                            className="rk-market-card"
                          >
                            {/* Product image, category, and favorites section. */}

                            <div className="rk-market-card-top">
                              <div className="rk-market-card-heading">
                                <span className="rk-market-category">
                                  {product.categories?.name ??
                                    'Local produce'}
                                </span>

                                {/* Favorites are available only to restaurant accounts. */}
                                {isRestaurant && (
                                  <FavoriteButton
                                    productId={product.id}
                                    favorites={favorites}
                                  />
                                )}
                              </div>

                              {/* Displays the preferred product image or a fallback. */}
                              <div className="rk-market-photo">
                                {photos[0] ? (
                                  <img
                                    src={imageUrl(
                                      photos[0].image_url
                                    )}
                                    alt={product.name}
                                    loading="lazy"
                                  />
                                ) : (
                                  <div className="rk-market-no-photo">
                                    <span aria-hidden="true">
                                      🌱
                                    </span>

                                    <p>No image available</p>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Decorative curved transition between the image and product information. */}

                            <svg
                              className="rk-market-wave"
                              viewBox="0 0 300 22"
                              preserveAspectRatio="none"
                              aria-hidden="true"
                            >
                              <path
                                d="M0 0 H300 V5 Q225 29 150 13 Q75 -1 0 17 Z"
                                fill="#DFE9D5"
                              />

                              <path
                                d="M0 17 Q75 -1 150 13 Q225 29 300 5"
                                fill="none"
                                stroke="#A8BDA0"
                                strokeWidth="0.8"
                              />
                            </svg>

                            {/* Displays product quality, name, and producer information. */}

                            <div className="rk-market-card-body">
                              <span className="rk-market-quality">
                                {product.quality
                                  ? `${product.quality} QUALITY`
                                  : 'QUALITY NOT SPECIFIED'}
                              </span>

                              <h3>{product.name}</h3>

                              <p className="rk-market-producer">
                                {product.producer_profiles
                                  ?.business_name ?? 'Local farm'}
                              </p>

                              {/* Displays the producer's city when available. */}
                              <div className="rk-market-location">
                                <LocationIcon />

                                <span>
                                  {product.producer_profiles
                                    ?.city ?? 'Location not specified'}
                                </span>
                              </div>

                              {/* Displays the available stock and measurement unit. */}
                              <div className="rk-market-availability">
                                <span
                                  className="rk-market-stock-dot"
                                  aria-hidden="true"
                                />

                                <span>
                                  {Number(
                                    product.available_quantity
                                  )}{' '}
                                  {product.unit} available
                                </span>
                              </div>

                              {/* Displays the product price and available actions. */}
                              <div className="rk-market-card-footer">
                                <div className="rk-market-price">
                                  <strong>
                                    €{Number(product.price).toFixed(2)}
                                  </strong>

                                  <span>per {product.unit}</span>
                                </div>

                                <div className="rk-market-card-actions">

                                  {/* Allows restaurant accounts to report product listings. */}
                                  {isRestaurant && (
                                    <ReportListing
                                      productId={product.id}
                                      productName={product.name}
                                      isRestaurant={isRestaurant}
                                    />
                                  )}

                                  {/* Navigates to the selected product's details page. */}
                                  <button
                                    type="button"
                                    className="rk-market-details-button"
                                    onClick={() =>
                                      onViewDetails(product.id)
                                    }
                                  >
                                    View Details
                                    <ArrowIcon />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </article>
                        )
                      })}
                    </div>
                  )}
                </>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  )
}
