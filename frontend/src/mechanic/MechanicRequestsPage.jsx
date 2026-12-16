import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../auth/api'

const STATUS_LABELS = {
  pending: 'Pending response',
  accepted: 'Accepted',
  rejected: 'Declined',
  on_the_way: 'On the way',
  completed: 'Completed',
  cancelled: 'Cancelled by client',
}

function authHeaders() {
  return { Authorization: `Bearer ${sessionStorage.getItem('mernova-token')}` }
}

function MechanicRequestsPage() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyIds, setBusyIds] = useState([])
  const [notes, setNotes] = useState({})

  useEffect(() => {
    const controller = new AbortController()
    async function loadRequests() {
      try {
        const data = await api('/requests/mechanic/mine', {
          headers: authHeaders(),
          signal: controller.signal,
        })
        setRequests(data.requests)
      } catch (err) {
        if (controller.signal.aborted) return
        setError(err.status ? err.message : 'Could not connect. Check the backend and try again.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadRequests()
    return () => controller.abort()
  }, [])

  async function updateRequest(id, path, body) {
    setError('')
    setBusyIds((ids) => [...ids, id])
    try {
      const data = await api(`/requests/${id}/${path}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({
          ...body,
          ...(notes[id]?.trim() ? { mechanicNote: notes[id].trim() } : {}),
        }),
      })
      setRequests((current) => current.map((request) => (
        request._id === id
          ? {
              ...request,
              status: data.request.status,
              mechanicNote: data.request.mechanicNote,
              updatedAt: data.request.updatedAt,
            }
          : request
      )))
      setNotes((current) => ({ ...current, [id]: '' }))
    } catch (err) {
      setError(err.status ? err.message : 'Could not connect. Check the backend and try again.')
    } finally {
      setBusyIds((ids) => ids.filter((pendingId) => pendingId !== id))
    }
  }

  return (
    <main className="auth-card mechanic-requests">
      <h1>Service requests</h1>
      <p>Review visit requests from clients and choose whether to accept or decline each one.</p>
      {loading && <p role="status">Loading service requests…</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!loading && !error && requests.length === 0 && (
        <p>You have no service requests yet. New client requests will appear here.</p>
      )}

      <div className="request-list">
        {requests.map((request) => (
          <article className="service-request" key={request._id}>
            <div className="request-heading">
              <div>
                <h2>{request.service}</h2>
                <p className="muted">Requested by {request.client?.name ?? 'Client'}</p>
              </div>
              <span className={`request-status status-${request.status}`}>
                {STATUS_LABELS[request.status] ?? request.status}
              </span>
            </div>
            {request.client?.phone && <p><strong>Phone:</strong> {request.client.phone}</p>}
            <p><strong>Car:</strong> {request.vehicle
              ? `${request.vehicle.year ? `${request.vehicle.year} ` : ''}${request.vehicle.brand} ${request.vehicle.carModel}${request.vehicle.plateNumber ? ` (${request.vehicle.plateNumber})` : ''}`
              : 'Car details unavailable'}</p>
            <p><strong>When:</strong> {new Date(request.preferredDate).toLocaleString()}</p>
            <p><strong>Where:</strong> {request.address}, {request.area}</p>
            <p><strong>Problem:</strong> {request.problemDescription}</p>
            {['pending', 'accepted', 'on_the_way'].includes(request.status) && (
              <label>
                Note for the client (optional)
                <textarea
                  maxLength={500}
                  rows={2}
                  value={notes[request._id] ?? ''}
                  onChange={(event) => setNotes((current) => ({ ...current, [request._id]: event.target.value }))}
                  disabled={busyIds.includes(request._id)}
                />
              </label>
            )}
            {request.mechanicNote && <p><strong>Your note:</strong> {request.mechanicNote}</p>}
            {request.status === 'pending' && (
              <div className="actions request-actions">
                <button
                  disabled={busyIds.includes(request._id)}
                  onClick={() => updateRequest(request._id, 'respond', { decision: 'accepted' })}
                >
                  {busyIds.includes(request._id) ? 'Saving…' : 'Accept request'}
                </button>
                <button
                  className="secondary danger"
                  disabled={busyIds.includes(request._id)}
                  onClick={() => updateRequest(request._id, 'respond', { decision: 'rejected' })}
                >
                  Decline request
                </button>
              </div>
            )}
            {request.status === 'accepted' && (
              <div className="actions request-actions">
                <button
                  disabled={busyIds.includes(request._id)}
                  onClick={() => updateRequest(request._id, 'status', { status: 'on_the_way' })}
                >
                  {busyIds.includes(request._id) ? 'Saving…' : 'Mark on the way'}
                </button>
              </div>
            )}
            {request.status === 'on_the_way' && (
              <div className="actions request-actions">
                <button
                  disabled={busyIds.includes(request._id)}
                  onClick={() => updateRequest(request._id, 'status', { status: 'completed' })}
                >
                  {busyIds.includes(request._id) ? 'Saving…' : 'Mark completed'}
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
      <p><Link to="/mechanic">Back to mechanic home</Link></p>
    </main>
  )
}

export default MechanicRequestsPage
