
import { useEffect, useState } from 'react'
import AddProduct from './AddProduct'
import './Products.css'
import './MyProducts.css'

// Uses the current hostname to connect to the backend API.
const API_URL = `http://${window.location.hostname}:3000`

// Represents a producer's product listing and its associated information.
// Supports both camelCase and snake_case properties returned by the API.
type Product = {
  id: string
  product_images?: {
    id: string
    image_url: string
    is_cover: boolean
    sort_order: number
  }[]
  categories?: {
    name: string
  } | null
  name: string
  description: string | null
  price: string | number
  unit: string
  quality: string | null
  availableQuantity?: string | number
  available_quantity?: string | number
  availableFrom?: string | null
  availableUntil?: string | null
  category_id?: string
  available_from?: string | null
  available_until?: string | null
  isActive?: boolean
  isVisible?: boolean
  is_active?: boolean
  is_visible?: boolean
}

// Defines the navigation callback for returning to the producer dashboard.
type MyProductsProps = {
  onBack: () => void
}

// Provides the producer interface for viewing, creating,
// editing, and deleting agricultural product listings.
export default function MyProducts({ onBack }: MyProductsProps) {
  // Stores the producer's listings and their retrieval state.
  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  // Stores errors encountered during product deletion.
  const [deleteError, setDeleteError] = useState('')

  // Controls whether the product creation or editing form is displayed.
  const [showAddProduct, setShowAddProduct] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)

  // Triggers product retrieval after successful listing modifications.
  const [refreshKey, setRefreshKey] = useState(0)

  // Retrieves the producer's products when the component mounts
  // or when the refresh key changes.
  useEffect(() => {
    const controller = new AbortController()

    const loadProducts = async () => {
      setIsLoading(true)
      setError('')

      try {
        // Requests listings belonging to the authenticated producer.
        // Authentication cookies are included in the request.
        const response = await fetch(`${API_URL}/products/mine`, {
          credentials: 'include',
          signal: controller.signal,
        })

        // Provides specific feedback for authentication,
        // authorization, and general retrieval errors.
        if (!response.ok) {
          throw new Error(
            response.status === 401
              ? 'Your session has expired. Please log in again.'
              : response.status === 403
                ? 'Only producers can access this page.'
                : 'Unable to load your products.'
          )
        }

        const data: Product[] = await response.json()

        // Updates the product list only if the request remains active.
        if (!controller.signal.aborted) {
          setProducts(data)
        }
      } catch (error) {
        // Displays retrieval errors unless the request was cancelled.
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : 'Unable to connect to the server.'
          )
        }
      } finally {
        // Ends the loading state unless the request was aborted.
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    void loadProducts()

    // Cancels pending retrieval when the component unmounts
    // or a new refresh operation begins.
    return () => controller.abort()
  }, [refreshKey])

  // Formats valid numeric prices to two decimal places.
  // Preserves the original value as text if conversion fails.
  const formatPrice = (price: string | number) => {
    const value = Number(price)

    return Number.isFinite(value)
      ? value.toFixed(2)
      : String(price)
  }

  // Closes the creation or editing form after a successful save
  // and refreshes the producer's product listings.
  const handleProductSaved = () => {
    setShowAddProduct(false)
    setEditingProduct(null)
    setRefreshKey((previous) => previous + 1)
  }

  // Handles deletion of a selected product listing.
  const handleDeleteProduct = async (product: Product) => {
    // Requires explicit confirmation before sending a deletion request.
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"? This product will be removed from your listings.`
    )

    if (!confirmed) return

    setDeleteError('')

    try {
      // Sends an authenticated deletion request for the selected product.
      const response = await fetch(
        `${API_URL}/products/${product.id}`,
        {
          method: 'DELETE',
          credentials: 'include',
        }
      )

      // Handles expired sessions, ownership restrictions,
      // and other unsuccessful deletion responses.
      if (!response.ok) {
        throw new Error(
          response.status === 401
            ? 'Your session has expired. Please log in again.'
            : response.status === 403
              ? 'You can only delete your own products.'
              : 'Unable to delete the product. Please try again.'
        )
      }

      // Retrieves the updated product list after successful deletion.
      setRefreshKey((previous) => previous + 1)
    } catch (error) {
      // Displays the deletion error without removing the product locally.
      setDeleteError(
        error instanceof Error
          ? error.message
          : 'Unable to connect to the server.'
      )
    }
  }

  // Displays the product creation form when requested.
  if (showAddProduct) {
    return (
      <AddProduct
        onBack={() => setShowAddProduct(false)}
        onProductCreated={handleProductSaved}
      />
    )
  }

  // Reuses the AddProduct component in editing mode.
  // The product identifier ensures a separate component instance
  // when a different product is selected for editing.
  if (editingProduct) {
    return (
      <AddProduct
        key={editingProduct.id}
        productToEdit={editingProduct}
        onBack={() => setEditingProduct(null)}
        onProductCreated={handleProductSaved}
      />
    )
  }

  return (
    <main className="my-products-page">
      <div className="my-products-container">

        {/* Navigates back to the producer dashboard. */}
        <button
          type="button"
          className="my-products-back"
          onClick={onBack}
        >
          ← Back to Dashboard
        </button>

        {/* Product management header and creation action. */}
        <div className="my-products-header">
          <div>
            <span className="my-products-eyebrow">
              PRODUCER WORKSPACE / REKOLTA
            </span>

            <h1>My Products</h1>

            <p>
              Manage your agricultural product listings
              and keep your restaurant customers informed.
            </p>
          </div>

          <button
            type="button"
            className="my-products-add-button"
            onClick={() => setShowAddProduct(true)}
          >
            + Add New Product
          </button>
        </div>

        {/* Provides feedback while product listings are being retrieved. */}
        {isLoading && (
          <p className="my-products-message" role="status">
            Loading your products...
          </p>
        )}

        {/* Displays errors encountered during product retrieval. */}
        {!isLoading && error && (
          <p className="my-products-error" role="alert">
            {error}
          </p>
        )}

        {/* Displays errors encountered during product deletion. */}
        {deleteError && (
          <p className="my-products-error" role="alert">
            {deleteError}
          </p>
        )}

        {/* Displays the total number of retrieved product listings. */}
        {!isLoading && !error && (
          <div className="my-products-summary">
            <span>
              {products.length}{' '}
              {products.length === 1 ? 'product' : 'products'}
            </span>
          </div>
        )}

        {/* Provides an empty state when the producer has no listings. */}
        {!isLoading && !error && products.length === 0 && (
          <div className="my-products-empty">
            <h2>No products yet</h2>

            <p>
              Your agricultural products will appear here
              once you create your first listing.
            </p>
          </div>
        )}

        {/* Renders the producer's product listings after successful retrieval. */}
        {!isLoading && !error && products.length > 0 && (
          <div className="rk-market-grid">
            {products.map((product) => {
              // Retrieves the available quantity using either API naming format.
              const availableQuantity =
                product.availableQuantity ??
                product.available_quantity ??
                0

              // Extracts the current UTC date in YYYY-MM-DD format
              // for comparison with product availability dates.
              const today = new Date().toISOString().slice(0, 10)

              // Normalizes availability dates to a consistent format.
              const availableFrom = (
                product.available_from ??
                product.availableFrom ??
                ''
              ).slice(0, 10)

              const availableUntil = (
                product.available_until ??
                product.availableUntil ??
                ''
              ).slice(0, 10)

              // Determines whether the product's availability period has ended.
              const isExpired =
                availableUntil !== '' && availableUntil < today

              // Determines whether the product becomes available in the future.
              const isUpcoming =
                availableFrom !== '' && availableFrom > today

              // Determines whether the product has no remaining stock.
              const isOutOfStock = Number(availableQuantity) <= 0

              // Assigns an availability status in order of priority:
              // expired, upcoming, and out of stock.
              // A null status indicates that none of these conditions apply.
              const availabilityStatus = isExpired
                ? 'Expired'
                : isUpcoming
                  ? 'Upcoming'
                  : isOutOfStock
                    ? 'Out of stock'
                    : null

              // Selects the CSS modifier associated with the availability status.
              const statusClass = isExpired
                ? 'expired'
                : isUpcoming
                  ? 'upcoming'
                  : 'out-of-stock'

              // Selects the designated cover image or falls back to the first image.
              const coverImage =
                product.product_images?.find(
                  (image) => image.is_cover
                ) ?? product.product_images?.[0]

              return (
                <article
                  className="rk-market-card"
                  key={product.id}
                >
                  {/* Displays the product category and availability status. */}
                  <div className="rk-market-card-top">
                    <div className="rk-market-card-heading">
                      <span className="rk-market-category">
                        {product.categories?.name ?? 'Farm Product'}
                      </span>

                      {/* Displays a status badge for unavailable products. */}
                      {availabilityStatus && (
                        <span
                          className={`my-products-status my-products-status--${statusClass}`}
                        >
                          {availabilityStatus}
                        </span>
                      )}
                    </div>

                    {/* Displays the product cover image or a fallback placeholder. */}
                    <div className="rk-market-photo">
                      {coverImage ? (
                        <img
                          src={`${API_URL}${coverImage.image_url}`}
                          alt={product.name}
                        />
                      ) : (
                        <div className="rk-market-no-photo">
                          <p>No product image</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Decorative transition between the image and product information. */}
                  <svg
                    className="rk-market-wave"
                    viewBox="0 0 400 16"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M0 0 H400 V4 C300 24 160 -4 0 12 Z"
                      fill="#dfe9d5"
                    />
                  </svg>

                  {/* Displays the product's descriptive information. */}
                  <div className="rk-market-card-body">
                    {product.quality && (
                      <span className="rk-market-quality">
                        {product.quality} QUALITY
                      </span>
                    )}

                    <h3>{product.name}</h3>

                    {product.description && (
                      <p className="my-products-description">
                        {product.description}
                      </p>
                    )}

                    {/* Displays the remaining stock and availability indicator. */}
                    <div className="rk-market-availability">
                      <span
                        className={`rk-market-stock-dot ${
                          availabilityStatus ? 'my-products-stock-unavailable' : ''
                        }`}
                      />

                      {availableQuantity} {product.unit}
                      {availabilityStatus ? ' in stock' : ' available'}
                    </div>

                    {/* Displays availability date information when an end date exists.
                        The label depends on whether the listing is expired,
                        upcoming, or currently within its availability period. */}
                    {availableUntil && (
                      <p
                        className={`my-products-availability-date ${
                          isExpired ? 'my-products-availability-expired' : ''
                        }`}
                      >
                        {isExpired
                          ? 'Expired on: '
                          : isUpcoming
                            ? 'Available from: '
                            : 'Available until: '}

                        {/* Converts YYYY-MM-DD dates into DD/MM/YYYY format. */}
                        {(isUpcoming && !isExpired
                          ? availableFrom
                          : availableUntil
                        ).split('-').reverse().join('/')}
                      </p>
                    )}

                    {/* Displays the product price and management actions. */}
                    <div className="rk-market-card-footer">
                      <div className="rk-market-price">
                        <strong>
                          €{formatPrice(product.price)}
                        </strong>

                        <span>per {product.unit}</span>
                      </div>

                      <div className="my-products-actions">

                        {/* Opens the editing form for the selected product. */}
                        <button
                          type="button"
                          className="my-products-edit-button"
                          onClick={() => setEditingProduct(product)}
                        >
                          Edit Product
                        </button>

                        {/* Initiates the confirmed product deletion process. */}
                        <button
                          type="button"
                          className="my-products-delete-button"
                          onClick={() =>
                            void handleDeleteProduct(product)
                          }
                        >
                          Delete Product
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}
