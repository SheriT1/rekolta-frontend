
import { API_URL } from '../config/api'

import { useState, type FormEvent, type ChangeEvent } from 'react'
import './ProductImages.css'
import './AddProduct.css'

// Defines the supported product quality levels and their display labels.
const qualityOptions = [
  { value: 'LOW', label: 'Low' },
  { value: 'STANDARD', label: 'Standard' },
  { value: 'HIGH', label: 'High' },
  { value: 'PREMIUM', label: 'Premium' },
]

// Checks whether a quality value belongs to the supported quality levels.
const isValidQuality = (value: string | null | undefined) =>
  qualityOptions.some((option) => option.value === value)

// Defines the available agricultural product categories
// and their corresponding database identifiers.
const categories = [
  {
    id: '00000000-0000-4000-8000-000000000048',
    name: 'Vegetables',
  },
  {
    id: '00000000-0000-4000-8000-000000000049',
    name: 'Fruits',
  },
  {
    id: '00000000-0000-4000-8000-000000000050',
    name: 'Leafy Greens',
  },
  {
    id: '00000000-0000-4000-8000-000000000051',
    name: 'Herbs',
  },
  {
    id: '00000000-0000-4000-8000-000000000052',
    name: 'Grains and Legumes',
  },
]

// Represents an uploaded product image and its display order.
type ProductImage = {
  id: string
  image_url: string
  is_cover: boolean
  sort_order: number
}

// Represents an existing product that can be edited.
// Supports both snake_case and camelCase availability properties.
type EditableProduct = {
  id: string
  name: string
  description: string | null
  price: string | number
  unit: string
  quality: string | null
  category_id?: string
  available_quantity?: string | number
  availableQuantity?: string | number
  available_from?: string | null
  available_until?: string | null
  availableFrom?: string | null
  availableUntil?: string | null
  product_images?: ProductImage[]
}

// Defines navigation callbacks and optional product data for editing.
type AddProductProps = {
  onBack: () => void
  onProductCreated: () => void
  productToEdit?: EditableProduct
}

// Defines the structure of the controlled product form.
type ProductForm = {
  name: string
  categoryId: string
  description: string
  price: string
  unit: string
  quality: string
  availableQuantity: string
  availableFrom: string
  availableUntil: string
}

// Provides default values when creating a new product listing.
const initialForm: ProductForm = {
  name: '',
  categoryId: '',
  description: '',
  price: '',
  unit: 'kg',
  quality: '',
  availableQuantity: '',
  availableFrom: '',
  availableUntil: '',
}

// Extracts the file name from an image URL and shortens long names
// to keep the image management interface readable.
const getFileName = (url: string) => {
  const name = url.split('/').pop() || 'Image'

  return name.length > 28
    ? `${name.slice(0, 12)}...${name.slice(-5)}`
    : name
}

// Provides a shared interface for creating and editing product listings,
// including product information, pricing, availability, and images.
export default function AddProduct({
  onBack,
  onProductCreated,
  productToEdit,
}: AddProductProps) {
  // Initializes the form with default values for a new product
  // or existing product information when editing.
  const [form, setForm] = useState<ProductForm>(() => {
    if (!productToEdit) {
      return { ...initialForm }
    }

    // Normalizes existing product values for use in form controls.
    return {
      name: productToEdit.name,
      categoryId: productToEdit.category_id ?? '',
      description: productToEdit.description ?? '',
      price: String(productToEdit.price),
      unit: productToEdit.unit,
      quality: isValidQuality(productToEdit.quality)
        ? productToEdit.quality ?? ''
        : '',
      availableQuantity: String(
        productToEdit.available_quantity ??
          productToEdit.availableQuantity ??
          0
      ),
      availableFrom: (
        productToEdit.available_from ??
        productToEdit.availableFrom ??
        ''
      ).slice(0, 10),
      availableUntil: (
        productToEdit.available_until ??
        productToEdit.availableUntil ??
        ''
      ).slice(0, 10),
    }
  })

  // Tracks the submission state and validation or server errors.
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Stores newly selected files and existing images marked for removal.
  const [selectedImages, setSelectedImages] = useState<File[]>([])
  const [removedIds, setRemovedIds] = useState<string[]>([])

  // Retains the saved product identifier so that subsequent attempts
  // can update the existing listing instead of creating a duplicate.
  const [savedId, setSavedId] = useState(productToEdit?.id)

  // Initializes existing images with the cover image first,
  // followed by the configured image order.
  const [existingImages, setExistingImages] = useState<ProductImage[]>(
    () =>
      [...(productToEdit?.product_images ?? [])].sort(
        (a, b) =>
          Number(b.is_cover) - Number(a.is_cover) ||
          a.sort_order - b.sort_order
      )
  )

  // Excludes images that have been marked for deletion.
  const visibleImages = existingImages.filter(
    (image) => !removedIds.includes(image.id)
  )

  // Calculates the combined number of existing and newly selected images.
  // Each product listing supports a maximum of five images.
  const totalImages = visibleImages.length + selectedImages.length
  const remainingSlots = Math.max(0, 5 - totalImages)

  // Updates an individual form field while preserving all other values.
  const updateField = (
    field: keyof ProductForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  // Handles image selection and performs client-side file validation.
  const handleImageSelection = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files ?? [])

    // Prevents the selection from exceeding the remaining image capacity.
    if (files.length > remainingSlots) {
      setError(`You can add up to ${remainingSlots} more images.`)
      event.target.value = ''
      return
    }

    // Checks supported MIME types and the maximum file size of 5 MB.
    const invalidFile = files.find(
      (file) =>
        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
        file.size > 5 * 1024 * 1024
    )

    // Rejects the selected batch if any file fails validation.
    if (invalidFile) {
      setError(
        'Images must be JPG, PNG, or WebP and no larger than 5 MB each.'
      )
      event.target.value = ''
      return
    }

    // Adds valid files to the pending upload collection.
    setSelectedImages((previous) => [...previous, ...files])

    // Resets the file input so that files can be selected again.
    event.target.value = ''
    setError('')
  }

  // Marks an uploaded image for deletion when the product is saved.
  const handleRemoveExistingImage = (imageId: string) => {
    setRemovedIds((previous) => [...previous, imageId])
    setError('')
  }

  // Removes a newly selected file before it is uploaded to the backend.
  const handleRemoveSelectedImage = (index: number) => {
    setSelectedImages((previous) =>
      previous.filter((_, i) => i !== index)
    )
    setError('')
  }

  // Validates product information, saves the listing,
  // and processes pending image changes.
  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    // Prevents the browser's default form submission behavior.
    event.preventDefault()
    setError('')

    // Ensures that the selected product quality is supported.
    if (!isValidQuality(form.quality)) {
      setError('Please select a valid product quality.')
      return
    }

    // Ensures that the availability end date is not before the start date.
    if (form.availableUntil < form.availableFrom) {
      setError(
        'The availability end date cannot be before the start date.'
      )
      return
    }

    // Converts numeric form values before sending them to the backend.
    const price = Number(form.price)
    const availableQuantity = Number(form.availableQuantity)

    // Requires a positive price and a non-negative available quantity.
    // Rejects invalid or non-finite numeric values.
    if (
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isFinite(availableQuantity) ||
      availableQuantity < 0
    ) {
      setError('Please enter a valid price and available quantity.')
      return
    }

    // Performs a final check of the maximum permitted image count.
    if (totalImages > 5) {
      setError('A product can have a maximum of 5 images.')
      return
    }

    // Activates the submission state while backend operations are running.
    setIsSubmitting(true)

    try {
      // Determines whether to create a new listing or update a saved one.
      const isEditing = Boolean(savedId)

      // Sends a POST request for product creation or a PATCH request
      // for updating an existing product.
      const response = await fetch(
        isEditing
          ? `${API_URL}/products/${savedId}`
          : `${API_URL}/products`,
        {
          method: isEditing ? 'PATCH' : 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: form.name.trim(),
            categoryId: form.categoryId,
            description: form.description.trim() || undefined,
            price,
            unit: form.unit,
            quality: form.quality.trim(),
            availableQuantity,
            availableFrom: form.availableFrom,
            availableUntil: form.availableUntil,
          }),
        }
      )

      // Handles unsuccessful product creation or update responses.
      if (!response.ok) {
        // Handles missing or expired authentication sessions.
        if (response.status === 401) {
          throw new Error(
            'Your session has expired. Please log in again.'
          )
        }

        // Handles requests rejected because of insufficient permissions.
        if (response.status === 403) {
          throw new Error(
            'Only producers can manage product listings.'
          )
        }

        // Attempts to retrieve detailed validation errors from the backend.
        const responseData = await response.json().catch(() => null)

        let message = isEditing
          ? 'Unable to update the product. Please try again.'
          : 'Unable to create the product. Please try again.'

        // Supports both individual error messages and arrays of messages.
        if (typeof responseData?.message === 'string') {
          message = responseData.message
        } else if (Array.isArray(responseData?.message)) {
          message = responseData.message.join(', ')
        }

        throw new Error(message)
      }

      // Retrieves the identifier required for subsequent image operations.
      const productId =
        savedId ?? ((await response.json()) as { id: string }).id

      // Preserves the identifier if an image operation fails
      // and the user needs to retry saving the product.
      setSavedId(productId)

      // Remove images marked for deletion.
      for (const imageId of removedIds) {
        // Sends an authenticated request to delete an existing image.
        const deleteResponse = await fetch(
          `${API_URL}/products/${productId}/images/${imageId}`,
          {
            method: 'DELETE',
            credentials: 'include',
          }
        )

        // Stops further processing if the image cannot be deleted.
        if (!deleteResponse.ok) {
          throw new Error(
            'Unable to remove an image. Please try again.'
          )
        }

        // Updates local image collections after successful deletion.
        // Completed deletions are removed from the pending operations.
        setExistingImages((previous) =>
          previous.filter((image) => image.id !== imageId)
        )

        setRemovedIds((previous) =>
          previous.filter((id) => id !== imageId)
        )
      }

      // Upload newly selected images.
      for (const image of selectedImages) {
        // Packages the selected file as multipart form data.
        const imageData = new FormData()
        imageData.append('image', image)

        // Uploads each image separately to the saved product listing.
        // The browser automatically generates the multipart content type.
        const uploadResponse = await fetch(
          `${API_URL}/products/${productId}/images`,
          {
            method: 'POST',
            credentials: 'include',
            body: imageData,
          }
        )

        // Retrieves an upload error message if the operation fails.
        if (!uploadResponse.ok) {
          const uploadError = await uploadResponse
            .json()
            .catch(() => null)

          throw new Error(
            typeof uploadError?.message === 'string'
              ? uploadError.message
              : `Failed to upload ${image.name}.`
          )
        }

        // Retrieves the metadata of the successfully uploaded image.
        const uploadedImage: ProductImage =
          await uploadResponse.json()

        // Adds the uploaded image to the existing image collection.
        setExistingImages((previous) => [
          ...previous,
          uploadedImage,
        ])

        // Removes the successfully uploaded file from pending uploads
        // so that it does not need to be uploaded again on retry.
        setSelectedImages((previous) =>
          previous.filter((file) => file !== image)
        )
      }

      // Notifies the parent component after all operations succeed.
      onProductCreated()
    } catch (error) {
      // Displays validation, server, or network-related errors.
      setError(
        error instanceof Error
          ? error.message
          : 'Unable to connect to the server.'
      )
    } finally {
      // Restores the submission controls after processing finishes.
      setIsSubmitting(false)
    }
  }

  return (
    <main className="my-products-page">
      <div className="my-products-container">

        {/* Navigates back to the producer's product management page. */}
        <button
          type="button"
          className="my-products-back"
          onClick={onBack}
          disabled={isSubmitting}
        >
          ← Back to My Products
        </button>

        {/* Displays a heading and description based on the form mode. */}
        <div className="my-products-header">
          <div>
            <span className="my-products-eyebrow">
              PRODUCER WORKSPACE / REKOLTA
            </span>

            <h1>
              {productToEdit ? 'Edit Product' : 'Add New Product'}
            </h1>

            <p>
              {productToEdit
                ? 'Update your product information for restaurant customers.'
                : 'Create a new agricultural product listing for restaurant customers.'}
            </p>
          </div>
        </div>

        {/* Shared form for creating and editing product listings. */}
        <form
          className="add-product-form"
          onSubmit={(event) => void handleSubmit(event)}
        >

          {/* Collects the basic descriptive information of the product. */}
          <div className="add-product-section">
            <h2>Product Information</h2>

            <div className="add-product-grid">
              <div className="add-product-field">
                <label htmlFor="product-name">
                  Product Name *
                </label>

                <input
                  id="product-name"
                  type="text"
                  maxLength={200}
                  placeholder="e.g. Fresh Tomatoes"
                  value={form.name}
                  onChange={(event) =>
                    updateField('name', event.target.value)
                  }
                  required
                />
              </div>

              {/* Allows the producer to select a predefined category. */}
              <div className="add-product-field">
                <label htmlFor="product-category">
                  Category *
                </label>

                <select
                  id="product-category"
                  value={form.categoryId}
                  onChange={(event) =>
                    updateField('categoryId', event.target.value)
                  }
                  required
                >
                  <option value="">Select a category</option>

                  {categories.map((category) => (
                    <option
                      key={category.id}
                      value={category.id}
                    >
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Collects an optional description of the agricultural product. */}
              <div className="add-product-field add-product-field--full">
                <label htmlFor="product-description">
                  Description (optional)
                </label>

                <textarea
                  id="product-description"
                  rows={4}
                  placeholder="Describe your product..."
                  value={form.description}
                  onChange={(event) =>
                    updateField('description', event.target.value)
                  }
                />
              </div>
            </div>
          </div>

          {/* Image management section for existing and pending images. */}
          <div className="add-product-section rk-image-manager">
            <h2>Product Images</h2>

            <p>Manage up to 5 product images.</p>

            {/* Displays the current image count and maximum capacity. */}
            <div className="rk-image-heading">
              <strong>Attached files</strong>
              <span>{totalImages} / 5 images</span>
            </div>

            {/* Displays an empty state when no images are attached. */}
            {totalImages === 0 && (
              <p>No images attached.</p>
            )}

            {/* Displays previously uploaded images that are not
                currently marked for deletion. */}
            {visibleImages.map((image, index) => (
              <div
                className="rk-image-file"
                key={image.id}
              >
                <span
                  className="rk-image-symbol"
                  aria-hidden="true"
                >
                  <svg
                    width="25"
                    height="25"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                    <path d="M14 2v6h6" />
                    <circle cx="9" cy="13" r="1.5" />
                    <path d="m6 19 4-4 3 3 3-3 2 2" />
                  </svg>
                </span>

                {/* Displays the file name and identifies the first
                    visible image as the cover image. */}
                <div className="rk-image-info">
                  <strong title={image.image_url}>
                    {getFileName(image.image_url)}
                  </strong>

                  <small>
                    Uploaded
                    {index === 0 ? ' - Cover image' : ''}
                  </small>
                </div>

                {/* Marks the existing image for removal on save. */}
                <button
                  type="button"
                  className="rk-image-remove"
                  aria-label={`Remove image ${getFileName(
                    image.image_url
                  )}`}
                  title="Remove image"
                  disabled={isSubmitting}
                  onClick={() =>
                    handleRemoveExistingImage(image.id)
                  }
                >
                  ×
                </button>
              </div>
            ))}

            {/* Displays newly selected files awaiting upload. */}
            {selectedImages.map((file, index) => (
              <div
                className="rk-image-file"
                key={`${file.name}-${index}`}
              >
                <span
                  className="rk-image-symbol"
                  aria-hidden="true"
                >
                  <svg
                    width="25"
                    height="25"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                    <path d="M14 2v6h6" />
                    <circle cx="9" cy="13" r="1.5" />
                    <path d="m6 19 4-4 3 3 3-3 2 2" />
                  </svg>
                </span>

                {/* Identifies the first pending image as the cover image
                    when no existing images remain visible. */}
                <div className="rk-image-info">
                  <strong title={file.name}>
                    {file.name}
                  </strong>

                  <small>
                    Ready to upload
                    {visibleImages.length === 0 && index === 0
                      ? ' - Cover image'
                      : ''}
                  </small>
                </div>

                {/* Removes the selected file before uploading it. */}
                <button
                  type="button"
                  className="rk-image-remove"
                  aria-label={`Remove ${file.name}`}
                  title="Remove image"
                  disabled={isSubmitting}
                  onClick={() =>
                    handleRemoveSelectedImage(index)
                  }
                >
                  ×
                </button>
              </div>
            ))}

            {/* Allows pending image deletions to be undone,
                provided that restoring them does not exceed the limit. */}
            {removedIds.length > 0 && (
              <p>
                {removedIds.length} image(s) marked for removal.{' '}

                <button
                  type="button"
                  className="rk-image-undo"
                  disabled={
                    isSubmitting ||
                    totalImages + removedIds.length > 5
                  }
                  onClick={() => setRemovedIds([])}
                >
                  Undo removal
                </button>
              </p>
            )}

            {/* Accepts multiple supported image files.
                Selection is disabled when no image slots remain
                or a submission is in progress. */}
            <input
              className="rk-image-input"
              id="product-images"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleImageSelection}
              disabled={isSubmitting || remainingSlots === 0}
            />

            {/* Provides a styled label for opening the file selector. */}
            <label
              className={`rk-image-upload${
                isSubmitting || remainingSlots === 0
                  ? ' rk-image-disabled'
                  : ''
              }`}
              htmlFor="product-images"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 16V3" />
                <path d="m7 8 5-5 5 5" />
                <path d="M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
              </svg>

              Upload Images
            </label>

            {/* Communicates file restrictions and remaining image capacity. */}
            <p>JPG, PNG or WebP - Max 5 MB per file.</p>

            <p>
              {remainingSlots}{' '}
              {remainingSlots === 1 ? 'image slot' : 'image slots'}{' '}
              available.
            </p>

            {/* Explains when pending image changes are processed. */}
            {productToEdit && (
              <p>Image changes are applied when you save.</p>
            )}
          </div>

          {/* Collects pricing, measurement unit, quantity, and quality. */}
          <div className="add-product-section">
            <h2>Pricing and Quantity</h2>

            <div className="add-product-grid">

              {/* Requires a positive price with increments of 0.01. */}
              <div className="add-product-field">
                <label htmlFor="product-price">
                  Price per Unit *
                </label>

                <input
                  id="product-price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="e.g. 3.50"
                  value={form.price}
                  onChange={(event) =>
                    updateField('price', event.target.value)
                  }
                  required
                />
              </div>

              {/* Defines the measurement unit used for price and quantity. */}
              <div className="add-product-field">
                <label htmlFor="product-unit">
                  Unit *
                </label>

                <select
                  id="product-unit"
                  value={form.unit}
                  onChange={(event) =>
                    updateField('unit', event.target.value)
                  }
                  required
                >
                  <option value="kg">Kilogram (kg)</option>
                  <option value="g">Gram (g)</option>
                  <option value="piece">Piece</option>
                  <option value="bunch">Bunch</option>
                  <option value="box">Box</option>
                  <option value="liter">Liter</option>
                </select>
              </div>

              {/* Collects the available stock quantity.
                  Zero is permitted to represent an out-of-stock product. */}
              <div className="add-product-field">
                <label htmlFor="product-quantity">
                  Available Quantity *
                </label>

                <input
                  id="product-quantity"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="e.g. 100"
                  value={form.availableQuantity}
                  onChange={(event) =>
                    updateField(
                      'availableQuantity',
                      event.target.value
                    )
                  }
                  required
                />
              </div>

              {/* Allows selection from the supported quality levels. */}
              <div className="add-product-field">
                <label htmlFor="product-quality">
                  Quality *
                </label>

                <select
                  id="product-quality"
                  value={form.quality}
                  onChange={(event) =>
                    updateField('quality', event.target.value)
                  }
                  required
                >
                  <option value="" disabled>
                    Select product quality
                  </option>

                  {qualityOptions.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  ))}
                </select>

                {/* Informs the producer when an existing quality value
                    is no longer among the supported quality levels. */}
                {productToEdit?.quality &&
                  !isValidQuality(productToEdit.quality) && (
                    <p>
                      Previous quality: {productToEdit.quality}.
                      Please select one of the standard quality levels.
                    </p>
                  )}
              </div>
            </div>
          </div>

          {/* Defines the period during which the product is available. */}
          <div className="add-product-section">
            <h2>Product Availability</h2>

            <p>
              Specify when your product will be available
              for restaurant customers.
            </p>

            <div className="add-product-grid">

              {/* Collects the starting date of product availability. */}
              <div className="add-product-field">
                <label htmlFor="product-available-from">
                  Available From *
                </label>

                <input
                  id="product-available-from"
                  type="date"
                  value={form.availableFrom}
                  onChange={(event) =>
                    updateField(
                      'availableFrom',
                      event.target.value
                    )
                  }
                  required
                />
              </div>

              {/* Collects the availability end date and prevents
                  selecting a date earlier than the chosen start date. */}
              <div className="add-product-field">
                <label htmlFor="product-available-until">
                  Available Until *
                </label>

                <input
                  id="product-available-until"
                  type="date"
                  min={form.availableFrom || undefined}
                  value={form.availableUntil}
                  onChange={(event) =>
                    updateField(
                      'availableUntil',
                      event.target.value
                    )
                  }
                  required
                />
              </div>
            </div>
          </div>

          {/* Displays validation errors and unsuccessful backend operations. */}
          {error && (
            <p className="my-products-error" role="alert">
              {error}
            </p>
          )}

          {/* Provides actions for leaving the form or saving the product. */}
          <div className="add-product-actions">
            <button
              type="button"
              className="add-product-cancel"
              onClick={onBack}
              disabled={isSubmitting}
            >
              Cancel
            </button>

            {/* Displays the appropriate action label based on the form mode
                and disables submission while processing is in progress. */}
            <button
              type="submit"
              className="my-products-add-button"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? productToEdit
                  ? 'Saving Changes...'
                  : 'Creating Product...'
                : productToEdit
                  ? 'Save Changes'
                  : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </main>
  )
}
