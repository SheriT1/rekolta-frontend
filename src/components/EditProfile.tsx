
import { API_URL } from '../config/api'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import './EditProfile.css'

// Represents the authenticated user's personal information and role.
type ProfileUser = {
  id: string
  email: string
  fullName: string
  role: 'PRODUCER' | 'RESTAURANT' | 'ADMIN'
}

// Represents the combined user and business profile data.
// Business information varies depending on the user's role.
type ProfileData = {
  user: ProfileUser
  profile: {
    business_name?: string
    restaurant_name?: string
    description?: string | null
    phone: string | null
    address: string | null
    city: string | null
  }
}

// Defines navigation and profile update callbacks.
type Props = {
  onBack: () => void
  onSaved: (user: ProfileUser) => void
}

// Provides the interface for producers and restaurant representatives
// to view and update their personal and business information.
export default function EditProfile({ onBack, onSaved }: Props) {
  // Stores the retrieved profile information.
  const [data, setData] = useState<ProfileData | null>(null)

  // Stores feedback messages for unsuccessful and successful operations.
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Tracks profile retrieval and update operations separately.
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  // Retrieves the authenticated user's profile when the component mounts.
  useEffect(() => {
    const controller = new AbortController()

    async function loadProfile() {
      try {
        // Sends an authenticated request to retrieve profile information.
        const response = await fetch(`${API_URL}/auth/profile`, {
          credentials: 'include',
          signal: controller.signal,
        })

        // Handles unsuccessful profile retrieval responses.
        if (!response.ok) {
          throw new Error('Unable to load your profile.')
        }

        // Stores the profile information returned by the backend.
        setData(await response.json())
      } catch (err) {
        // Displays retrieval errors unless the request was aborted.
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Unable to load profile.')
        }
      } finally {
        // Ends the loading state if the request has not been cancelled.
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    void loadProfile()

    // Cancels the pending profile request when the component unmounts.
    return () => controller.abort()
  }, [])

  // Determines whether producer-specific fields and labels should be displayed.
  const isProducer = data?.user.role === 'PRODUCER'

  // Generates avatar initials from the first two parts of the user's name.
  const initials = data?.user.fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0).toUpperCase())
    .join('')

  // Retrieves the appropriate business name for either supported profile type.
  const businessName = data?.profile.business_name ??
    data?.profile.restaurant_name ?? ''

  // Handles profile form validation and submission.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Prevents the browser's default form submission behavior.
    event.preventDefault()

    // Prevents duplicate submissions and updates without loaded profile data.
    if (isSaving || !data) return

    // Clears feedback from previous submission attempts.
    setError('')
    setSuccess('')

    // Extracts form values and removes leading and trailing whitespace.
    const form = new FormData(event.currentTarget)
    const value = (name: string) => String(form.get(name) ?? '').trim()

    // Constructs the profile update payload.
    // The farm description is included only for producer accounts.
    const payload = {
      fullName: value('fullName'),
      businessName: value('businessName'),
      phone: value('phone'),
      address: value('address'),
      city: value('city'),
      ...(isProducer ? { description: value('description') } : {}),
    }

    // Validates that all mandatory fields contain non-empty values.
    if (!payload.fullName || !payload.businessName ||
        !payload.phone || !payload.address || !payload.city) {
      setError('Please complete all required fields.')
      return
    }

    // Activates the saving state to disable form controls during submission.
    setIsSaving(true)

    try {
      // Sends an authenticated PATCH request containing the updated profile.
      const response = await fetch(`${API_URL}/auth/profile`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const result = await response.json()

      // Handles backend validation errors and other unsuccessful responses.
      // Supports both individual error messages and arrays of messages.
      if (!response.ok) {
        throw new Error(
          Array.isArray(result.message)
            ? result.message.join(', ')
            : result.message || 'Unable to save profile.'
        )
      }

      // Updates the local profile with the information returned by the backend.
      setData(result)

      // Notifies the parent component about the updated user information.
      onSaved(result.user)

      // Provides confirmation of a successful profile update.
      setSuccess('Profile updated successfully.')
    } catch (err) {
      // Displays an error if the profile update fails.
      setError(err instanceof Error ? err.message : 'Unable to save profile.')
    } finally {
      // Restores form interaction after the submission attempt finishes.
      setIsSaving(false)
    }
  }

  return (
    <main className="rk-profile-page">
      <div className="rk-profile-container">

        {/* Page heading and navigation back to the dashboard. */}
        <header className="rk-profile-header">
          <div>
            <span className="rk-profile-eyebrow">YOUR ACCOUNT</span>
            <h1>My Profile</h1>
            <p>Manage your personal and business information.</p>
          </div>

          {/* Disables dashboard navigation while a profile update is in progress. */}
          <button
            type="button"
            className="rk-profile-back"
            onClick={onBack}
            disabled={isSaving}
          >
            ← Back to Dashboard
          </button>
        </header>

        {/* Displays feedback while the profile is being retrieved. */}
        {isLoading && <p role="status">Loading profile...</p>}

        {/* Renders the profile summary and editing form once data is available. */}
        {data && (
          <>
            {/* Displays the user's identity and associated business information. */}
            <section className="rk-profile-summary">

              {/* Uses the generated initials as a decorative profile avatar. */}
              <div className="rk-profile-avatar" aria-hidden="true">
                {initials}
              </div>

              <div className="rk-profile-identity">
                <h2>{data.user.fullName}</h2>
                <p>
                  {isProducer ? 'Producer account' : 'Restaurant account'}
                </p>
              </div>

              {/* Displays role-specific business information and location. */}
              <div className="rk-profile-business">
                <span className="rk-profile-eyebrow">
                  {isProducer ? 'FARM INFORMATION' : 'RESTAURANT INFORMATION'}
                </span>

                <h2>{businessName}</h2>

                <div className="rk-profile-location">
                  <svg
                    width="21"
                    height="21"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M12 2a8 8 0 0 0-8 8c0 5.5 8 12 8 12s8-6.5 8-12a8 8 0 0 0-8-8zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" />
                  </svg>

                  <span>
                    {data.profile.city || 'Location not specified'}
                  </span>
                </div>
              </div>
            </section>

            {/* Profile editing form containing personal and business fields. */}
            <form className="rk-profile-form" onSubmit={handleSubmit}>

              <div className="rk-profile-panels">

                {/* Personal information fields are disabled during submission. */}
                <fieldset
                  className="rk-profile-panel rk-profile-personal"
                  disabled={isSaving}
                  aria-labelledby="personal-heading"
                >
                  <h2 id="personal-heading">Personal Information</h2>

                  <div className="rk-profile-grid">

                    {/* Allows the user to update their full name. */}
                    <label>
                      Full Name
                      <input
                        name="fullName"
                        defaultValue={data.user.fullName}
                        maxLength={150}
                        autoComplete="name"
                        required
                      />
                    </label>

                    {/* Displays the account email without allowing modifications. */}
                    <label>
                      Email Address
                      <input
                        type="email"
                        value={data.user.email}
                        readOnly
                      />
                    </label>
                  </div>
                </fieldset>

                {/* Business information fields shared by both account types. */}
                <fieldset
                  className="rk-profile-panel"
                  disabled={isSaving}
                  aria-labelledby="business-heading"
                >
                  <h2 id="business-heading">
                    {isProducer ? 'Farm Information' : 'Restaurant Information'}
                  </h2>

                  <div className="rk-profile-grid">

                    {/* Displays the appropriate business name label for the user's role. */}
                    <label className="rk-profile-full-width">
                      {isProducer ? 'Farm or Business Name' : 'Restaurant Name'}
                      <input
                        name="businessName"
                        defaultValue={businessName}
                        maxLength={200}
                        autoComplete="organization"
                        required
                      />
                    </label>

                    {/* Allows the user to update their business city. */}
                    <label>
                      City
                      <input
                        name="city"
                        defaultValue={data.profile.city ?? ''}
                        maxLength={100}
                        autoComplete="address-level2"
                        required
                      />
                    </label>

                    {/* Collects the business contact telephone number. */}
                    <label>
                      Phone Number
                      <input
                        name="phone"
                        type="tel"
                        defaultValue={data.profile.phone ?? ''}
                        maxLength={30}
                        autoComplete="tel"
                        required
                      />
                    </label>

                    {/* Collects the business street address. */}
                    <label className="rk-profile-full-width">
                      Address
                      <input
                        name="address"
                        defaultValue={data.profile.address ?? ''}
                        maxLength={255}
                        autoComplete="street-address"
                        required
                      />
                    </label>
                  </div>
                </fieldset>

              </div>

              {/* Displays an optional farm description only for producer accounts. */}
              {isProducer && (
                <fieldset
                  className="rk-profile-description"
                  disabled={isSaving}
                >
                  <label htmlFor="farm-description">
                    Farm Description
                  </label>

                  <div>
                    <textarea
                      id="farm-description"
                      name="description"
                      defaultValue={data.profile.description ?? ''}
                      maxLength={1000}
                      rows={3}
                      placeholder="Tell restaurants about your farm and products."
                    />
                    <small>Maximum 1,000 characters. Optional.</small>
                  </div>
                </fieldset>
              )}

              {/* Displays validation or profile update errors. */}
              {error && (
                <p className="rk-profile-error" role="alert">{error}</p>
              )}

              {/* Displays confirmation after a successful profile update. */}
              {success && (
                <p className="rk-profile-success" role="status">{success}</p>
              )}

              {/* Provides actions for leaving the form or saving changes. */}
              <div className="rk-profile-actions">
                <button
                  type="button"
                  onClick={onBack}
                  disabled={isSaving}
                >
                  Cancel
                </button>

                {/* Prevents repeated submissions and displays saving feedback. */}
                <button type="submit" disabled={isSaving}>
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </>
        )}

        {/* Displays retrieval errors when profile data is unavailable. */}
        {!data && error && (
          <p className="rk-profile-error" role="alert">{error}</p>
        )}

      </div>
    </main>
  )
}
