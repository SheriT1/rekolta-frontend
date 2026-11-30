import { API_URL } from '../config/api'

import { useEffect, useState } from 'react'
import { useFavorites, FavoriteButton } from './Favorites'

// Uses the current hostname to connect to the backend API.


// Represents a product image and its display configuration.
type ProductImage = {
  id: string
  image_url: string
  is_cover: boolean
  sort_order: number
}

// Represents detailed product information and associated producer data.
type Product = {
  id: string
  name: string
  description: string | null
  price: string | number
  unit: string
  quality: string | null
  available_quantity?: string | number
  availableQuantity?: string | number
  available_from?: string | null
  available_until?: string | null
  product_images?: ProductImage[]
  categories?: { name: string } | null
  producer_profiles?: {
    business_name: string
    city: string | null
    description: string | null
  } | null
}

// Defines the product identifier, navigation callback, and account indicator.
type ProductDetailsProps = {
  productId: string
  onBack: () => void
  isRestaurant: boolean
}

// Converts relative product image paths into absolute backend URLs.
const getImageUrl = (path: string) => {
  if (/^https?:\/\//i.test(path)) return path
  return `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`
}

// Displays detailed product information and allows restaurant
// representatives to submit purchase requests.
function ProductDetails({
  productId,
  onBack,
  isRestaurant,
}: ProductDetailsProps) {
  // Initializes favorites functionality for restaurant accounts.
  const favorites = useFavorites(isRestaurant)

  // Stores the selected product and its retrieval state.
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Tracks the currently displayed product image.
  const [activeImageIndex, setActiveImageIndex] = useState(0)

  // Stores purchase request input and submission feedback.
  const [requestedQuantity, setRequestedQuantity] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [requestError, setRequestError] = useState('')
  const [requestSuccess, setRequestSuccess] = useState('')

  // Retrieves product details whenever the selected product changes.
  useEffect(() => {
    const controller = new AbortController()

    async function loadProduct() {
      // Resets the product and gallery state before loading new details.
      setLoading(true)
      setError('')
      setProduct(null)
      setActiveImageIndex(0)

      try {
        // Requests the selected product using its unique identifier.
        const response = await fetch(
          `${API_URL}/products/${encodeURIComponent(productId)}`,
          { signal: controller.signal }
        )

        // Distinguishes missing products from other retrieval errors.
        if (!response.ok) {
          if (response.status === 404) throw new Error('Product not found.')
          throw new Error('Unable to load product details.')
        }

        const found: Product = await response.json()

        // Updates the product state only if the request remains active.
        if (!controller.signal.aborted) setProduct(found)
      } catch (caughtError) {
        // Displays retrieval errors unless the request was cancelled.
        if (!controller.signal.aborted) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : 'Unable to connect to the server.'
          )
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadProduct()

    // Cancels the pending request when the component unmounts
    // or a different product is selected.
    return () => controller.abort()
  }, [productId])

  // Prioritizes the cover image, followed by the configured image order.
  // Copies the image array to avoid modifying the original product data.
  const images = [...(product?.product_images ?? [])].sort(
    (a, b) =>
      Number(b.is_cover) - Number(a.is_cover) ||
      a.sort_order - b.sort_order
  )

  // Retrieves the currently selected image from the sorted gallery.
  const activeImage = images[activeImageIndex]

  // Navigates between product images using circular indexing.
  function changeImage(direction: number) {
    if (images.length < 2) return

    // Wraps around when the first or last image is reached.
    setActiveImageIndex(
      (previous) =>
        (previous + direction + images.length) % images.length
    )
  }

  // Extracts the date portion of a date string or displays a fallback.
  function formatDate(value?: string | null) {
    return value ? value.slice(0, 10) : 'Not specified'
  }

  // Validates the requested quantity and submits a purchase request.
  async function handleSubmitRequest() {
    // Prevents submission without a selected product, a restaurant
    // account, or while another submission is in progress.
    if (!product || !isRestaurant || isSubmitting) return

    // Clears feedback from previous submission attempts.
    setRequestError('')
    setRequestSuccess('')

    const quantity = Number(requestedQuantity)

    // Supports both snake_case and camelCase quantity properties.
    const availableQuantity = Number(
      product.available_quantity ?? product.availableQuantity ?? 0
    )

    // Ensures the requested quantity is positive, finite,
    // and contains no more than two decimal places.
    if (
      !requestedQuantity.trim() ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(requestedQuantity.trim())
    ) {
      setRequestError('Please enter a valid quantity greater than zero.')
      return
    }

    // Prevents requests exceeding the currently displayed available stock.
    if (quantity > availableQuantity) {
      setRequestError(
        `You can request a maximum of ${availableQuantity} ${product.unit}.`
      )
      return
    }

    setIsSubmitting(true)

    try {
      // Sends the selected product identifier and requested quantity.
      // Authentication cookies identify the current restaurant account.
      const response = await fetch(`${API_URL}/purchase-requests`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          productListingId: product.id,
          requestedQuantity: quantity,
        }),
      })

      // Extracts backend validation messages when submission fails.
      if (!response.ok) {
        const result = await response.json().catch(() => null)

        const message = result?.message
        throw new Error(
          Array.isArray(message)
            ? message.join(', ')
            : typeof message === 'string'
              ? message
              : 'Unable to submit your purchase request.'
        )
      }

      // Confirms successful submission and clears the quantity input.
      setRequestSuccess('Your purchase request was submitted successfully!')
      setRequestedQuantity('')
    } catch (error) {
      // Displays the server error or a fallback connection message.
      setRequestError(
        error instanceof Error
          ? error.message
          : 'Unable to connect to the server.'
      )
    } finally {
      // Restores the submission state regardless of the request outcome.
      setIsSubmitting(false)
    }
  }

  return (
    <main className="rk-detail-page">
      <div className="rk-detail-shell">

        {/* Navigates back to the previous product collection. */}
        <button
          type="button"
          className="rk-detail-back"
          onClick={onBack}
        >
          <span aria-hidden="true">←</span> Back to Products
        </button>

        {/* Displays feedback while product details are being retrieved. */}
        {loading && (
          <p className="rk-detail-message">Loading product details...</p>
        )}

        {/* Displays errors encountered during product retrieval. */}
        {error && (
          <p className="rk-detail-message" role="alert">
            {error}
          </p>
        )}

        {/* Renders the product details once product data is available. */}
        {product && (
          <div className="rk-detail-layout">
            <div className="rk-detail-primary">

              {/* Displays the product category, name, and description. */}
              <header className="rk-detail-hero">
                <div className="rk-detail-hero-content">
                  <span className="rk-detail-eyebrow">
                    {product.categories?.name ?? 'Local Produce'}
                  </span>

                  <h1>{product.name}</h1>

                  <p>
                    {product.description ||
                      'Fresh produce from a local Bulgarian farm.'}
                  </p>
                </div>
              </header>

              <div className="rk-detail-body">

                {/* Interactive product image gallery. */}
                <section
                  className="rk-detail-gallery"
                  aria-label="Product photo gallery"
                >
                  <div className="rk-detail-main-photo">

                    {/* Allows restaurant accounts to save or remove favorites. */}
                    {isRestaurant && (
                      <div className="rk-detail-favorite">
                        <FavoriteButton
                          productId={product.id}
                          favorites={favorites}
                        />
                      </div>
                    )}

                    {/* Displays the selected image or a fallback placeholder. */}
                    {activeImage ? (
                      <img
                        src={getImageUrl(activeImage.image_url)}
                        alt={`${product.name}, photo ${
                          activeImageIndex + 1
                        }`}
                      />
                    ) : (
                      <div className="rk-detail-no-photo">
                        <span aria-hidden="true">🌱</span>
                        <p>No product photos yet</p>
                      </div>
                    )}

                    {/* Displays navigation controls when multiple images exist. */}
                    {images.length > 1 && (
                      <>
                        <button
                          type="button"
                          className="rk-detail-gallery-arrow rk-detail-gallery-prev"
                          onClick={() => changeImage(-1)}
                          aria-label="Previous product photo"
                        >
                          ‹
                        </button>

                        <button
                          type="button"
                          className="rk-detail-gallery-arrow rk-detail-gallery-next"
                          onClick={() => changeImage(1)}
                          aria-label="Next product photo"
                        >
                          ›
                        </button>

                        {/* Indicates the current image position in the gallery. */}
                        <span className="rk-detail-photo-count">
                          {activeImageIndex + 1} / {images.length}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Allows direct image selection through gallery thumbnails. */}
                  {images.length > 1 && (
                    <div className="rk-detail-thumbnails">
                      {images.map((image, index) => (
                        <button
                          key={image.id}
                          type="button"
                          className={`rk-detail-thumbnail ${
                            index === activeImageIndex
                              ? 'rk-detail-thumbnail-active'
                              : ''
                          }`}
                          onClick={() => setActiveImageIndex(index)}
                          aria-label={`View photo ${index + 1}`}
                          aria-pressed={index === activeImageIndex}
                        >
                          <img
                            src={getImageUrl(image.image_url)}
                            alt=""
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Displays errors related to favorites operations. */}
                  {isRestaurant && favorites.error && (
                    <p role="alert" className="rk-detail-message">
                      {favorites.error}
                    </p>
                  )}
                </section>

                {/* Displays pricing, stock availability, and product attributes. */}
                <section className="rk-detail-facts">
                  <div className="rk-detail-stats">

                    {/* Formats the product price in euros per measurement unit. */}
                    <div className="rk-detail-stat">
                      <span>Price per {product.unit}</span>
                      <strong>
                        €{Number(product.price).toFixed(2)}
                      </strong>
                    </div>

                    {/* Displays the available product quantity. */}
                    <div className="rk-detail-stat">
                      <span>Available quantity</span>
                      <strong>
                        {Number(
                          product.available_quantity ??
                            product.availableQuantity ??
                            0
                        )}{' '}
                        {product.unit}
                      </strong>
                    </div>
                  </div>

                  {/* Displays additional product information and availability dates. */}
                  <div className="rk-detail-information">
                    <h2>Product Information</h2>

                    <div className="rk-detail-info-table">
                      <div className="rk-detail-info-row">
                        <span>Quality</span>
                        <strong className="rk-detail-quality">
                          {product.quality || 'Not specified'}
                        </strong>
                      </div>

                      <div className="rk-detail-info-row">
                        <span>Available from</span>
                        <strong>
                          {formatDate(product.available_from)}
                        </strong>
                      </div>

                      <div className="rk-detail-info-row">
                        <span>Available until</span>
                        <strong>
                          {formatDate(product.available_until)}
                        </strong>
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              {/* Purchase request functionality is available to restaurant accounts. */}
              {isRestaurant ? (
                <section className="rk-order-panel" aria-labelledby="rk-order-title">
                  <div className="rk-order-intro">
                    <h2 id="rk-order-title">Request This Product</h2>
                    <p>
                      Enter the quantity you would like to purchase and send a
                      request directly to the producer.
                    </p>
                  </div>

                  <div className="rk-order-controls">

                    {/* Handles purchase request submission without reloading the page. */}
                    <form
                      onSubmit={(event) => {
                        event.preventDefault()
                        void handleSubmitRequest()
                      }}
                    >
                      <label htmlFor="requested-quantity">
                        Quantity ({product.unit})
                      </label>

                      {/* Collects the requested quantity and clears outdated feedback. */}
                      <input
                        id="requested-quantity"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        value={requestedQuantity}
                        onChange={(event) => {
                          setRequestedQuantity(event.target.value)
                          setRequestError('')
                          setRequestSuccess('')
                        }}
                        placeholder="e.g. 10"
                        required
                        disabled={isSubmitting}
                        aria-describedby={requestError ? 'rk-order-error' : undefined}
                      />

                      {/* Prevents repeated submissions while the request is processing. */}
                      <button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? 'Sending Request...' : 'Send Purchase Request'}
                      </button>
                    </form>

                    {/* Displays quantity validation or submission errors. */}
                    {requestError && (
                      <p className="rk-order-feedback rk-order-error" id="rk-order-error" role="alert">
                        {requestError}
                      </p>
                    )}

                    {/* Confirms that the purchase request was successfully submitted. */}
                    {requestSuccess && (
                      <p className="rk-order-feedback rk-order-success" role="status">
                        {requestSuccess}
                      </p>
                    )}
                  </div>
                </section>
              ) : (
                // Informs other users about the restaurant account requirement.
                <p className="rk-order-guest-note">
                  Purchase requests are available to registered restaurant owners.
                </p>
              )}
            </div>

            {/* Producer profile summary associated with the selected product. */}
            <aside className="rk-detail-producer">
              <div
                className="rk-detail-producer-landscape"
                role="img"
                aria-label="Green agricultural fields"
              />

              <div className="rk-detail-producer-content">
                <h2>About the Producer</h2>

                <h3>
                  {product.producer_profiles?.business_name ??
                    'Local Producer'}
                </h3>

                {/* Displays the producer's location or a default country value. */}
                <p className="rk-detail-location">
                  <span aria-hidden="true">●</span>
                  {product.producer_profiles?.city || 'Bulgaria'}
                </p>

                {/* Displays the producer description only when non-empty. */}
                {product.producer_profiles?.description?.trim() && (
                  <p className="rk-detail-producer-description">
                    {product.producer_profiles.description}
                  </p>
                )}
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  )
}

export default ProductDetails
