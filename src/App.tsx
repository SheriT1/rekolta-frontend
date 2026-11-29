
import { useEffect, useState } from 'react'
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
  useParams,
} from 'react-router-dom'

import Home from './components/Home'
import Navbar from './components/Navbar'
import Products from './components/Products'
import ProductDetails from './components/ProductDetails'
import Auth from './components/Auth'
import MyProducts from './components/MyProducts'
import MyOrders from './components/MyOrders'
import type { RestaurantOrderFilter } from './components/MyOrders'
import IncomingOrders from './components/IncomingOrders'
import MyFavorites from './components/MyFavorites'
import EditProfile from './components/EditProfile'
import ProtectedRoute from './components/ProtectedRoute'
import './App.css'

type AuthUser = {
  id: string
  email: string
  fullName: string
  role: 'PRODUCER' | 'RESTAURANT' | 'ADMIN'
}

type OrderFilter = 'all' | 'SUBMITTED' | 'COMPLETED'

const API_URL = `http://${window.location.hostname}:3000`

function ProductDetailsRoute({
  isRestaurant,
}: {
  isRestaurant: boolean
}) {
  const { productId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()

  if (!productId) {
    return <Navigate to="/products" replace />
  }

  return (
    <ProductDetails
      key={productId}
      productId={productId}
      isRestaurant={isRestaurant}
      onBack={() =>
        navigate(
          location.state?.fromFavorites && isRestaurant
            ? '/my-favorites'
            : '/products'
        )
      }
    />
  )
}

function App() {
  const navigate = useNavigate()
  const location = useLocation()

  const [currentUser, setCurrentUser] =
    useState<AuthUser | null>(null)

  const [isCheckingSession, setIsCheckingSession] =
    useState(true)

  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  const [orderFilter, setOrderFilter] =
    useState<OrderFilter>('all')

  const [restaurantOrderFilter, setRestaurantOrderFilter] =
    useState<RestaurantOrderFilter>('ALL')

  useEffect(() => {
    const controller = new AbortController()

    const checkSession = async () => {
      try {
        const response = await fetch(`${API_URL}/auth/me`, {
          credentials: 'include',
          signal: controller.signal,
        })

        if (!response.ok) return

        const data: { user: AuthUser } =
          await response.json()

        if (!controller.signal.aborted) {
          setCurrentUser(data.user)
        }
      } catch {
        // Keep the logged-out state if verification fails.
      } finally {
        if (!controller.signal.aborted) {
          setIsCheckingSession(false)
        }
      }
    }

    void checkSession()

    return () => controller.abort()
  }, [])

  const handleLogin = (user: AuthUser) => {
    setCurrentUser(user)

    navigate(
      user.role === 'ADMIN' ? '/admin' : '/dashboard',
      { replace: true }
    )
  }

  const handleLogout = async () => {
    if (isLoggingOut) return

    setIsLoggingOut(true)
    setLogoutError('')

    try {
      const response = await fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      })

      if (!response.ok) {
        throw new Error('Logout failed. Please try again.')
      }

      setCurrentUser(null)
      setOrderFilter('all')
      setRestaurantOrderFilter('ALL')

      navigate('/auth', { replace: true })
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : 'Unable to connect to the server.'
      )
    } finally {
      setIsLoggingOut(false)
    }
  }

  const handleNavigate = (
    nextPage: 'home' | 'products' | 'auth' | 'dashboard'
  ) => {
    switch (nextPage) {
      case 'home':
        navigate('/')
        break

      case 'products':
        navigate('/products')
        break

      case 'auth':
        navigate('/auth')
        break

      case 'dashboard':
        navigate(
          !currentUser
            ? '/auth'
            : currentUser.role === 'ADMIN'
              ? '/admin'
              : '/dashboard'
        )
        break
    }
  }

  const handleManageProducts = () => {
    if (currentUser?.role === 'PRODUCER') {
      navigate('/my-products')
    }
  }

  const handleViewIncomingOrders = (
    filter: OrderFilter = 'all'
  ) => {
    if (currentUser?.role === 'PRODUCER') {
      setOrderFilter(filter)
      navigate('/incoming-orders')
    }
  }

  const handleBrowseProducts = () => {
    if (currentUser?.role === 'RESTAURANT') {
      navigate('/products')
    }
  }

  const handleViewProductDetails = (productId: string) => {
    navigate(`/products/${productId}`, {
      state: {
        fromFavorites: location.pathname === '/my-favorites',
      },
    })
  }

  const renderAuth = () => (
    <Auth
      currentUser={currentUser}
      onLogin={handleLogin}
      onEditProfile={() => {
        if (
          currentUser?.role === 'PRODUCER' ||
          currentUser?.role === 'RESTAURANT'
        ) {
          navigate('/edit-profile')
        }
      }}
      onManageProducts={handleManageProducts}
      onBrowseProducts={handleBrowseProducts}
      onViewAllRequests={(
        filter: RestaurantOrderFilter = 'ALL'
      ) => {
        if (currentUser?.role === 'RESTAURANT') {
          setRestaurantOrderFilter(filter)
          navigate('/my-orders')
        }
      }}
      onViewIncomingOrders={handleViewIncomingOrders}
      onViewFavorites={() => {
        if (currentUser?.role === 'RESTAURANT') {
          navigate('/my-favorites')
        }
      }}
    />
  )

  if (isCheckingSession) {
    return <p>Loading...</p>
  }

  return (
    <>
      <Navbar
        onNavigate={handleNavigate}
        isLoggedIn={currentUser !== null}
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
      />

      {logoutError && (
        <p className="auth-error" role="alert">
          {logoutError}
        </p>
      )}

      <Routes>
        {/* Public routes */}

        <Route
          path="/"
          element={
            <Home
              onExploreProducts={() => navigate('/products')}
            />
          }
        />

        <Route
          path="/products"
          element={
            <Products
              onViewDetails={handleViewProductDetails}
              isRestaurant={currentUser?.role === 'RESTAURANT'}
            />
          }
        />

        <Route
          path="/products/:productId"
          element={
            <ProductDetailsRoute
              isRestaurant={currentUser?.role === 'RESTAURANT'}
            />
          }
        />

        {/* Authentication */}

        <Route
          path="/auth"
          element={
            currentUser ? (
              <Navigate
                to={
                  currentUser.role === 'ADMIN'
                    ? '/admin'
                    : '/dashboard'
                }
                replace
              />
            ) : (
              renderAuth()
            )
          }
        />

        {/* Dashboard */}

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute
              user={currentUser}
              loading={isCheckingSession}
            >
              {currentUser?.role === 'ADMIN' ? (
                <Navigate to="/admin" replace />
              ) : (
                renderAuth()
              )}
            </ProtectedRoute>
          }
        />

        {/* Administrator */}

        <Route
          path="/admin"
          element={
            <ProtectedRoute
              user={currentUser}
              loading={isCheckingSession}
              allowedRoles={['ADMIN']}
            >
              {renderAuth()}
            </ProtectedRoute>
          }
        />

        {/* Producer routes */}

        <Route
          path="/my-products"
          element={
            <ProtectedRoute
              user={currentUser}
              loading={isCheckingSession}
              allowedRoles={['PRODUCER']}
            >
              <MyProducts
                onBack={() => navigate('/dashboard')}
              />
            </ProtectedRoute>
          }
        />

        <Route
          path="/incoming-orders"
          element={
            <ProtectedRoute
              user={currentUser}
              loading={isCheckingSession}
              allowedRoles={['PRODUCER']}
            >
              <IncomingOrders
                initialFilter={orderFilter}
                onBack={() => navigate('/dashboard')}
              />
            </ProtectedRoute>
          }
        />

        {/* Restaurant routes */}

        <Route
          path="/my-orders"
          element={
            <ProtectedRoute
              user={currentUser}
              loading={isCheckingSession}
              allowedRoles={['RESTAURANT']}
            >
              <MyOrders
                initialFilter={restaurantOrderFilter}
                onBack={() => navigate('/dashboard')}
                onBrowseProducts={handleBrowseProducts}
              />
            </ProtectedRoute>
          }
        />

        <Route
          path="/my-favorites"
          element={
            <ProtectedRoute
              user={currentUser}
              loading={isCheckingSession}
              allowedRoles={['RESTAURANT']}
            >
              <MyFavorites
                onViewDetails={handleViewProductDetails}
                onBack={() => navigate('/dashboard')}
                onBrowse={() => navigate('/products')}
              />
            </ProtectedRoute>
          }
        />

        {/* Profile management */}

        <Route
          path="/edit-profile"
          element={
            <ProtectedRoute
              user={currentUser}
              loading={isCheckingSession}
              allowedRoles={['PRODUCER', 'RESTAURANT']}
            >
              <EditProfile
                onBack={() => navigate('/dashboard')}
                onSaved={setCurrentUser}
              />
            </ProtectedRoute>
          }
        />

        {/* Unknown routes */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </>
  )
}

export default App
