
import { API_URL } from '../config/api'
import { useMemo, useState } from 'react'
import { useFavorites, FavoriteButton } from './Favorites'
import './MyFavorites.css'

// Defines the navigation callbacks used by the favorites page.
type MyFavoritesProps = {
  onViewDetails: (productId: string) => void
  onBack: () => void
  onBrowse: () => void
}

// Converts relative product image paths into absolute backend URLs.
function imageUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path

  return `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`
}

// Provides the restaurant interface for viewing, searching,
// and managing saved agricultural products.
export default function MyFavorites({
  onViewDetails,
  onBack,
  onBrowse,
}: MyFavoritesProps) {
  // Initializes favorites functionality and stores the search query.
  const favorites = useFavorites(true)
  const [search, setSearch] = useState('')

  // Retrieves the saved products from the favorites hook.
  const products = favorites.products

  // Counts the unique categories represented in the saved collection.
  // Missing category names are excluded from the calculation.
  const categoryCount = useMemo(
    () =>
      new Set(
        products
          .map((product) => product.categories?.name)
          .filter(Boolean)
      ).size,
    [products]
  )

  // Filters saved products according to the current search query.
  // Results are recalculated when the products or search query change.
  const visibleProducts = useMemo(() => {
    // Normalizes the search query for case-insensitive matching.
    const query = search.trim().toLowerCase()

    // Returns the complete collection when no search query is entered.
    if (!query) return products

    // Searches across product information and associated producer details.
    return products.filter((product) =>
      [
        product.name,
        product.description,
        product.categories?.name,
        product.producer_profiles?.business_name,
        product.producer_profiles?.city,
      ].some((value) =>
        value?.toLowerCase().includes(query)
      )
    )
  }, [products, search])

  return (
    <main className="rk-my-favorites">
      <div className="rk-mf-container">

        {/* Navigates back to the restaurant dashboard. */}
        <button
          type="button"
          className="rk-mf-back"
          onClick={onBack}
        >
          ← Back to Dashboard
        </button>

        <div className="rk-mf-layout">

          {/* Collection overview and saved product statistics. */}
          <aside className="rk-mf-overview">
            <span className="rk-mf-eyebrow">
              Your collection
            </span>

            <h1>
              My
              <br />
              Favorites
            </h1>

            <p className="rk-mf-description">
              Your saved products from local farms.
            </p>

            <div className="rk-mf-divider" />

            {/* Displays the number of saved products and unique categories. */}
            <div className="rk-mf-statistics">
              <span className="rk-mf-count">
                {favorites.loading
                  ? '—'
                  : String(products.length).padStart(2, '0')}
              </span>

              <div className="rk-mf-statistics-text">
                <span>
                  Saved {products.length === 1 ? 'product' : 'products'}
                </span>

                <span>
                  {categoryCount}{' '}
                  {categoryCount === 1 ? 'category' : 'categories'}
                </span>
              </div>
            </div>

            {/* Allows the restaurant to return to the marketplace. */}
            <button
              type="button"
              className="rk-mf-browse"
              onClick={onBrowse}
            >
              Browse Products
              <span aria-hidden="true">→</span>
            </button>
          </aside>

          {/* Main section containing the saved product collection. */}
          <section className="rk-mf-content">
            <div className="rk-mf-heading">
              <h2>Saved Products</h2>

              {/* Displays the number of products matching the search query. */}
              {!favorites.loading && (
                <span className="rk-mf-result-count">
                  {visibleProducts.length}{' '}
                  {visibleProducts.length === 1 ? 'product' : 'products'}
                </span>
              )}
            </div>

            {/* Provides client-side search functionality for saved products. */}
            <div className="rk-mf-search">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m16 16 4 4" />
              </svg>

              <input
                type="search"
                aria-label="Search your favorites"
                placeholder="Search your favorites..."
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
              />
            </div>

            <div className="rk-mf-content-divider" />

            {/* Displays feedback while saved products are being retrieved. */}
            {favorites.loading && (
              <p className="rk-mf-message" role="status">
                Loading your favorites...
              </p>
            )}

            {/* Displays errors encountered during favorites operations. */}
            {favorites.error && (
              <p className="rk-mf-error" role="alert">
                {favorites.error}
              </p>
            )}

            {/* Provides an empty state when no products have been saved. */}
            {!favorites.loading &&
              !favorites.error &&
              products.length === 0 && (
                <div className="rk-mf-empty">
                  <svg
                    width="42"
                    height="42"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" />
                  </svg>

                  <h3>Your collection is empty</h3>

                  <p>
                    Save products you like while browsing
                    the marketplace to find them here later.
                  </p>

                  <button
                    type="button"
                    className="rk-mf-browse"
                    onClick={onBrowse}
                  >
                    Explore Products →
                  </button>
                </div>
              )}

            {/* Displays a separate empty state when no saved products
                match the current search query. */}
            {!favorites.loading &&
              products.length > 0 &&
              visibleProducts.length === 0 && (
                <div className="rk-mf-empty">
                  <h3>No matching products</h3>

                  <p>
                    Try searching for another product or farm.
                  </p>

                  <button
                    type="button"
                    className="rk-mf-text-button"
                    onClick={() => setSearch('')}
                  >
                    Clear search
                  </button>
                </div>
              )}

            {/* Renders the saved products matching the search query. */}
            {!favorites.loading && (
              <div className="rk-mf-products">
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

                  // Converts the available quantity into a numeric value.
                  const quantity = Number(
                    product.available_quantity
                  )

                  // Extracts the current UTC date and normalizes product
                  // availability dates to YYYY-MM-DD format.
                  const today = new Date().toISOString().slice(0, 10)
                  const availableFrom = product.available_from.slice(0, 10)
                  const availableUntil = product.available_until.slice(0, 10)

                  // Determines whether the product has expired,
                  // is not yet available, or has no remaining stock.
                  const isExpired = availableUntil < today
                  const isUpcoming = availableFrom > today
                  const isOutOfStock = quantity <= 0

                  // Combines the conditions that prevent product availability.
                  const isUnavailable =
                    isExpired || isUpcoming || isOutOfStock

                  // Assigns the availability status in order of priority:
                  // expired, upcoming, and out of stock.
                  const availabilityStatus = isExpired
                    ? 'Expired'
                    : isUpcoming
                      ? 'Upcoming'
                      : isOutOfStock
                        ? 'Out of stock'
                        : null

                  // Selects the CSS modifier for the availability status.
                  const statusClass = isExpired
                    ? 'expired'
                    : isUpcoming
                      ? 'upcoming'
                      : 'out-of-stock'

                  return (
                    <article
                      key={product.id}
                      className="rk-mf-product"
                    >
                      {/* Displays the preferred product image or a fallback. */}
                      <div className="rk-mf-product-image">
                        {photos[0] ? (
                          <img
                            src={imageUrl(photos[0].image_url)}
                            alt={product.name}
                            loading="lazy"
                          />
                        ) : (
                          <span
                            className="rk-mf-image-placeholder"
                            role="img"
                            aria-label="No product image"
                          >
                            🌱
                          </span>
                        )}
                      </div>

                      {/* Displays the saved product's category,
                          name, producer, and availability information. */}
                      <div className="rk-mf-product-info">
                        <span className="rk-mf-category">
                          {product.categories?.name ??
                            'Local produce'}
                        </span>

                        <h3>{product.name}</h3>

                        {/* Displays a status badge for unavailable products. */}
                        {availabilityStatus && (
                          <span
                            className={`rk-mf-status rk-mf-status--${statusClass}`}
                          >
                            {availabilityStatus}
                          </span>
                        )}

                        {/* Displays the producer's business name and city. */}
                        <p className="rk-mf-producer">
                          {product.producer_profiles
                            ?.business_name ?? 'Local farm'}

                          {product.producer_profiles?.city
                            ? ` · ${product.producer_profiles.city}`
                            : ''}
                        </p>

                        {/* Displays the reason for unavailability or the
                            remaining quantity when the product is available.
                            Availability dates are formatted as DD/MM/YYYY. */}
                        <p
                          className={`rk-mf-availability ${
                            isUnavailable
                              ? 'rk-mf-unavailable'
                              : ''
                          }`}
                        >
                          {isExpired
                            ? `Availability ended: ${availableUntil.split('-').reverse().join('/')}`
                            : isUpcoming
                              ? `Available from: ${availableFrom.split('-').reverse().join('/')}`
                              : isOutOfStock
                                ? 'Currently unavailable'
                                : `${quantity} ${product.unit} available`}
                        </p>
                      </div>

                      {/* Displays the product price and available actions. */}
                      <div className="rk-mf-product-actions">

                        {/* Allows the restaurant to remove a saved product
                            from its favorites collection. */}
                        <div className="rk-mf-heart">
                          <FavoriteButton
                            productId={product.id}
                            favorites={favorites}
                          />
                        </div>

                        {/* Formats the price in euros per measurement unit. */}
                        <div className="rk-mf-price">
                          €{Number(product.price).toFixed(2)}
                          <span>/{product.unit}</span>
                        </div>

                        {/* Opens the product details page only when the
                            saved product is currently available. */}
                        <button
                          type="button"
                          className="rk-mf-details"
                          disabled={isUnavailable}
                          onClick={() =>
                            onViewDetails(product.id)
                          }
                        >
                          {isUnavailable
                            ? 'Unavailable'
                            : 'View Details'}

                          {!isUnavailable && (
                            <span aria-hidden="true">→</span>
                          )}
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}
