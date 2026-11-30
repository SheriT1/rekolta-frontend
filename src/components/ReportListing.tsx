import { API_URL } from '../config/api'

import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import './ReportListing.css'

// Uses the current hostname to connect to the backend API.


// Defines the product information and reporting permissions.
type ReportListingProps = {
  productId: string
  productName: string
  isRestaurant: boolean
}

// Provides a reporting interface for inappropriate or misleading product listings.
export default function ReportListing({
  productId,
  productName,
  isRestaurant,
}: ReportListingProps) {
  // Provides access to the native HTML dialog element.
  const dialogRef = useRef<HTMLDialogElement>(null)

  // Tracks the report reason, feedback messages, and submission state.
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Clears the previous input and error message before opening the dialog.
  function openReport() {
    setReason('')
    setError('')
    dialogRef.current?.showModal()
  }

  // Prevents the dialog from closing while a report is being submitted.
  function closeReport() {
    if (!isSubmitting) {
      dialogRef.current?.close()
    }
  }

  // Validates and submits the report to the backend.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    // Prevents unauthorized, empty, or duplicate submissions.
    if (!isRestaurant || !reason.trim() || isSubmitting) return

    setIsSubmitting(true)
    setError('')

    try {
      // Sends the product identifier and trimmed report reason to the API.
      // Authentication cookies are included to identify the reporting user.
      const response = await fetch(`${API_URL}/reports`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          productId,
          reason: reason.trim(),
        }),
      })

      // Safely parses the response even when no valid JSON is returned.
      const result = await response.json().catch(() => null)

      // Handles backend errors and validation messages.
      if (!response.ok) {
        throw new Error(
          Array.isArray(result?.message)
            ? result.message.join(', ')
            : result?.message || 'Unable to submit report.'
        )
      }

      // Displays confirmation after successful report submission.
      setSuccess(true)
      setReason('')
    } catch (error) {
      // Displays the server error or a fallback connection message.
      setError(
        error instanceof Error
          ? error.message
          : 'Unable to connect to the server.'
      )
    } finally {
      // Resets the submission state regardless of the request outcome.
      setIsSubmitting(false)
    }
  }

  return (
    <>
      {/* Opens the product reporting dialog. */}
      <button
        type="button"
        className="rk-report-button"
        onClick={openReport}
        aria-haspopup="dialog"
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 21V3" />
          <path d="M5 4c5-4 9 4 15 0v11c-6 4-10-4-15 0" />
        </svg>
        Report Listing
      </button>

      {/* Modal dialog with protection against closing during submission. */}
      <dialog
        ref={dialogRef}
        className="rk-report-dialog"
        aria-labelledby={`report-title-${productId}`}
        onCancel={(event) => {
          if (isSubmitting) event.preventDefault()
        }}
      >
        <div className="rk-report-dialog-header">
          <h2 id={`report-title-${productId}`}>
            Report Listing
          </h2>

          <button
            type="button"
            className="rk-report-close"
            aria-label="Close report form"
            onClick={closeReport}
            disabled={isSubmitting}
          >
            &times;
          </button>
        </div>

        {/* Identifies the product listing being reported. */}
        <p className="rk-report-product">{productName}</p>

        {/* Displays content according to the user's role and submission status. */}
        {!isRestaurant ? (
          <p className="rk-report-description">
            Reporting is available to registered restaurant accounts.
          </p>
        ) : success ? (
          <p className="rk-report-success" role="status">
            Your report has been submitted for review.
          </p>
        ) : (
          <form onSubmit={handleSubmit}>
            <p className="rk-report-description">
              Please describe the issue with this listing.
              Your report will be reviewed by an administrator.
            </p>

            <label htmlFor={`report-reason-${productId}`}>
              Reason for reporting
            </label>

            {/* Collects the report reason with a maximum of 1000 characters. */}
            <textarea
              id={`report-reason-${productId}`}
              rows={5}
              maxLength={1000}
              placeholder="Describe the issue..."
              value={reason}
              onChange={(event) => {
                setReason(event.target.value)
                setError('')
              }}
              required
              disabled={isSubmitting}
            />

            {/* Displays the current character count. */}
            <span className="rk-report-counter">
              {reason.length}/1000 characters
            </span>

            {/* Provides accessible feedback when submission fails. */}
            {error && (
              <p className="rk-report-error" role="alert">
                {error}
              </p>
            )}

            {/* Form actions for cancelling or submitting the report. */}
            <div className="rk-report-actions">
              <button
                type="button"
                className="rk-report-cancel"
                onClick={closeReport}
                disabled={isSubmitting}
              >
                Cancel
              </button>

              {/* Prevents empty reports and repeated submissions. */}
              <button
                type="submit"
                className="rk-report-submit"
                disabled={isSubmitting || !reason.trim()}
              >
                {isSubmitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  )
}
