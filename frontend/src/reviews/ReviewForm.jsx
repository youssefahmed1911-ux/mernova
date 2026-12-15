import { useState } from 'react'

// The 1–5 star rating and comment form, used to write a new review or edit one.
function ReviewForm({ initial, busy, onSubmit, onCancel }) {
  const [rating, setRating] = useState(initial?.rating || 0)
  const [comment, setComment] = useState(initial?.comment || '')
  const [error, setError] = useState('')

  function submit(event) {
    event.preventDefault()
    if (rating < 1) {
      setError('Choose a rating from 1 to 5 stars.')
      return
    }
    setError('')
    onSubmit({ rating, comment })
  }

  return (
    <form onSubmit={submit} className="review-form">
      <fieldset disabled={busy}>
        <fieldset className="star-picker">
          <legend>Your rating</legend>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} title={`${n} star${n > 1 ? 's' : ''}`}>
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} />
              <span aria-hidden="true" className={n <= rating ? 'star on' : 'star'}>★</span>
              <span className="visually-hidden">{n} star{n > 1 ? 's' : ''}</span>
            </label>
          ))}
        </fieldset>
        <label>Comment (optional)
          <textarea rows="3" maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit">{busy ? 'Saving…' : initial ? 'Save changes' : 'Submit review'}</button>
        {onCancel && <button type="button" className="secondary" onClick={onCancel}>Cancel</button>}
      </fieldset>
    </form>
  )
}

export default ReviewForm
