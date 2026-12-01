import { API_URL } from '../config/api'

import { useEffect, useMemo, useRef, useState } from 'react'
import './MyOrders.css'

// Defines the supported purchase request lifecycle statuses.
type OrderStatus =
  | 'SUBMITTED'
  | 'ACCEPTED'
  | 'ARRANGED'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED'


// Defines the available fulfilment methods.
type FulfilmentMethod = 'PICKUP' | 'DELIVERY'

// Defines the statuses of pickup and delivery negotiations.
type FulfilmentStatus =
  | 'PENDING'
  | 'COUNTERPROPOSED'
  | 'CONFIRMED'
  | 'DECLINED'
  | 'CANCELLED'

// Stores the original proposal and the producer’s alternative arrangement.
type FulfilmentArrangement = {
  id: string
  purchase_request_id: string
  method: FulfilmentMethod
  delivery_address: string | null
  pickup_point: string | null
  preferred_date: string
  preferred_time: string | null
  message: string | null
  counter_method: FulfilmentMethod | null
  counter_delivery_address: string | null
  counter_pickup_point: string | null
  counter_preferred_date: string | null
  counter_preferred_time: string | null
  counter_message: string | null
  status: FulfilmentStatus
}

// Exposes individual and grouped order filters to other components.
export type RestaurantOrderFilter =
  | 'ALL'
  | OrderStatus
  | 'ACTIVE'
  | 'CLOSED'

type OrderFilter = RestaurantOrderFilter

// Represents the normalized purchase request used by the interface.
type RestaurantRequest = {
  id: string
  productName: string
  producerName: string
  quantity: string
  totalPrice: number
  status: OrderStatus
  image?: string
  createdAt?: string
}

// Represents an API object whose property values have not yet been validated.
type ApiRecord = Record<string, unknown>

// Defines navigation callbacks and the optional initial order filter.
type MyOrdersProps = {
  onBack: () => void
  onBrowseProducts: () => void
  initialFilter?: RestaurantOrderFilter
}



// Defines the visible order filter labels.
const filters: { key: OrderFilter; label: string }[] = [
  { key: 'ALL', label: 'All Orders' },
  { key: 'SUBMITTED', label: 'Pending' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'ARRANGED', label: 'Arranged' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'CANCELLED', label: 'Cancelled' },
  { key: 'REJECTED', label: 'Declined' },
]

// Safely converts an unknown value into an object for property access.
function asRecord(value: unknown): ApiRecord {
  return value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
    ? (value as ApiRecord)
    : {}
}

// Returns the first non-null property matching the supplied alternative keys.
function pick(
  record: ApiRecord,
  ...keys: string[]
): unknown {
  for (const key of keys) {
    const value = record[key]

    if (value !== undefined && value !== null) {
      return value
    }
  }

  return undefined
}

// Converts string and numeric values to display text.
function textValue(
  value: unknown,
  fallback = ''
): string {
  return typeof value === 'string' ||
    typeof value === 'number'
    ? String(value)
    : fallback
}

// Converts numeric API values to finite numbers, defaulting to zero.
function numericValue(value: unknown): number {
  const result = Number(value)
  return Number.isFinite(result) ? result : 0
}

// Normalizes API status values and defaults unrecognized statuses to SUBMITTED.
function normalizeStatus(value: unknown): OrderStatus {
  const status = textValue(value, 'SUBMITTED').toUpperCase()

  if (
    status === 'ACCEPTED' ||
    status === 'ARRANGED' ||
    status === 'COMPLETED' ||
    status === 'REJECTED' ||
    status === 'CANCELLED'
  ) {
    return status
  }

  return 'SUBMITTED'
}

// Maps purchase request API data into the frontend display model.
function mapPurchaseRequest(
  value: unknown
): RestaurantRequest {
  const request = asRecord(value)

  // Supports alternative names for the nested product relation.
  const product = asRecord(
    pick(
      request,
      'product_listing',
      'productListing',
      'product_listings',
      'product'
    )
  )

  // Extracts the producer profile from the associated product.
  const producer = asRecord(
    pick(
      product,
      'producer_profiles',
      'producer_profile',
      'producerProfile',
      'producer'
    )
  )

  // Reads the requested quantity and pricing information.
  const quantity = pick(
    request,
    'requested_quantity',
    'requestedQuantity',
    'quantity'
  )

  const unitPrice =
    pick(
      request,
      'unit_price',
      'unitPrice',
      'price_per_unit',
      'pricePerUnit'
    ) ?? pick(product, 'price')

  const total = pick(
    request,
    'total_price',
    'totalPrice',
    'total_amount',
    'totalAmount'
  )

  // Extracts the first associated product image.
  const images = pick(
    product,
    'product_images',
    'productImages',
    'images'
  )

  const firstImage = Array.isArray(images)
    ? asRecord(images[0])
    : {}

  const imagePath = textValue(
    pick(
      firstImage,
      'image_url',
      'imageUrl',
      'url',
      'path'
    )
  )

  return {
    id: textValue(pick(request, 'id')),

    productName: textValue(
      pick(product, 'name', 'product_name', 'productName'),
      'Product'
    ),

    producerName: textValue(
      pick(
        producer,
        'business_name',
        'businessName',
        'name'
      ),
      textValue(
        pick(product, 'producer_name', 'producerName'),
        'Producer'
      )
    ),

    quantity: `${textValue(quantity, '0')} ${textValue(
      pick(product, 'unit')
    )}`.trim(),

    // Uses the supplied total or calculates it from quantity and unit price.
    totalPrice:
      total !== undefined
        ? numericValue(total)
        : numericValue(quantity) * numericValue(unitPrice),

    status: normalizeStatus(pick(request, 'status')),

    createdAt: textValue(
      pick(request, 'created_at', 'createdAt')
    ),

    // Preserves absolute image URLs and resolves relative backend paths.
    image: imagePath
      ? imagePath.startsWith('http') ||
        imagePath.startsWith('data:')
        ? imagePath
        : `${API_URL}/${imagePath.replace(/^\/+/, '')}`
      : undefined,
  }
}

// Converts internal order statuses into user-facing labels.
function statusLabel(status: OrderStatus): string {
  switch (status) {
    case 'SUBMITTED':
      return 'Pending'
    case 'ACCEPTED':
      return 'Accepted'
    case 'ARRANGED':
      return 'Arranged'
    case 'COMPLETED':
      return 'Completed'
    case 'REJECTED':
      return 'Declined'
    case 'CANCELLED':
      return 'Cancelled'
  }
}

// Formats monetary values in euros with two decimal places.
function formatPrice(price: number): string {
  return `€${price.toFixed(2)}`
}

// Formats valid request dates using British English conventions.
function formatDate(value?: string): string {
  if (!value) return 'Not available'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Not available'
  }

  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

// Provides the restaurant workspace for managing purchase requests and fulfilment.
export default function MyOrders({
  onBack,
  onBrowseProducts,
  initialFilter = 'ALL',
}: MyOrdersProps) {
  // Stores normalized purchase requests.
  const [requests, setRequests] = useState<
    RestaurantRequest[]
  >([])

  // Tracks retrieval and cancellation feedback.
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelError, setCancelError] = useState('')
  const [cancellingId, setCancellingId] = useState<
    string | null
  >(null)

  // Tracks the currently expanded purchase request.
  const [expandedId, setExpandedId] = useState<
    string | null
  >(null)

  // Pickup & Delivery arrangement state
  const [arrangementOrderId, setArrangementOrderId] =
    useState<string | null>(null)

  const [fulfilmentMethod, setFulfilmentMethod] =
    useState<FulfilmentMethod>('PICKUP')

  const [preferredDate, setPreferredDate] = useState('')
  const [preferredTime, setPreferredTime] = useState('')
  const [fulfilmentLocation, setFulfilmentLocation] =
    useState('')

  // Caches fulfilment arrangements by purchase request identifier.
  const [arrangements, setArrangements] = useState<
    Record<string, FulfilmentArrangement | null>
  >({})

  const [arrangementLoading, setArrangementLoading] =
    useState(false)

  const [arrangementError, setArrangementError] =
    useState('')

 // Stores the selected status filter and search query.
 const [filter, setFilter] =
  useState<OrderFilter>(initialFilter)
  const [search, setSearch] = useState('')

  // Uses synchronous refs to guard against overlapping mutation operations.
  const cancellingRef = useRef(false)
  const mutationRef = useRef(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState('')

  // Loads the authenticated restaurant’s purchase requests on mount.
  useEffect(() => {
    const controller = new AbortController()

    async function loadRequests() {
      try {
        const response = await fetch(
          `${API_URL}/purchase-requests/mine`,
          {
            credentials: 'include',
            signal: controller.signal,
          }
        )

        if (!response.ok) {
          throw new Error(
            response.status === 401 ||
              response.status === 403
              ? 'Your session has expired. Please log in again.'
              : `Could not load purchase requests (HTTP ${response.status}).`
          )
        }

        const payload: unknown = await response.json()
        const envelope = asRecord(payload)

        // Supports both a direct array and an enveloped API response.
        const list = Array.isArray(payload)
          ? payload
          : pick(
              envelope,
              'requests',
              'purchaseRequests',
              'data',
              'items'
            )

        if (!Array.isArray(list)) {
          throw new Error(
            'The server returned an unexpected purchase requests format.'
          )
        }

        // Updates the request list only while retrieval remains active.
        if (!controller.signal.aborted) {
          setRequests(list.map(mapPurchaseRequest))
          setError('')
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load requests.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void loadRequests()

    // Aborts pending purchase request retrieval on unmount.
    return () => controller.abort()
  }, [])

  // RESTAURANT: Load pickup/delivery arrangement for an order
  async function loadArrangement(requestId: string) {
    setArrangementLoading(true)
    setArrangementError('')

    try {
      const response = await fetch(
        `${API_URL}/fulfilment-arrangements/request/${encodeURIComponent(
          requestId
        )}`,
        {
          method: 'GET',
          credentials: 'include',
        }
      )

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(
            'Your session has expired. Please log in again.'
          )
        }

        if (response.status === 403) {
          throw new Error(
            'You are not allowed to view this arrangement.'
          )
        }

        if (response.status === 404) {
          throw new Error('Purchase request not found.')
        }

        throw new Error(
          `Could not load arrangement (HTTP ${response.status}).`
        )
      }

      // Treats an empty response body as an absent arrangement.
      const body = await response.text()

    const arrangement: FulfilmentArrangement | null =
    body.trim() ? JSON.parse(body) : null

      // Stores the retrieved arrangement for the selected request.
      setArrangements(previous => ({
        ...previous,
        [requestId]: arrangement,
      }))

      // Synchronizes an accepted order with a confirmed arrangement locally.
      if (arrangement?.status === 'CONFIRMED') {
        setRequests(previous => previous.map(request =>
          request.id === requestId && request.status === 'ACCEPTED'
            ? { ...request, status: 'ARRANGED' }
            : request
        ))
      }
      return arrangement
    } catch (err) {
      setArrangementError(
        err instanceof Error
          ? err.message
          : 'Unable to load pickup/delivery arrangement.'
      )

      return undefined
    } finally {
      setArrangementLoading(false)
    }
  }
    // Expands or collapses a request and loads relevant fulfilment details.
    function handleExpandRequest(request: RestaurantRequest) {
    if (arrangementLoading || cancellingId !== null) return

        setArrangementOrderId(null)
        setArrangementError('')

    if (expandedId === request.id) {
    setExpandedId(null)
    return
  }

    setExpandedId(request.id)

    if (['ACCEPTED', 'ARRANGED', 'COMPLETED'].includes(request.status)) {
    void loadArrangement(request.id)
  }
}

  // Handles proposal creation, revision, counterproposal decisions, and receipt confirmation.
  async function mutate(requestId: string, action: 'save' | 'accept-counterproposal' | 'decline-counterproposal' | 'complete') {
    // Prevents concurrent cancellation and fulfilment operations.
    if (mutationRef.current || cancellingRef.current || arrangementLoading) return
    const arrangement = arrangements[requestId]
    const status = requests.find(r => r.id === requestId)?.status
    // Checks the order and arrangement states before allowing a mutation.
    if (action === 'complete' ? status !== 'ARRANGED' || arrangement?.status !== 'CONFIRMED' : status !== 'ACCEPTED') return
    if (action === 'save' && arrangement !== null && arrangement?.status !== 'DECLINED') return
    if (action !== 'save' && action !== 'complete' && arrangement?.status !== 'COUNTERPROPOSED') return
    // Requires a date and non-empty location for proposal submission.
    if (action === 'save' && (!preferredDate || !fulfilmentLocation.trim())) {
      setArrangementError('Please provide a date and location.'); return
    }
    // Requires confirmation for counterproposal decisions and receipt confirmation.
    if (action !== 'save' && !window.confirm(action === 'complete' ? 'Confirm that you have received the products?' : action === 'accept-counterproposal' ? 'Accept the producer’s alternative arrangement?' : 'Decline the alternative arrangement? You can submit a revised proposal.')) return
    // Locks mutation operations until processing finishes.
    mutationRef.current = true
    setArrangementLoading(true)
    setArrangementError('')
    setSuccess('')
    try {
      // Builds the proposal payload with method-specific location and optional fields.
      const payload = action === 'save' ? {
        ...(!arrangement ? { purchaseRequestId: requestId } : {}),
        method: fulfilmentMethod, preferredDate,
        ...(preferredTime ? { preferredTime } : {}),
        ...(fulfilmentMethod === 'PICKUP' ? { pickupPoint: fulfilmentLocation.trim() } : { deliveryAddress: fulfilmentLocation.trim() }),
        ...(message.trim() ? { message: message.trim() } : {}),
      } : undefined
      // Selects the endpoint for creation, revision, negotiation, or completion.
      const url = action === 'complete' ? `/purchase-requests/${encodeURIComponent(requestId)}/complete` : action === 'save' && !arrangement ? '/fulfilment-arrangements' : `/fulfilment-arrangements/${encodeURIComponent(arrangement!.id)}/${action === 'save' ? 'revise' : action}`
      const response = await fetch(API_URL + url, { method: action === 'save' && !arrangement ? 'POST' : 'PATCH', credentials: 'include', ...(payload ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) } : {}) })
      // Extracts backend error messages from unsuccessful responses.
      if (!response.ok) {
        const data = await response.json().catch(() => null)
        throw new Error(Array.isArray(data?.message) ? data.message.join(' ') : data?.message || `Request failed (HTTP ${response.status}).`)
      }
      // Closes the proposal form and displays successful mutation feedback.
      setArrangementOrderId(null)
      setSuccess(action === 'complete' ? 'Receipt confirmed. Order completed.' : action === 'accept-counterproposal' ? 'Alternative accepted. Order arranged.' : action === 'decline-counterproposal' ? 'Alternative declined. You can revise your proposal.' : 'Proposal submitted.')
      // Updates local order status after successful acceptance or receipt confirmation.
      if (action === 'complete' || action === 'accept-counterproposal') {
        setRequests(old => old.map(r => r.id === requestId ? { ...r, status: action === 'complete' ? 'COMPLETED' : 'ARRANGED' } : r))
        setFilter('ALL')
      }
      // Reloads the arrangement to synchronize the interface with the backend.
      await loadArrangement(requestId)
    } catch (err) {
      setArrangementError(err instanceof Error ? err.message : 'Unable to update arrangement.')
    } finally {
      // Releases the mutation lock regardless of the outcome.
      mutationRef.current = false
      setArrangementLoading(false)
    }
  }

  // Opens the proposal form and prepopulates existing values for revision.
  function openProposal(requestId: string) {
    const a = arrangements[requestId]
    setArrangementOrderId(requestId)
    setFulfilmentMethod(a?.method || 'PICKUP')
    setFulfilmentLocation(a ? (a.method === 'PICKUP' ? a.pickup_point : a.delivery_address) || '' : '')
    setPreferredDate(a?.preferred_date.slice(0, 10) || '')
    setPreferredTime(a?.preferred_time ? a.preferred_time.includes('T') ? a.preferred_time.slice(11,16) : a.preferred_time.slice(0,5) : '')
    setMessage(a?.message || '')
    setArrangementError('')
  }

  // Cancels a purchase request after explicit user confirmation.
  async function handleCancelRequest(requestId: string) {
    if (cancellingRef.current || mutationRef.current || arrangementLoading) return

    const confirmed = window.confirm(
      'Are you sure you want to cancel this purchase request?'
    )

    if (!confirmed) return

    // Locks cancellation and tracks the affected request.
    cancellingRef.current = true
    setCancellingId(requestId)
    setCancelError('')

    try {
      const response = await fetch(
        `${API_URL}/purchase-requests/${encodeURIComponent(
          requestId
        )}/cancel`,
        {
          method: 'PATCH',
          credentials: 'include',
        }
      )

      // Handles authentication, authorization, invalid state, and missing request errors.
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(
            'Your session has expired. Please log in again.'
          )
        }

        if (response.status === 403) {
          throw new Error(
            'You are not allowed to cancel this request.'
          )
        }

        if (response.status === 400) {
          throw new Error(
            'This request can no longer be cancelled. Please refresh the page.'
          )
        }

        if (response.status === 404) {
          throw new Error('Purchase request not found.')
        }

        throw new Error(
          `Could not cancel purchase request (HTTP ${response.status}).`
        )
      }

      // Updates the local request status only after successful cancellation.
      setRequests(previousRequests =>
        previousRequests.map(request =>
          request.id === requestId
            ? { ...request, status: 'CANCELLED' }
            : request
        )
      )
    } catch (err) {
      setCancelError(
        err instanceof Error
          ? err.message
          : 'Unable to cancel the request.'
      )
    } finally {
      // Releases the cancellation lock.
      cancellingRef.current = false
      setCancellingId(null)
    }
  }

  // Calculates individual and grouped order counts when requests change.
  const counts = useMemo(
    () => ({
      ALL: requests.length,
      ACTIVE: requests.filter(
    request =>
    request.status === 'ACCEPTED' ||
    request.status === 'ARRANGED'
        ).length,

    CLOSED: requests.filter(
    request =>
    request.status === 'REJECTED' ||
    request.status === 'CANCELLED'
    ).length,
      SUBMITTED: requests.filter(
        request => request.status === 'SUBMITTED'
      ).length,
      ACCEPTED: requests.filter(
        request => request.status === 'ACCEPTED'
      ).length,
      ARRANGED: requests.filter(request => request.status === 'ARRANGED').length,
      COMPLETED: requests.filter(request => request.status === 'COMPLETED').length,
      CANCELLED: requests.filter(
        request => request.status === 'CANCELLED'
      ).length,
      REJECTED: requests.filter(
        request => request.status === 'REJECTED'
      ).length,
    }),
    [requests]
  )

  // Filters requests by status and case-insensitive product or producer name.
  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase()

    return requests.filter(request => {
      const matchesStatus =
      filter === 'ALL' ||
        request.status === filter ||
       (filter === 'ACTIVE' &&
        ['ACCEPTED', 'ARRANGED'].includes(request.status)) ||
        (filter === 'CLOSED' &&
        ['REJECTED', 'CANCELLED'].includes(request.status))

      const matchesSearch =
        request.productName.toLowerCase().includes(query) ||
        request.producerName.toLowerCase().includes(query)

      return matchesStatus && matchesSearch
    })
  }, [requests, filter, search])

  return (
    <main className="my-orders-page">
      <div className="my-orders-heading">
        <div>
          <span className="my-orders-eyebrow">
            RESTAURANT WORKSPACE
          </span>

          <h1>My Orders</h1>

          <p>
            Follow your purchase requests from local producers.
          </p>
        </div>

        <button
          type="button"
          className="my-orders-back"
          onClick={onBack}
        >
          ← Back to Dashboard
        </button>
      </div>

      {/* Statistics */}

      <section
        className="my-orders-stats"
        aria-label="Order statistics"
      >
        {filters.filter(item => item.key !== 'ALL').map(item => (
          <button key={item.key} type="button" className={`my-orders-stat ${filter === item.key ? 'active' : ''}`} aria-pressed={filter === item.key} disabled={arrangementLoading || cancellingId !== null} onClick={() => { setFilter(item.key); setExpandedId(null); setArrangementOrderId(null) }}>
            <span>{item.label}</span><strong>{counts[item.key]}</strong>
          </button>
        ))}
      </section>

      {/* Filters and Search */}

      <div className="my-orders-toolbar">
        <div className="my-orders-filters">
          {filters.filter(item => item.key === 'ALL').map(item => (
            <button
              key={item.key}
              type="button"
              className={
                filter === item.key ? 'active' : ''
              }
              disabled={arrangementLoading || cancellingId !== null}
              onClick={() => { setFilter(item.key); setExpandedId(null); setArrangementOrderId(null) }}
            >
              {item.label} ({counts[item.key]})
            </button>
          ))}
        </div>

        <input
          type="search"
          className="my-orders-search"
          placeholder="Search product or producer..."
          aria-label="Search purchase requests"
          value={search}
          onChange={event => setSearch(event.target.value)}
        />
      </div>

      {/* Requests */}

      <section className="my-orders-requests-card my-orders-card">
        <div className="my-orders-requests-header">
            <h2>
            {filter === 'ALL'
            ? 'All Purchase Requests'
            : filter === 'ACTIVE'
            ? 'Active Orders'
            : filter === 'CLOSED'
             ? 'Closed Requests'
             : `${filters.find(
            item => item.key === filter
           )?.label} Requests`}
            </h2>

          {!loading && !error && (
            <span>
              {filteredRequests.length} of {requests.length}
            </span>
          )}
        </div>

        <div className="my-orders-requests-body">
          {success && <p role="status" className="my-orders-status-note accepted">{success}</p>}
          {cancelError && (
            <div
              className="my-orders-error"
              role="alert"
            >
              {cancelError}
            </div>
          )}

          {loading ? (
            <div className="my-orders-requests-empty">
              <p>Loading purchase requests...</p>
            </div>
          ) : error ? (
            <div
              className="my-orders-requests-empty"
              role="alert"
            >
              <p>{error}</p>
            </div>
          ) : requests.length === 0 ? (
            <div className="my-orders-requests-empty">
              <p>
                You haven't submitted any purchase requests yet.
              </p>

              <button
                type="button"
                onClick={onBrowseProducts}
              >
                Browse Products →
              </button>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="my-orders-requests-empty">
              <p>No matching purchase requests found.</p>
            </div>
          ) : (
            filteredRequests.map(request => (
              <div
                className="my-orders-request"
                key={request.id}
              >
                <button
                  type="button"
                  className="my-orders-request-main"
                  aria-expanded={expandedId === request.id}
                  disabled={arrangementLoading || cancellingId !== null}
                  onClick={() => handleExpandRequest(request)}
                >
                  <div className="my-orders-request-product">
                    {request.image && (
                      <img
                        src={request.image}
                        alt={request.productName}
                      />
                    )}

                    <div>
                      <strong>{request.productName}</strong>
                      <span>{request.producerName}</span>
                    </div>
                  </div>

                  <span className="my-orders-row-quantity">{request.quantity}</span>

                  <span className="my-orders-row-price">
                    {formatPrice(request.totalPrice)}
                  </span>

                  <span
                    className={`my-orders-status my-orders-status-${request.status.toLowerCase()}`}
                  >
                    {statusLabel(request.status)}
                  </span>

                  <span
                    className="my-orders-request-chevron"
                    aria-hidden="true"
                  >
                    {expandedId === request.id ? '⌃' : '⌄'}
                  </span>
                </button>

                {/* Displays expanded order details and the normal purchase lifecycle. */}
                {expandedId === request.id && (
                  <div className="my-orders-details">
                    {!['REJECTED','CANCELLED'].includes(request.status) && <ol className="my-orders-lifecycle" aria-label="Order progress">{(['SUBMITTED','ACCEPTED','ARRANGED','COMPLETED'] as const).map((step,i,steps) => { const current = steps.indexOf(request.status as typeof step); return <li key={step} className={i < current ? 'done' : i === current ? 'current' : ''} aria-current={i === current ? 'step' : undefined}><span className="my-orders-step-dot">{i < current ? '✓' : i+1}</span><span>{statusLabel(step)}</span></li> })}</ol>}
                    <div className="my-orders-detail-grid">
                      <div>
                        <span>Product</span>
                        <strong>{request.productName}</strong>
                      </div>

                      <div>
                        <span>Producer</span>
                        <strong>{request.producerName}</strong>
                      </div>

                      <div>
                        <span>Quantity</span>
                        <strong>{request.quantity}</strong>
                      </div>

                      <div>
                        <span>Total Price</span>
                        <strong>
                          {formatPrice(request.totalPrice)}
                        </strong>
                      </div>

                      <div>
                        <span>Request Date</span>
                        <strong>
                          {formatDate(request.createdAt)}
                        </strong>
                      </div>

                      <div>
                        <span>Status</span>
                        <strong>
                          {statusLabel(request.status)}
                        </strong>
                      </div>
                    </div>

                   
                    {/* Offers cancellation for submitted requests or eligible accepted requests without confirmed arrangements. */}
                    {(request.status === 'SUBMITTED' ||
                    (request.status === 'ACCEPTED' &&
                      !arrangementLoading &&
                      !arrangementError &&
                      arrangements[request.id] !== undefined &&
                      arrangements[request.id]?.status !== 'CONFIRMED')) && (

                      <button
                        type="button"
           className="my-orders-cancel-button"
disabled={cancellingId !== null || arrangementLoading}
onClick={() =>
  void handleCancelRequest(request.id)
}
>
  {cancellingId === request.id
    ? 'Cancelling...'
    : 'Cancel Request'}
</button>
)}

{/* Displays fulfilment information for accepted, arranged, and completed orders. */}
{['ACCEPTED', 'ARRANGED', 'COMPLETED'].includes(request.status) && (
  <>
    <p className="my-orders-status-note accepted">
      {request.status === 'COMPLETED'
        ? '✓ This order has been completed.'
        : request.status === 'ARRANGED'
          ? '✓ Pickup or delivery has been confirmed.'
          : '✓ The producer has accepted your request.'}
    </p>

    {arrangementLoading && arrangementOrderId !== request.id && (
      <p>Loading arrangement details...</p>
    )}

{/* Provides arrangement retrieval feedback and a retry action. */}
{arrangementError && arrangementOrderId !== request.id && (
  <div>
    <p
      role="alert"
      className="my-orders-arrangement-error"
    >
      {arrangementError}
    </p>

    <button
      type="button"
      className="my-orders-arrange-button"
      disabled={arrangementLoading || cancellingId !== null}
      onClick={() => void loadArrangement(request.id)}
    >
      Retry
    </button>
  </div>
)}
{/* Displays original, alternative, or agreed arrangement details. */}
{!arrangementLoading && !arrangementError && arrangements[request.id] && (() => {
  const a = arrangements[request.id]!
  const counter = Boolean(a.counter_method && a.counter_preferred_date)
  const agreed = a.status === 'CONFIRMED' && counter
  const details = (alternative: boolean) => {
    const method = alternative ? a.counter_method : a.method
    const location = alternative ? (method === 'PICKUP' ? a.counter_pickup_point : a.counter_delivery_address) : (method === 'PICKUP' ? a.pickup_point : a.delivery_address)
    const date = alternative ? a.counter_preferred_date : a.preferred_date
    const time = alternative ? a.counter_preferred_time : a.preferred_time
    const note = alternative ? a.counter_message : a.message
    return <div className="my-orders-arrangement-details">
      {[[ 'Method', method === 'PICKUP' ? 'Pickup' : 'Delivery'], ['Location', location], ['Date', date ? new Date(date).toLocaleDateString('en-GB', {timeZone:'UTC'}) : null], ['Time', time ? time.includes('T') ? time.slice(11,16) : time.slice(0,5) : null], ...(note ? [['Message',note]] : [])].map(([label,value]) => <div className="my-orders-arrangement-field" key={label}><span>{label}</span><strong>{value || 'Not specified'}</strong></div>)}
    </div>
  }
  return <div className="my-orders-arrangement-card">
    <h3>Pickup &amp; Delivery</h3>
    <span className={`my-orders-fulfilment-status fulfilment-${a.status.toLowerCase()}`}>{a.status === 'COUNTERPROPOSED' ? 'Producer suggested changes' : a.status === 'PENDING' ? 'Awaiting producer confirmation' : a.status === 'CONFIRMED' ? 'Confirmed' : a.status === 'DECLINED' ? 'Proposal declined' : 'Cancelled'}</span>
    <h4>{a.status === 'CONFIRMED' ? 'Agreed arrangement' : 'Your proposal'}</h4>{details(agreed)}
    {counter && !agreed && <><h4>Producer alternative proposal</h4>{details(true)}</>}
    {request.status === 'ACCEPTED' && a.status === 'COUNTERPROPOSED' && <div className="my-orders-negotiation-actions"><button className="my-orders-arrange-button" disabled={cancellingId !== null} onClick={() => void mutate(request.id,'accept-counterproposal')}>Accept Alternative</button><button className="my-orders-cancel-button" disabled={cancellingId !== null} onClick={() => void mutate(request.id,'decline-counterproposal')}>Decline Alternative</button></div>}
    {request.status === 'ARRANGED' && a.status === 'CONFIRMED' && <button className="my-orders-arrange-button" onClick={() => void mutate(request.id,'complete')}>Confirm Receipt</button>}
  </div>
})()}
{/* Offers proposal creation or revision only when the arrangement state permits it. */}
{request.status === 'ACCEPTED' && !arrangementLoading && !arrangementError && (arrangements[request.id] === null || arrangements[request.id]?.status === 'DECLINED') && arrangementOrderId !== request.id && <button className="my-orders-arrange-button" disabled={cancellingId !== null} onClick={() => openProposal(request.id)}>{arrangements[request.id] ? 'Revise Proposal' : 'Arrange Pickup / Delivery'}</button>}

{/* Displays the proposal form for new or declined arrangements. */}
{request.status === 'ACCEPTED' && arrangementOrderId === request.id &&
  (arrangements[request.id] === null || arrangements[request.id]?.status === 'DECLINED') && (
    <div className="my-orders-arrangement-form">
      <h3>{arrangements[request.id] ? 'Revise Proposal' : 'Arrange Pickup / Delivery'}</h3>

      <form
        onSubmit={event => {
          event.preventDefault()
          void mutate(request.id, 'save')
        }}
      >
        <label htmlFor="fulfilment-method">
          Arrangement method
        </label>

        {/* Clears the location when the fulfilment method changes. */}
        <select
          id="fulfilment-method"
          value={fulfilmentMethod}
          onChange={event => {
            setFulfilmentMethod(
              event.target.value as FulfilmentMethod
            )
            setFulfilmentLocation('')
          }}
        >
          <option value="PICKUP">Pickup</option>
          <option value="DELIVERY">Delivery</option>
        </select>

        <label htmlFor="fulfilment-date">
          Preferred date
        </label>

        {/* Collects the required preferred date with a minimum date constraint. */}
        <input
          id="fulfilment-date"
          type="date"
          required
          value={preferredDate}
          min={new Date().toLocaleDateString('en-CA')}
          onChange={event =>
            setPreferredDate(event.target.value)
          }
        />

        <label htmlFor="fulfilment-time">
          Preferred time (optional)
        </label>

        <input
          id="fulfilment-time"
          type="time"
          value={preferredTime}
          onChange={event =>
            setPreferredTime(event.target.value)
          }
        />

        <label htmlFor="fulfilment-location">
          {fulfilmentMethod === 'PICKUP'
            ? 'Pickup point'
            : 'Delivery address'}
        </label>

        {/* Collects the method-specific location with a character limit. */}
        <input
          id="fulfilment-location"
          type="text"
          required
          maxLength={255}
          placeholder={
            fulfilmentMethod === 'PICKUP'
              ? 'Enter pickup location'
              : 'Enter delivery address'
          }
          value={fulfilmentLocation}
          onChange={event =>
            setFulfilmentLocation(event.target.value)
          }
        />

        {/* Collects an optional message of up to 500 characters. */}
        <label htmlFor="fulfilment-message">Message (optional)</label>
        <textarea id="fulfilment-message" maxLength={500} rows={3} value={message} onChange={event => setMessage(event.target.value)} />
        <button
          type="submit"
          disabled={arrangementLoading || cancellingId !== null}
        >
          Submit Arrangement
        </button>
  </form>

{arrangementError && (
      <p role="alert" className="my-orders-arrangement-error">
        {arrangementError}
      </p>
    )}

   <button
  type="button"
  disabled={arrangementLoading}
  onClick={() => {
    setArrangementOrderId(null)
    setArrangementError('')
  }}
>
  Close
</button>
</div>
)}

</>
)}

                    {/* Displays terminal status feedback for declined and cancelled requests. */}
                    {request.status === 'REJECTED' && (
                      <p className="my-orders-status-note rejected">
                        The producer has declined your request.
                      </p>
                    )}

                    {request.status === 'CANCELLED' && (
                      <p className="my-orders-status-note cancelled">
                        This purchase request has been cancelled.
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  )
}
