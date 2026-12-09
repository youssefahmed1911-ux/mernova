import { api } from '../auth/api'

// Sends a request to the reviews API with the logged-in user's token.
export function reviewsApi(path, options = {}) {
  const token = sessionStorage.getItem('mernova-token')
  return api(`/reviews${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}` },
  })
}

// "★★★★☆" for a rating of 4.
export function stars(rating) {
  const full = Math.round(rating)
  return '★'.repeat(full) + '☆'.repeat(5 - full)
}
