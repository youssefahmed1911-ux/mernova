import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../auth/api'

function authHeaders() {
  return { Authorization: `Bearer ${sessionStorage.getItem('mernova-token')}` }
}

const STATUS_LABELS = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  on_the_way: 'On the way',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

function MyRequestsPage() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancellingIds, setCancellingIds] = useState([])

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const data = await api('/requests/mine', { headers: authHeaders(), signal: controller.signal })
        setRequests(data.requests)
      } catch (err) {
        if (controller.signal.aborted) return
        setError(err.status ? err.message : 'Could not connect. Check the backend and try again.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [])

  async function cancel(id) {
    setError('')
    setCancellingIds((ids) => [...ids, id])
    try {
      const data = await api(`/requests/${id}/cancel`, { method: 'PATCH', headers: authHeaders() })
      setRequests((current) => current.map((r) => (r._id === id ? { ...r, status: data.request.status, updatedAt: data.request.updatedAt } : r)))
    } catch (err) {
      setError(err.status ? err.message : 'Could not connect. Check the backend and try again.')
    } finally {
      setCancellingIds((ids) => ids.filter((pendingId) => pendingId !== id))
    }
  }

  return (
    <main className="auth-card">
      <h1>My requests</h1>
      {loading && <p role="status">Loading your requests…</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!loading && !error && requests.length === 0 && <p>You have no requests yet.</p>}

      {requests.map((r) => (
        <section key={r._id}>
          <h2>{r.service} with {r.mechanic?.name ?? 'a mechanic'}</h2>
          <p>Status: <strong className={`request-status status-${r.status}`}>{STATUS_LABELS[r.status] ?? r.status}</strong></p>
          <p>Car: {r.vehicle ? `${r.vehicle.brand} ${r.vehicle.carModel} (${r.vehicle.plateNumber})` : 'Car removed'}</p>
          <p>When: {new Date(r.preferredDate).toLocaleString()}</p>
          <p>Where: {r.address} ({r.area})</p>
          <p>Problem: {r.problemDescription}</p>
          {r.mechanicNote && <p>Mechanic's note: {r.mechanicNote}</p>}
          <p className="muted">Last updated: {new Date(r.updatedAt).toLocaleString()}</p>
          {r.status === 'pending' && (
            <button className="secondary" disabled={cancellingIds.includes(r._id)} onClick={() => cancel(r._id)}>
              {cancellingIds.includes(r._id) ? 'Cancelling…' : 'Cancel request'}
            </button>
          )}
        </section>
      ))}
      <p><Link to="/client/mechanics">Find a mechanic</Link></p>
    </main>
  )
}

export default MyRequestsPage