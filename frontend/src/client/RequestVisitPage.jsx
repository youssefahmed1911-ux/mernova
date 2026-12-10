import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../auth/api'

function authHeaders() {
  return { Authorization: `Bearer ${sessionStorage.getItem('mernova-token')}` }
}

function RequestVisitPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const mechanic = location.state?.mechanic
  const [cars, setCars] = useState([])
  const [loadingCars, setLoadingCars] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    async function loadCars() {
      try {
        const data = await api('/cars', { headers: authHeaders(), signal: controller.signal })
        setCars(Array.isArray(data) ? data : [])
      } catch (err) {
        if (controller.signal.aborted) return
        setError(err.status ? err.message : 'Could not load your cars. Check the backend and try again.')
      } finally {
        if (!controller.signal.aborted) setLoadingCars(false)
      }
    }
    loadCars()
    return () => controller.abort()
  }, [])

  // The form needs the mechanic picked on the "Find a mechanic" page.
  if (!mechanic) return <Navigate to="/client/mechanics" replace />

  async function submit(event) {
    event.preventDefault()
    setError('')
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    try {
      await api('/requests', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          mechanicId: mechanic.user._id,
          vehicleId: values.vehicleId,
          service: values.service,
          problemDescription: values.problemDescription,
          address: values.address,
          area: values.area,
          preferredDate: new Date(values.preferredDate).toISOString(),
        }),
      })
      navigate('/client/requests', { replace: true })
    } catch (err) {
      setError(err.status ? err.message : 'Could not connect. Check the backend and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-card">
      <h1>Request a home visit</h1>
      <p>Mechanic: {mechanic.user.name} · {mechanic.hourlyRate} EGP per hour</p>

      {loadingCars && <p role="status">Loading your cars…</p>}
      {!loadingCars && cars.length === 0 && (
        <p role="alert">You have no cars yet. Add a car first, then come back to request a visit.</p>
      )}

      {!loadingCars && cars.length > 0 && (
        <form onSubmit={submit}>
          <fieldset disabled={busy}>
            <label>Your car
              <select name="vehicleId" defaultValue="" required>
                <option value="" disabled>Choose a car</option>
                {cars.map((c) => (
                  <option key={c._id} value={c._id}>{c.brand} {c.carModel} ({c.plateNumber})</option>
                ))}
              </select>
            </label>
            <label>Service
              <select name="service" defaultValue="" required>
                <option value="" disabled>Choose a service</option>
                {mechanic.services.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label>Area
              <select name="area" defaultValue="" required>
                <option value="" disabled>Choose your area</option>
                {mechanic.serviceAreas.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </label>
            <label>Address
              <input name="address" maxLength={200} required />
            </label>
            <label>What is the problem?
              <textarea name="problemDescription" maxLength={1000} rows={4} required />
            </label>
            <label>Preferred date and time
              <input name="preferredDate" type="datetime-local" required />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <button type="submit">{busy ? 'Sending…' : 'Send request'}</button>
          </fieldset>
        </form>
      )}

      {error && cars.length === 0 && !loadingCars && <p className="error" role="alert">{error}</p>}
      <p><Link to="/client/mechanics">Back to mechanics</Link></p>
    </main>
  )
}

export default RequestVisitPage