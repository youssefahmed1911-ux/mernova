import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ReviewForm from './ReviewForm'
import { reviewsApi, stars } from './reviewsApi'

// Use case 6: after a job is completed, the client rates the mechanic from 1 to 5 with a comment,
// and can edit or delete their own review.
function MyReviewsPage() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openJob, setOpenJob] = useState(null) // the job whose form is open
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    reviewsApi('/my-jobs')
      .then((data) => setJobs(data.jobs))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  function setJobReview(jobId, review) {
    setJobs((list) => list.map((job) => (job.id === jobId ? { ...job, review } : job)))
  }

  async function save(job, values) {
    setError('')
    setBusy(true)
    try {
      const data = job.review
        ? await reviewsApi(`/${job.review._id}`, { method: 'PUT', body: JSON.stringify(values) })
        : await reviewsApi('', { method: 'POST', body: JSON.stringify({ ...values, requestId: job.id }) })
      setJobReview(job.id, data.review)
      setOpenJob(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function remove(job) {
    if (!window.confirm('Delete your review? This cannot be undone.')) return
    setError('')
    setBusy(true)
    try {
      await reviewsApi(`/${job.review._id}`, { method: 'DELETE' })
      setJobReview(job.id, null)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <main className="auth-card" role="status">Loading your completed jobs…</main>

  return (
    <main className="auth-card reviews-card">
      <h1>Rate your mechanics</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {jobs.length === 0 && <p>You have no completed jobs yet. Once a mechanic completes a visit, you can review it here.</p>}
      <ul className="review-list">
        {jobs.map((job) => (
          <li key={job.id} className="review-item">
            <h2>{job.service} — {job.mechanic ? job.mechanic.name : 'Mechanic'}</h2>
            <p className="muted">
              {job.area} · completed {new Date(job.completedAt).toLocaleDateString()}
              {job.mechanic && <> · <Link to={`/mechanics/${job.mechanic.id}/reviews`}>See their reviews</Link></>}
            </p>

            {openJob === job.id ? (
              <ReviewForm initial={job.review} busy={busy} onSubmit={(values) => save(job, values)} onCancel={() => setOpenJob(null)} />
            ) : job.review ? (
              <>
                <p><span className="stars" aria-label={`${job.review.rating} out of 5 stars`}>{stars(job.review.rating)}</span></p>
                {job.review.comment && <p>{job.review.comment}</p>}
                <div className="actions">
                  <button className="secondary" disabled={busy} onClick={() => setOpenJob(job.id)}>Edit review</button>
                  <button className="secondary danger" disabled={busy} onClick={() => remove(job)}>Delete review</button>
                </div>
              </>
            ) : (
              <button disabled={busy} onClick={() => setOpenJob(job.id)}>Write a review</button>
            )}
          </li>
        ))}
      </ul>
    </main>
  )
}

export default MyReviewsPage
