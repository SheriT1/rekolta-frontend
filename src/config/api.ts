export const API_URL = `${window.location.origin}/api`

export function resolveImageUrl(path: string): string {
  if (!path) return ''

  if (/^https?:\/\//i.test(path)) {
    return path
  }

  return `${API_URL}/${path.replace(/^\/+/, '')}`
}