import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { reviewsApi, stars } from './reviewsApi'

// Use case 6: a mechanic's reviews with their average rating.
// Clients open it from a mechanic's profile; mechanics see their own at /mechanic/reviews.
function MechanicReviewsPage({ mechanicId: ownId }) {
  const params = useParams()
  const mechanicId = ownId || params.mechanicId
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    reviewsApi(`/mechanic/${mechanicId}`)
      .then(setData)
      .catch((err) => setError(err.message))
  }, [mechanicId])

  if (error) return <main className="auth-card" role="alert">{ownId && error === 'Mechanic not found.' ? 'Create your profile first to start collecting reviews.' : error}</main>
  if (!data) return <main className="auth-card" role="status">Loading reviews…</main>

  const { mechanic, reviews } = data
  return (
    <main className="auth-card reviews-card">
      <h1>{ownId ? 'My reviews' : `Reviews for ${mechanic.name}`}</h1>
      <p className="rating-summary">
        <span className="stars" aria-hidden="true">{stars(mechanic.averageRating)}</span>{' '}
        <strong>{mechanic.reviewCount ? mechanic.averageRating.toFixed(1) : '—'}</strong> out of 5
        {' '}({mechanic.reviewCount} review{mechanic.reviewCount === 1 ? '' : 's'})
      </p>
      {reviews.length === 0 && <p>No reviews yet.</p>}
      <ul className="review-list">
        {reviews.map((r) => (
          <li key={r.id} className="review-item">
            <p>
              <span className="stars" aria-label={`${r.rating} out of 5 stars`}>{stars(r.rating)}</span>{' '}
              <strong>{r.clientName}</strong>{' '}
              <span className="muted">· {new Date(r.createdAt).toLocaleDateString()}{r.updatedAt !== r.createdAt && ' (edited)'}</span>
            </p>
            {r.comment && <p>{r.comment}</p>}
          </li>
        ))}
      </ul>
    </main>
  )
}

export default MechanicReviewsPage
