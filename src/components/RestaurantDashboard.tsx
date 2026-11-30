import { API_URL } from '../config/api'

import './DashboardShared.css'
import './RestaurantDashboard.css'
import { useEffect, useState } from 'react'
import type { RestaurantOrderFilter } from './MyOrders'

// Represents a confirmed delivery or pickup arrangement.
type Arrangement = {
  method: string
  date: string
  time: string
}

// Represents a purchase request displayed on the restaurant dashboard.
export type RestaurantRequest = {
  id: string
  productName: string
  producerName: string
  quantity: string
  totalPrice: number
  status: string
  image?: string
  arrangement?: Arrangement
}

// Defines the properties and navigation callbacks of the dashboard.
type RestaurantDashboardProps = {
  fullName: string
  onBrowseProducts: () => void
  onViewAllRequests?: (filter?: RestaurantOrderFilter) => void
  onViewFavorites?: () => void
  onEditProfile: () => void
}

type ApiRecord = Record<string, unknown>

// Uses the current hostname to connect to the backend API.


// Groups purchase request statuses for the purchase overview chart.
const overviewGroups = [
  {
    label: 'Pending',
    filter: 'SUBMITTED',
    statuses: ['SUBMITTED'],
    color: '#d8b668',
  },
  {
    label: 'Active',
    filter: 'ACTIVE',
    statuses: ['ACCEPTED', 'ARRANGED'],
    color: '#8eae7b',
  },
  {
    label: 'Completed',
    filter: 'COMPLETED',
    statuses: ['COMPLETED'],
    color: '#18482f',
  },
  {
    label: 'Closed',
    filter: 'CLOSED',
    statuses: ['REJECTED', 'CANCELLED'],
    color: '#bcbfb5',
  },
] satisfies {
  label: string
  filter: RestaurantOrderFilter
  statuses: string[]
  color: string
}[]

// Converts backend status values into user-friendly labels.
function getStatusLabel(status: string) {
  switch (status) {
    case 'SUBMITTED': return 'Pending'
    case 'ACCEPTED': return 'Accepted'
    case 'ARRANGED': return 'Arranged'
    case 'COMPLETED': return 'Completed'
    case 'REJECTED': return 'Declined'
    case 'CANCELLED': return 'Cancelled'
    default: return status
  }
}

// Safely converts an unknown API value into an object.
function asRecord(value: unknown): ApiRecord {
  return value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
    ? (value as ApiRecord)
    : {}
}

// Returns the first available value from a list of possible property names.
function pick(record: ApiRecord, ...keys: string[]): unknown {
  for (const key of keys) {
    const value = record[key]

    if (value !== undefined && value !== null) {
      return value
    }
  }

  return undefined
}

// Converts string or numeric API values into displayable text.
function textValue(value: unknown, fallback = ''): string {
  return typeof value === 'string' || typeof value === 'number'
    ? String(value)
    : fallback
}

// Converts an API value into a finite number.
function numericValue(value: unknown): number {
  const result = Number(value)
  return Number.isFinite(result) ? result : 0
}

// Extracts confirmed fulfilment details from the API response.
function mapArrangement(value: unknown): Arrangement | undefined {
  const arrangement = asRecord(value)

  // Only confirmed arrangements are displayed on the dashboard.
  if (arrangement.status !== 'CONFIRMED') {
    return undefined
  }

  // Determines whether counterproposal details are available.
  const alternative = Boolean(
    arrangement.counter_method &&
    arrangement.counter_preferred_date
  )

  // Selects the original or counterproposal fulfilment details.
  const method = textValue(
    alternative
      ? arrangement.counter_method
      : arrangement.method
  )

  const date = textValue(
    alternative
      ? arrangement.counter_preferred_date
      : arrangement.preferred_date
  ).slice(0, 10)

  const rawTime = textValue(
    alternative
      ? arrangement.counter_preferred_time
      : arrangement.preferred_time
  )

  // Normalizes the time to HH:mm format.
  const time = rawTime.includes('T')
    ? rawTime.slice(11, 16)
    : rawTime.slice(0, 5)

  // Rejects arrangements with invalid dates or unsupported methods.
  if (
    !date ||
    Number.isNaN(Date.parse(date)) ||
    !['PICKUP', 'DELIVERY'].includes(method)
  ) {
    return undefined
  }

  return { method, date, time }
}

// Maps a raw API purchase request to the dashboard data model.
function mapPurchaseRequest(value: unknown): RestaurantRequest {
  const request = asRecord(value)

  // Extracts the associated product listing.
  const product = asRecord(
    pick(request, 'product_listing', 'productListing',
      'product_listings', 'product')
  )

  // Extracts the producer associated with the product.
  const producer = asRecord(
    pick(product, 'producer_profiles', 'producer_profile',
      'producerProfile', 'producer')
  )

  const quantity = pick(
    request, 'requested_quantity', 'requestedQuantity', 'quantity'
  )

  // Uses the request's unit price, falling back to the product price.
  const unitPrice =
    pick(request, 'unit_price', 'unitPrice',
      'price_per_unit', 'pricePerUnit') ?? pick(product, 'price')

  const total = pick(
    request, 'total_price', 'totalPrice',
    'total_amount', 'totalAmount'
  )

  // Retrieves the first available product image.
  const images = pick(
    product, 'product_images', 'productImages', 'images'
  )

  const firstImage = Array.isArray(images)
    ? asRecord(images[0])
    : {}

  const imagePath = textValue(
    pick(firstImage, 'image_url', 'imageUrl', 'url', 'path')
  )

  return {
    id: textValue(pick(request, 'id')),

    productName: textValue(
      pick(product, 'name', 'product_name', 'productName'),
      'Product'
    ),

    producerName: textValue(
      pick(producer, 'business_name', 'businessName', 'name'),
      'Producer'
    ),

    quantity: `${textValue(quantity, '0')} ${textValue(
      pick(product, 'unit')
    )}`.trim(),

    // Calculates the total price when it is not provided by the API.
    totalPrice: total !== undefined
      ? numericValue(total)
      : numericValue(quantity) * numericValue(unitPrice),

    status: textValue(
      pick(request, 'status'), 'SUBMITTED'
    ).toUpperCase(),

    // Converts relative image paths into absolute backend URLs.
    image: imagePath
      ? imagePath.startsWith('http') || imagePath.startsWith('data:')
        ? imagePath
        : `${API_URL}/${imagePath.replace(/^\/+/, '')}`
      : undefined,

    arrangement: mapArrangement(
      request.fulfilment_arrangements
    ),
  }
}

// Returns the current local date in YYYY-MM-DD format.
function getToday() {
  const date = new Date()

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

// Formats the month for the upcoming arrangements calendar.
function getMonth(date: string) {
  return new Date(date).toLocaleDateString('en-GB', {
    month: 'short',
    timeZone: 'UTC',
  }).toUpperCase()
}

// Main dashboard component for restaurant representatives.
export default function RestaurantDashboard({
  fullName,
  onBrowseProducts,
  onViewAllRequests,
  onViewFavorites,
  onEditProfile,
}: RestaurantDashboardProps) {
  // Extracts the user's first name for the personalized greeting.
  const firstName =
    fullName.trim().split(/\s+/)[0] || 'Restaurant Owner'

  // Stores the restaurant's purchase requests.
  const [purchaseRequests, setPurchaseRequests] =
    useState<RestaurantRequest[]>([])

  // Tracks loading and error states.
  const [requestsLoading, setRequestsLoading] = useState(true)
  const [requestsError, setRequestsError] = useState('')
  const [cancelError, setCancelError] = useState('')

  // Tracks the request currently being cancelled.
  const [cancellingId, setCancellingId] =
    useState<string | null>(null)

  // Tracks which recent purchase request is expanded.
  const [expandedRequest, setExpandedRequest] =
    useState<string | null>(null)

  // Loads purchase requests when the dashboard is mounted.
  useEffect(() => {
    const controller = new AbortController()

    async function loadRequests() {
      try {
        // Includes authentication cookies in the API request.
        const response = await fetch(
          `${API_URL}/purchase-requests/mine`,
          {
            credentials: 'include',
            signal: controller.signal,
          }
        )

        // Handles authentication failures and other HTTP errors.
        if (!response.ok) {
          throw new Error(
            response.status === 401 || response.status === 403
              ? 'Your session has expired. Please log in again.'
              : `Could not load purchase requests (HTTP ${response.status}).`
          )
        }

        const payload: unknown = await response.json()
        const envelope = asRecord(payload)

        // Supports both direct arrays and wrapped API responses.
        const list = Array.isArray(payload)
          ? payload
          : pick(
              envelope, 'requests', 'purchaseRequests',
              'data', 'items', 'value'
            )

        if (!Array.isArray(list)) {
          throw new Error(
            'The server returned an unexpected purchase requests format.'
          )
        }

        // Updates state only if the request has not been aborted.
        if (!controller.signal.aborted) {
          setPurchaseRequests(list.map(mapPurchaseRequest))
          setRequestsError('')
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setRequestsError(
            error instanceof Error
              ? error.message
              : 'Unable to load purchase requests.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setRequestsLoading(false)
        }
      }
    }

    void loadRequests()

    // Cancels the pending API request when the component unmounts.
    return () => controller.abort()
  }, [])

  const totalRequests = purchaseRequests.length

  // Counts purchase requests belonging to each overview group.
  const overview = overviewGroups.map(group => ({
    ...group,
    count: purchaseRequests.filter(request =>
      group.statuses.includes(request.status)
    ).length,
  }))

  // Defines the dimensions of the SVG donut chart.
  const radius = 64
  const circumference = 2 * Math.PI * radius

  // Calculates each chart segment's proportional length and offset.
  const segments = overview.map((group, index) => ({
    ...group,
    length: totalRequests
      ? group.count / totalRequests * circumference
      : 0,
    offset: totalRequests
      ? overview.slice(0, index).reduce(
          (sum, item) => sum + item.count, 0
        ) / totalRequests * circumference
      : 0,
  }))

  const today = getToday()

  // Selects confirmed arrangements scheduled for today or later.
  // Sorts them chronologically and displays the next three.
  const upcomingRequests = purchaseRequests
    .filter(
      (request): request is RestaurantRequest & {
        arrangement: Arrangement
      } =>
        request.status === 'ARRANGED' &&
        request.arrangement !== undefined &&
        request.arrangement.date >= today
    )
    .sort((a, b) =>
      `${a.arrangement.date} ${a.arrangement.time || '99:99'}`
        .localeCompare(
          `${b.arrangement.date} ${b.arrangement.time || '99:99'}`
        )
    )
    .slice(0, 3)

  // Displays the first three requests returned by the API.
  const recentRequests = purchaseRequests.slice(0, 3)

  // Handles cancellation of a purchase request.
  async function handleCancel(id: string) {
    // Prevents concurrent cancellation operations.
    if (cancellingId !== null) return

    const confirmed = window.confirm(
      'Are you sure you want to cancel this purchase request?'
    )

    if (!confirmed) return

    setCancellingId(id)
    setCancelError('')

    try {
      // Sends the cancellation request to the backend.
      const response = await fetch(
        `${API_URL}/purchase-requests/${encodeURIComponent(id)}/cancel`,
        {
          method: 'PATCH',
          credentials: 'include',
        }
      )

      if (!response.ok) {
        throw new Error(
          response.status === 401 || response.status === 403
            ? 'Your session has expired or you are not allowed to cancel this request.'
            : `Could not cancel purchase request (HTTP ${response.status}).`
        )
      }

      // Updates the local request status after successful cancellation.
      setPurchaseRequests(previousRequests =>
        previousRequests.map(request =>
          request.id === id
            ? { ...request, status: 'CANCELLED' }
            : request
        )
      )
    } catch (error) {
      setCancelError(
        error instanceof Error
          ? error.message
          : 'Unable to cancel the request.'
      )
    } finally {
      // Releases the cancellation state regardless of the outcome.
      setCancellingId(null)
    }
  }

  return (
    <section className="producer-dashboard restaurant-dashboard">

      {/* Personalized welcome section and profile navigation. */}
      <div className="producer-hero">
        <div className="producer-hero-content">
          <span className="producer-eyebrow">
            RESTAURANT WORKSPACE
          </span>

          <h1>Welcome back, {firstName}!</h1>

          <p>
            Discover fresh local ingredients, manage your orders,
            and connect with Bulgarian agricultural producers.
          </p>

          <button
            type="button"
            className="dashboard-profile-button"
            onClick={onEditProfile}
          >
            Edit Profile →
          </button>
        </div>

        <div
          className="producer-hero-image"
          role="img"
          aria-label="Beautiful agricultural fields and fresh local produce"
        />
      </div>

      <div className="producer-section-intro">
        <div>
          <h2>Your restaurant marketplace</h2>
          <p>Fresh ingredients, trusted producers, all in one place.</p>
        </div>
      </div>

      <div className="restaurant-dashboard-content">

        {/* Purchase statistics and upcoming fulfilment arrangements. */}
        <section className="restaurant-overview-panel">
          <div className="restaurant-purchase-overview">
            <h3>Purchase Overview</h3>

            {requestsLoading ? (
              <p className="restaurant-panel-message">
                Loading purchase overview...
              </p>
            ) : requestsError ? (
              <p className="restaurant-panel-message" role="alert">
                Unable to load purchase overview.
              </p>
            ) : (
              <div className="restaurant-overview-content">

                {/* SVG donut chart showing the purchase status distribution. */}
                <div className="restaurant-chart">
                  <svg
                    viewBox="0 0 200 200"
                    role="img"
                    aria-label={`Purchase overview: ${totalRequests} total requests. ${
                      overview.map(group =>
                        `${group.label}: ${group.count}`
                      ).join(', ')
                    }`}
                  >
                    <circle
                      cx="100" cy="100" r="97"
                      fill="#fffefa"
                      stroke="#a4b79a"
                    />

                    <circle
                      cx="100" cy="100" r="88"
                      fill="none"
                      stroke="#d0dac8"
                    />

                    <circle
                      cx="100" cy="100" r={radius}
                      fill="none"
                      stroke="#e5e9df"
                      strokeWidth="24"
                    />

                    {/* Renders a colored segment for each non-empty group. */}
                    {segments.filter(group => group.count > 0).map(group => (
                      <circle
                        key={group.label}
                        cx="100"
                        cy="100"
                        r={radius}
                        fill="none"
                        stroke={group.color}
                        strokeWidth="24"
                        strokeDasharray={`${group.length} ${circumference - group.length}`}
                        strokeDashoffset={-group.offset}
                        transform="rotate(-90 100 100)"
                      />
                    ))}

                    <text
                      x="100" y="99"
                      textAnchor="middle"
                      className="restaurant-chart-total"
                    >
                      {totalRequests}
                    </text>

                    <text
                      x="100" y="119"
                      textAnchor="middle"
                      className="restaurant-chart-label"
                    >
                      Total requests
                    </text>
                  </svg>
                </div>

                {/* Interactive legend linking to filtered purchase requests. */}
                <div className="restaurant-chart-legend">
                  {overview.map(group => (
                    <button
                      type="button"
                      key={group.label}
                      className="restaurant-legend-item"
                      disabled={!onViewAllRequests}
                      onClick={() => onViewAllRequests?.(group.filter)}
                    >
                      <span
                        className="restaurant-legend-dot"
                        style={{ backgroundColor: group.color }}
                      />

                      <span>{group.label}</span>

                      <strong>{group.count}</strong>

                      <span className="restaurant-legend-arrow">
                        ›
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Displays the next three confirmed deliveries or pickups. */}
          <div className="restaurant-upcoming">
            <h3>Upcoming Deliveries &amp; Pickups</h3>

            {requestsLoading ? (
              <p className="restaurant-panel-message">
                Loading arrangements...
              </p>
            ) : requestsError ? (
              <p className="restaurant-panel-message" role="alert">
                Unable to load arrangements.
              </p>
            ) : upcomingRequests.length === 0 ? (
              <div className="restaurant-upcoming-empty">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M7 3v4M17 3v4M3 10h18" />
                  <path d="M8 14h2M14 14h2M8 17h2" />
                </svg>

                <strong>No upcoming deliveries or pickups</strong>

                <p>Your confirmed arrangements will appear here.</p>
              </div>
            ) : (
              <div className="restaurant-upcoming-list">
                {upcomingRequests.map(request => (
                  <div className="restaurant-upcoming-row" key={request.id}>
                    <div className="restaurant-calendar">
                      <span>{getMonth(request.arrangement.date)}</span>
                      <strong>{request.arrangement.date.slice(8, 10)}</strong>
                    </div>

                    <div className="restaurant-upcoming-info">
                      <strong>{request.productName}</strong>
                      <span>{request.producerName}</span>

                      <small>
                        {request.arrangement.method === 'DELIVERY'
                          ? 'Delivery'
                          : 'Pickup'}
                        {request.arrangement.time
                          ? ` · ${request.arrangement.time}`
                          : ' · Time not specified'}
                      </small>
                    </div>

                    <strong className="restaurant-upcoming-quantity">
                      {request.quantity}
                    </strong>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              className="restaurant-upcoming-link"
              disabled={!onViewAllRequests}
              onClick={() => onViewAllRequests?.('ARRANGED')}
            >
              View arranged orders →
            </button>
          </div>
        </section>

        {/* Quick navigation to the marketplace and saved products. */}
        <div className="restaurant-quick-actions">
          <button
            type="button"
            className="restaurant-action restaurant-action-market"
            onClick={onBrowseProducts}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 10h18l-2 10H5L3 10Z" />
              <path d="m7 10 5-7 5 7M9 13v4M15 13v4" />
            </svg>

            <span>Marketplace</span>
            <span aria-hidden="true">→</span>
          </button>

          <button
            type="button"
            className="restaurant-action restaurant-action-favorites"
            disabled={!onViewFavorites}
            onClick={onViewFavorites}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
            </svg>

            <span>My Favorites</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>

        {/* Recent purchase requests with expandable details. */}
        <section className="restaurant-requests-card">
          <div className="restaurant-requests-header">
            <h3>Recent Purchase Requests</h3>

            <button
              type="button"
              className="restaurant-view-all"
              disabled={!onViewAllRequests}
              onClick={() => onViewAllRequests?.('ALL')}
            >
              View All →
            </button>
          </div>

          <div className="restaurant-requests-body">

            {/* Displays errors encountered during cancellation. */}
            {cancelError && (
              <p className="restaurant-request-error" role="alert">
                {cancelError}
              </p>
            )}

            {/* Handles loading, error, empty and populated request states. */}
            {requestsLoading ? (
              <div className="restaurant-requests-empty">
                Loading purchase requests...
              </div>
            ) : requestsError ? (
              <div className="restaurant-requests-empty" role="alert">
                {requestsError}
              </div>
            ) : recentRequests.length === 0 ? (
              <div className="restaurant-requests-empty">
                <p>You haven't submitted any purchase requests yet.</p>

                <button type="button" onClick={onBrowseProducts}>
                  Browse Products →
                </button>
              </div>
            ) : (
              recentRequests.map(request => (
                <div className="restaurant-request" key={request.id}>

                  {/* Toggles the selected purchase request's details. */}
                  <button
                    type="button"
                    className="restaurant-request-main"
                    aria-expanded={expandedRequest === request.id}
                    onClick={() =>
                      setExpandedRequest(
                        expandedRequest === request.id
                          ? null
                          : request.id
                      )
                    }
                  >
                    <div className="restaurant-request-product">
                      {request.image && (
                        <img src={request.image} alt={request.productName} />
                      )}

                      <div>
                        <strong>{request.productName}</strong>
                        <span>{request.producerName}</span>
                      </div>
                    </div>

                    <span>{request.quantity}</span>

                    <span>€{request.totalPrice.toFixed(2)}</span>

                    <span
                      className={`restaurant-status restaurant-status-${request.status.toLowerCase()}`}
                    >
                      {getStatusLabel(request.status)}
                    </span>

                    <span className="restaurant-request-chevron" aria-hidden="true">
                      {expandedRequest === request.id ? '⌃' : '⌄'}
                    </span>
                  </button>

                  {/* Displays additional information for the expanded request. */}
                  {expandedRequest === request.id && (
                    <div className="restaurant-request-details">
                      <span>
                        Request status: {getStatusLabel(request.status)}
                      </span>

                      {/* Cancellation is available here for submitted requests. */}
                      {request.status === 'SUBMITTED' && (
                        <button
                          type="button"
                          className="restaurant-cancel-button"
                          disabled={cancellingId !== null}
                          onClick={() => void handleCancel(request.id)}
                        >
                          {cancellingId === request.id
                            ? 'Cancelling...'
                            : 'Cancel Request'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Closing banner reinforcing the marketplace's purpose. */}
      <div className="producer-bottom-banner">
        <div>
          <span className="producer-banner-small">
            FROM OUR FIELDS TO YOUR TABLE
          </span>

          <h2>
            Rooted <em>locally.</em>
            <span>Growing together.</span>
          </h2>
        </div>

        <div className="producer-banner-message">
          <p>
            Bringing Bulgarian restaurants closer to local farmers
            and the fresh ingredients they grow.
          </p>
        </div>
      </div>
    </section>
  )
}
