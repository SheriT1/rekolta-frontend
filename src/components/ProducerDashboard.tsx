import { API_URL } from '../config/api'

import './DashboardShared.css'
import './ProducerDashboard.css'
import { useEffect, useState } from 'react'

// Uses the current hostname to connect to the backend API.


// Represents the business statistics displayed on the producer dashboard.
type DashboardStats = {
  totalListings: number
  pendingRequests: number
  completedOrders: number
}

// Defines the producer's information and dashboard navigation callbacks.
type ProducerDashboardProps = {
  fullName: string
  onManageProducts: () => void
  onViewOrders: (filter?: 'all' | 'SUBMITTED' | 'COMPLETED') => void
  onEditProfile: () => void
}

// Defines the dashboard cards and their associated navigation actions.
const dashboardSections = [
  {
    number: '01',
    title: 'My Products',
    description: 'Create, update, and organize your agricultural product listings.',
    image: '/images/tomatoes.jpeg',
    imageAlt: 'Fresh tomatoes growing on the vine',
    action: 'Manage products',
  },
  {
    number: '02',
    title: 'Incoming Orders',
    description: 'Review restaurant orders and keep track of their progress.',
    image: '/images/veg.jpeg',
    imageAlt: 'Fresh vegetables packed in wooden crates',
    action: 'View orders',
  },
]

// Provides the producer workspace for monitoring business activity,
// managing product listings, and accessing incoming purchase requests.
export default function ProducerDashboard({
  fullName,
  onManageProducts,
  onViewOrders,
  onEditProfile,
}: ProducerDashboardProps) {
  // Extracts the producer's first name for the personalized greeting.
  const firstName = fullName.trim().split(/\s+/)[0] || 'Producer'

  // Stores business statistics and tracks loading and error states.
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState('')

  // Retrieves business statistics when the dashboard is mounted.
  useEffect(() => {
    const controller = new AbortController()

    const loadStats = async () => {
      try {
        // Retrieves the producer's listings and received purchase requests
        // concurrently to reduce the overall loading time.
        // Authentication cookies are included in both API requests.
        const [productsResponse, ordersResponse] = await Promise.all([
          fetch(`${API_URL}/products/mine`, {
            credentials: 'include',
            signal: controller.signal,
          }),
          fetch(`${API_URL}/purchase-requests/received`, {
            credentials: 'include',
            signal: controller.signal,
          }),
        ])

        // Handles unsuccessful responses from either API endpoint.
        if (!productsResponse.ok || !ordersResponse.ok) {
          throw new Error('Unable to load business statistics.')
        }

        // Extracts product identifiers and purchase request statuses.
        const products: { id: string }[] =
          await productsResponse.json()

        const orders: { status: string }[] =
          await ordersResponse.json()

        // Calculates business statistics from the retrieved data.
        // Updates state only if the requests have not been aborted.
        if (!controller.signal.aborted) {
          setStats({
            totalListings: products.length,

            // Counts purchase requests awaiting a producer response.
            pendingRequests: orders.filter(
              order => order.status === 'SUBMITTED'
            ).length,

            // Counts purchase requests that have been completed.
            completedOrders: orders.filter(
              order => order.status === 'COMPLETED'
            ).length,
          })
        }
      } catch {
        // Displays an error if business statistics cannot be retrieved.
        if (!controller.signal.aborted) {
          setStatsError('Unable to load business statistics.')
        }
      } finally {
        // Ends the loading state unless the requests were aborted.
        if (!controller.signal.aborted) {
          setStatsLoading(false)
        }
      }
    }

    void loadStats()

    // Cancels pending API requests when the component unmounts.
    return () => controller.abort()
  }, [])

  return (
    <section className="producer-dashboard">

      {/* Personalized welcome section and profile navigation. */}
      <div className="producer-hero">
        <div className="producer-hero-content">
          <span className="producer-eyebrow">
            PRODUCER WORKSPACE
          </span>

          <h1>Welcome back, {firstName}!</h1>

          <p>
            Manage your products and orders - from your farm
            to local restaurants.
          </p>

          <button
            type="button"
            className="dashboard-profile-button"
            onClick={onEditProfile}
          >
            Edit Profile <span aria-hidden="true">→</span>
          </button>
        </div>

        <div
          className="producer-hero-image"
          role="img"
          aria-label="Beautiful agricultural fields and fresh local produce"
        />
      </div>

      {/* Displays a summary of the producer's business activity. */}
      <section className="producer-business-overview">
        <h2>Business Overview</h2>

        {/* Handles loading, error, and successful statistics retrieval states. */}
        {statsLoading ? (
          <p role="status">Loading statistics...</p>
        ) : statsError ? (
          <p role="alert">{statsError}</p>
        ) : stats && (
          <div className="producer-stats-grid">

            {/* Displays the total number of listings and links to product management. */}
            <button
              type="button"
              className="producer-stat"
              onClick={onManageProducts}
              title="View my listings"
            >
              <strong>{stats.totalListings}</strong>
              <span>My Listings</span>
            </button>

            {/* Navigates to incoming orders filtered by submitted status. */}
            <button
              type="button"
              className="producer-stat"
              onClick={() => onViewOrders('SUBMITTED')}
              title="View pending requests"
            >
              <strong>{stats.pendingRequests}</strong>
              <span>Pending Requests</span>
            </button>

            {/* Navigates to incoming orders filtered by completed status. */}
            <button
              type="button"
              className="producer-stat"
              onClick={() => onViewOrders('COMPLETED')}
              title="View completed orders"
            >
              <strong>{stats.completedOrders}</strong>
              <span>Completed Orders</span>
            </button>
          </div>
        )}
      </section>

      {/* Introduces the main producer workspace features. */}
      <div className="producer-section-intro">
        <div>
          <h2>Your growing business</h2>
          <p>Everything you need, thoughtfully organized.</p>
        </div>
      </div>

      {/* Dynamically renders navigation cards from the dashboard configuration. */}
      <div className="producer-dashboard-grid">
        {dashboardSections.map((section) => (
          <article
            className="producer-dashboard-card"
            key={section.number}
          >
            {/* Displays the image associated with each dashboard feature. */}
            <div className="producer-card-image-wrap">
              <img
                src={section.image}
                alt={section.imageAlt}
                className="producer-card-image"
                loading="lazy"
              />
            </div>

            {/* Displays the feature description and navigation action. */}
            <div className="producer-card-content">
              <span className="producer-card-number">
                {section.number} / REKOLTA
              </span>

              <h3>{section.title}</h3>
              <p>{section.description}</p>

              {/* Navigates to product management or the complete incoming orders list. */}
              <button
                type="button"
                className="producer-card-action"
                onClick={() =>
                  section.title === 'My Products'
                    ? onManageProducts()
                    : onViewOrders('all')
                }
              >
                {section.action}
                <span aria-hidden="true"> →</span>
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Closing banner reinforcing the purpose of the Rekolta marketplace. */}
      <div className="producer-bottom-banner">
        <div className="producer-bottom-banner-heading">
          <span className="producer-banner-small">
            CONNECTING LOCAL FARMS AND RESTAURANTS
          </span>

          <h2>
            Rooted <em>locally.</em>
            <span>Growing together.</span>
          </h2>
        </div>

        <div className="producer-banner-message">
          <p>
            Good food starts close to home. Connecting Bulgarian
            growers with the restaurants that value what they produce.
          </p>
        </div>
      </div>
    </section>
  )
}
