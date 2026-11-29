
import { useState } from 'react'
import type { SubmitEventHandler } from 'react'
import ProducerDashboard from './ProducerDashboard'
import RestaurantDashboard from './RestaurantDashboard'
import AdminDashboard from './AdminDashboard'
import type { RestaurantOrderFilter } from './MyOrders'
import './Auth.css'

type AuthMode = 'login' | 'register'
type UserRole = 'PRODUCER' | 'RESTAURANT' | 'ADMIN'

type AuthUser = {
  id: string
  email: string
  fullName: string
  role: UserRole
}

const API_URL = `http://${window.location.hostname}:3000`

type AuthProps = {
  currentUser: AuthUser | null
  onLogin: (user: AuthUser) => void
  onManageProducts: () => void
  onBrowseProducts: () => void
  onViewAllRequests: (filter?: RestaurantOrderFilter) => void
  onViewIncomingOrders: (filter?: 'all' | 'SUBMITTED' | 'COMPLETED') => void
  onViewFavorites: () => void
  onEditProfile: () => void
}

function RoleIcon({ role }: { role: 'PRODUCER' | 'RESTAURANT' }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {role === 'PRODUCER' ? (
        <>
          <path d="M24 42V25" />
          <path d="M24 29C7 29 4 17 4 8c13 0 20 8 20 21Z" />
          <path d="M24 29C41 29 44 17 44 8c-13 0-20 8-20 21Z" />
          <path d="M12 16l12 13 12-13" />
        </>
      ) : (
        <>
          <path d="M12 30a10 10 0 1 1 4-19 9 9 0 0 1 16 0 10 10 0 1 1 4 19v12H12Z" />
          <path d="M12 35h24" />
        </>
      )}
    </svg>
  )
}

function PasswordIcon({ visible }: { visible: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {visible && <path d="M3 3l18 18" />}
    </svg>
  )
}

export default function Auth({
  currentUser,
  onLogin,
  onManageProducts,
  onBrowseProducts,
  onViewAllRequests,
  onViewIncomingOrders,
  onViewFavorites,
  onEditProfile,
}: AuthProps) {
  const [mode, setMode] = useState<AuthMode>('login')
  const [role, setRole] = useState<'PRODUCER' | 'RESTAURANT'>('PRODUCER')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [serverError, setServerError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const isRegister = mode === 'register'

  const changeMode = (newMode: AuthMode) => {
    if (isLoading || newMode === mode) return

    setMode(newMode)
    setPassword('')
    setConfirmPassword('')
    setPasswordError('')
    setServerError('')
    setSuccessMessage('')
    setShowPassword(false)
    setShowConfirmPassword(false)
  }

  // Send Login or Registration data to NestJS.
  const handleSubmit: SubmitEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault()

    if (isLoading) return

    setPasswordError('')
    setServerError('')
    setSuccessMessage('')

    const form = event.currentTarget
    const formData = new FormData(form)

    // LOGIN
    if (mode === 'login') {
      const loginData = {
        email: String(formData.get('email') ?? '').trim(),
        password,
      }

      setIsLoading(true)

      try {
        const response = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(loginData),
        })

        if (!response.ok) {
          const errorData = await response.json().catch(() => null)
          const message = errorData?.message

          throw new Error(
            Array.isArray(message)
              ? message.join(', ')
              : typeof message === 'string'
                ? message
                : 'Login failed. Please try again.'
          )
        }

        const data: { user: AuthUser } = await response.json()

        onLogin(data.user)
        setSuccessMessage('Credentials verified successfully!')
        setPassword('')
        form.reset()
      } catch (error) {
        setServerError(
          error instanceof Error
            ? error.message
            : 'Unable to connect to the server.'
        )
      } finally {
        setIsLoading(false)
      }

      return
    }

    // REGISTER
    if (password !== confirmPassword) {
      setPasswordError('Passwords do not match.')
      return
    }

    const registrationData = {
      fullName: String(formData.get('fullName') ?? '').trim(),
      email: String(formData.get('email') ?? '').trim(),
      password,
      role,
      businessName: String(formData.get('businessName') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim(),
      address: String(formData.get('address') ?? '').trim(),
      city: String(formData.get('city') ?? '').trim(),
    }

    setIsLoading(true)

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(registrationData),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        const message = errorData?.message

        throw new Error(
          Array.isArray(message)
            ? message.join(', ')
            : typeof message === 'string'
              ? message
              : 'Registration failed. Please try again.'
        )
      }

      setSuccessMessage('Account created successfully! You can now log in.')
      form.reset()
      setPassword('')
      setConfirmPassword('')
      setShowPassword(false)
      setShowConfirmPassword(false)
    } catch (error) {
      setServerError(
        error instanceof Error
          ? error.message
          : 'Unable to connect to the server.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  // Existing authenticated dashboards.
  if (currentUser) {
    return (
      <main className="auth-page">
        <section
          className={
            currentUser.role === 'ADMIN'
              ? 'auth-card auth-card--admin'
              : 'auth-card auth-card--producer'
          }
        >
          <div className="auth-account">
            {currentUser.role === 'PRODUCER' ? (
              <ProducerDashboard
                fullName={currentUser.fullName}
                onManageProducts={onManageProducts}
                onViewOrders={onViewIncomingOrders}
                onEditProfile={onEditProfile}
              />
            ) : currentUser.role === 'RESTAURANT' ? (
              <RestaurantDashboard
                fullName={currentUser.fullName}
                onBrowseProducts={onBrowseProducts}
                onViewAllRequests={onViewAllRequests}
                onViewFavorites={onViewFavorites}
                onEditProfile={onEditProfile}
              />
            ) : (
              <AdminDashboard fullName={currentUser.fullName} />
            )}
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="rk-auth-page">
      <section
        className={`rk-auth-card ${
          isRegister ? 'rk-auth-card--register' : 'rk-auth-card--login'
        }`}
        aria-labelledby="rk-auth-heading"
      >
        <header className="rk-auth-header">
          <span className="rk-auth-brand">Rekolta.</span>
          <p>Connecting local producers and restaurants</p>
        </header>

        <div className="rk-auth-tabs">
          <button
            type="button"
            className={mode === 'login' ? 'active' : ''}
            onClick={() => changeMode('login')}
            aria-pressed={mode === 'login'}
            disabled={isLoading}
          >
            Log In
          </button>

          <button
            type="button"
            className={isRegister ? 'active' : ''}
            onClick={() => changeMode('register')}
            aria-pressed={isRegister}
            disabled={isLoading}
          >
            Sign Up
          </button>
        </div>

        <div className="rk-auth-intro">
          <h1 id="rk-auth-heading">
            {isRegister ? 'Create your account' : 'Welcome back.'}
          </h1>

          {!isRegister && (
            <p>Log in to your Rekolta account.</p>
          )}
        </div>

        <form className="rk-auth-form" onSubmit={handleSubmit}>
          {isRegister && (
            <fieldset className="rk-auth-role-fieldset">
              <legend>Account Type</legend>

              <div className="rk-auth-role-options">
                <label
                  className={`rk-auth-role-option ${
                    role === 'PRODUCER' ? 'selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value="PRODUCER"
                    checked={role === 'PRODUCER'}
                    onChange={() => setRole('PRODUCER')}
                    disabled={isLoading}
                  />

                  <RoleIcon role="PRODUCER" />
                  <span>Producer</span>
                </label>

                <label
                  className={`rk-auth-role-option ${
                    role === 'RESTAURANT' ? 'selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value="RESTAURANT"
                    checked={role === 'RESTAURANT'}
                    onChange={() => setRole('RESTAURANT')}
                    disabled={isLoading}
                  />

                  <RoleIcon role="RESTAURANT" />
                  <span>Restaurant</span>
                </label>
              </div>
            </fieldset>
          )}

          <div className="rk-auth-fields">
            {isRegister && (
              <div className="rk-auth-field">
                <label htmlFor="fullName">Full Name</label>

                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  placeholder="Your full name"
                  autoComplete="name"
                  maxLength={150}
                  required
                  disabled={isLoading}
                />
              </div>
            )}

            <div className="rk-auth-field">
              <label htmlFor="email">Email</label>

              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                maxLength={255}
                required
                disabled={isLoading}
              />
            </div>

            <div className="rk-auth-field">
              <label htmlFor="password">Password</label>

              <div className="rk-auth-password">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete={
                    isRegister ? 'new-password' : 'current-password'
                  }
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setPasswordError('')
                  }}
                  minLength={isRegister ? 8 : undefined}
                  required
                  disabled={isLoading}
                />

                <button
                  type="button"
                  className="rk-auth-password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  disabled={isLoading}
                >
                  <PasswordIcon visible={showPassword} />
                </button>
              </div>
            </div>

            {isRegister && (
              <div className="rk-auth-field">
                <label htmlFor="confirmPassword">Confirm Password</label>

                <div className="rk-auth-password">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value)
                      setPasswordError('')
                    }}
                    minLength={8}
                    required
                    disabled={isLoading}
                  />

                  <button
                    type="button"
                    className="rk-auth-password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirmation password'
                        : 'Show confirmation password'
                    }
                    disabled={isLoading}
                  >
                    <PasswordIcon visible={showConfirmPassword} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {passwordError && (
            <p className="rk-auth-error" role="alert">
              {passwordError}
            </p>
          )}

          {isRegister && (
            <div className="rk-auth-business">
              <h2>Business information</h2>

              <div className="rk-auth-fields">
                <div className="rk-auth-field">
                  <label htmlFor="businessName">
                    {role === 'PRODUCER'
                      ? 'Farm or Business Name'
                      : 'Restaurant Name'}
                  </label>

                  <input
                    id="businessName"
                    name="businessName"
                    type="text"
                    placeholder={
                      role === 'PRODUCER'
                        ? 'Farm or business name'
                        : 'Restaurant name'
                    }
                    autoComplete="organization"
                    maxLength={200}
                    required
                    disabled={isLoading}
                  />
                </div>

                <div className="rk-auth-field">
                  <label htmlFor="phone">Phone Number</label>

                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    placeholder="+359 ..."
                    autoComplete="tel"
                    maxLength={30}
                    required
                    disabled={isLoading}
                  />
                </div>

                <div className="rk-auth-field">
                  <label htmlFor="city">City</label>

                  <input
                    id="city"
                    name="city"
                    type="text"
                    placeholder="City"
                    autoComplete="address-level2"
                    maxLength={100}
                    required
                    disabled={isLoading}
                  />
                </div>

                <div className="rk-auth-field">
                  <label htmlFor="address">Address</label>

                  <input
                    id="address"
                    name="address"
                    type="text"
                    placeholder="Street address"
                    autoComplete="street-address"
                    maxLength={255}
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>
            </div>
          )}

          {serverError && (
            <p className="rk-auth-error" role="alert">
              {serverError}
            </p>
          )}

          {successMessage && (
            <p className="rk-auth-success" role="status">
              {successMessage}
            </p>
          )}

          <button
            type="submit"
            className="rk-auth-submit"
            disabled={isLoading}
          >
            {isLoading
              ? isRegister
                ? 'Creating Account...'
                : 'Logging In...'
              : isRegister
                ? 'Create Account'
                : 'Log In'}
          </button>
        </form>

        <div className="rk-auth-switch">
          <span>
            {isRegister
              ? 'Already have an account?'
              : "Don't have an account?"}
          </span>

          <button
            type="button"
            onClick={() => changeMode(isRegister ? 'login' : 'register')}
            disabled={isLoading}
          >
            {isRegister ? 'Log in' : 'Sign up'}
          </button>
        </div>
      </section>
    </main>
  )
}
