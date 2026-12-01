
import { API_URL } from '../config/api'

import { useState } from 'react'
import type { SubmitEventHandler } from 'react'
import ProducerDashboard from './ProducerDashboard'
import RestaurantDashboard from './RestaurantDashboard'
import AdminDashboard from './AdminDashboard'
import type { RestaurantOrderFilter } from './MyOrders'
import './Auth.css'

// Defines the available authentication modes.
type AuthMode = 'login' | 'register'

// Defines the three authenticated user roles supported by Rekolta.
type UserRole = 'PRODUCER' | 'RESTAURANT' | 'ADMIN'

// Represents the authenticated user information returned by the backend.
type AuthUser = {
  id: string
  email: string
  fullName: string
  role: UserRole
}

// Defines authentication and navigation callbacks provided by the parent component.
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

// Renders a decorative icon representing the selected registration role.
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

// Renders the password visibility icon according to the current visibility state.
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

// Handles user authentication, account registration,
// and rendering of role-specific dashboards.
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
  // Stores the selected authentication mode.
  const [mode, setMode] = useState<AuthMode>('login')

  // Public registration supports producer and restaurant accounts only.
  const [role, setRole] = useState<'PRODUCER' | 'RESTAURANT'>('PRODUCER')

  // Stores password values and password validation feedback.
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')

  // Controls password visibility independently for both password fields.
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  // Stores server feedback and tracks authentication requests.
  const [serverError, setServerError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // Determines whether registration-specific fields should be displayed.
  const isRegister = mode === 'register'

  // Switches between login and registration modes.
  const changeMode = (newMode: AuthMode) => {
    // Prevents mode changes during an active request
    // or when the selected mode is already active.
    if (isLoading || newMode === mode) return

    // Resets passwords, feedback messages, and visibility settings.
    setMode(newMode)
    setPassword('')
    setConfirmPassword('')
    setPasswordError('')
    setServerError('')
    setSuccessMessage('')
    setShowPassword(false)
    setShowConfirmPassword(false)
  }

  // Sends login or registration data to the NestJS backend.
  const handleSubmit: SubmitEventHandler<HTMLFormElement> = async (event) => {
    // Prevents the browser's default form submission behavior.
    event.preventDefault()

    // Prevents repeated submissions while a request is in progress.
    if (isLoading) return

    // Clears feedback from previous authentication attempts.
    setPasswordError('')
    setServerError('')
    setSuccessMessage('')

    // Retrieves the submitted form values.
    const form = event.currentTarget
    const formData = new FormData(form)

    // LOGIN
    if (mode === 'login') {
      // Constructs the login payload using the entered credentials.
      const loginData = {
        email: String(formData.get('email') ?? '').trim(),
        password,
      }

      setIsLoading(true)

      try {
        // Sends the login request with credentials enabled
        // to support cookie-based authentication.
        const response = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(loginData),
        })

        // Extracts backend error messages from unsuccessful responses.
        // Supports both individual messages and arrays of validation errors.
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

        // Retrieves the authenticated user information.
        const data: { user: AuthUser } = await response.json()

        // Notifies the parent component about successful authentication.
        onLogin(data.user)

        // Clears the password and resets the login form.
        setSuccessMessage('Credentials verified successfully!')
        setPassword('')
        form.reset()
      } catch (error) {
        // Displays authentication or network-related errors.
        setServerError(
          error instanceof Error
            ? error.message
            : 'Unable to connect to the server.'
        )
      } finally {
        // Restores form interaction after the login attempt finishes.
        setIsLoading(false)
      }

      // Prevents execution of registration logic after a login attempt.
      return
    }

    // REGISTER

    // Validates that both password fields contain matching values.
    if (password !== confirmPassword) {
      setPasswordError('Passwords do not match.')
      return
    }

    // Constructs the registration payload containing personal information,
    // the selected account role, and business contact details.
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
      // Sends the registration data to the backend account creation endpoint.
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(registrationData),
      })

      // Handles unsuccessful registration responses and backend validation errors.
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

      // Confirms successful registration without automatically logging in.
      setSuccessMessage('Account created successfully! You can now log in.')

      // Clears the registration form and password visibility settings.
      form.reset()
      setPassword('')
      setConfirmPassword('')
      setShowPassword(false)
      setShowConfirmPassword(false)
    } catch (error) {
      // Displays registration or network-related errors.
      setServerError(
        error instanceof Error
          ? error.message
          : 'Unable to connect to the server.'
      )
    } finally {
      // Restores form interaction after the registration attempt finishes.
      setIsLoading(false)
    }
  }

  // Displays the appropriate dashboard when an authenticated user exists.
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

            {/* Selects the dashboard according to the authenticated user's role. */}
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

  // Displays the authentication interface for unauthenticated visitors.
  return (
    <main className="rk-auth-page">
      <section
        className={`rk-auth-card ${
          isRegister ? 'rk-auth-card--register' : 'rk-auth-card--login'
        }`}
        aria-labelledby="rk-auth-heading"
      >
        {/* Authentication page branding. */}
        <header className="rk-auth-header">
          <span className="rk-auth-brand">Rekolta.</span>
          <p>Connecting local producers and restaurants</p>
        </header>

        {/* Allows visitors to switch between login and registration. */}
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

        {/* Displays a heading corresponding to the selected authentication mode. */}
        <div className="rk-auth-intro">
          <h1 id="rk-auth-heading">
            {isRegister ? 'Create your account' : 'Welcome back.'}
          </h1>

          {!isRegister && (
            <p>Log in to your Rekolta account.</p>
          )}
        </div>

        {/* Shared authentication form for login and registration. */}
        <form className="rk-auth-form" onSubmit={handleSubmit}>

          {/* Account role selection is available only during registration.
              Administrator accounts cannot be selected through this form. */}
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

          {/* Personal information and authentication credentials. */}
          <div className="rk-auth-fields">

            {/* Collects the user's full name during registration only. */}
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

            {/* Collects the email address for both authentication modes. */}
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

            {/* Password input with optional visibility control. */}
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

                {/* Toggles password visibility without changing its value. */}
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

            {/* Requires password confirmation when creating a new account. */}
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

                  {/* Controls confirmation password visibility independently. */}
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

          {/* Displays client-side password validation errors. */}
          {passwordError && (
            <p className="rk-auth-error" role="alert">
              {passwordError}
            </p>
          )}

          {/* Collects additional business information during registration. */}
          {isRegister && (
            <div className="rk-auth-business">
              <h2>Business information</h2>

              <div className="rk-auth-fields">

                {/* Adapts the business name label and placeholder
                    according to the selected account role. */}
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

                {/* Collects the business contact telephone number. */}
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

                {/* Collects the city where the business is located. */}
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

                {/* Collects the business street address. */}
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

          {/* Displays authentication and registration errors returned by the server. */}
          {serverError && (
            <p className="rk-auth-error" role="alert">
              {serverError}
            </p>
          )}

          {/* Displays confirmation of successful authentication or registration. */}
          {successMessage && (
            <p className="rk-auth-success" role="status">
              {successMessage}
            </p>
          )}

          {/* Submits the form and displays feedback based on the
              current authentication mode and loading state. */}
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

        {/* Provides an alternative way to switch authentication modes. */}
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
