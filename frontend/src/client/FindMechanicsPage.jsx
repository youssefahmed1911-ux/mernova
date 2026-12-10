import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../auth/api'
import { AREAS, SERVICES } from '../mechanic/options'

function FindMechanicsPage() {
  const [area, setArea] = useState('')
  const [service, setService] = useState('')
  const [mechanics, setMechanics] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams()
    if (area) params.set('area', area)
    if (service) params.set('service', service)
    const query = params.toString()

    async function load() {
      setLoading(true)
      setError('')
      try {
        const data = await api(`/mechanics${query ? `?${query}` : ''}`, {
          headers: { Authorization: `Bearer ${sessionStorage.getItem('mernova-token')}` },
          signal: controller.signal,
        })
        setMechanics(data.mechanics)
      } catch (err) {
        if (controller.signal.aborted) return
        setError(err.status ? err.message : 'Could not connect. Check the backend and try again.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [area, service])

  return (
    <main className="auth-card">
      <h1>Find a mechanic</h1>
      <label>Area
        <select value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="">Any area</option>
          {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </label>
      <label>Service
        <select value={service} onChange={(e) => setService(e.target.value)}>
          <option value="">Any service</option>
          {SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>

      {loading && <p role="status">Loading mechanics…</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!loading && !error && mechanics.length === 0 && <p>No mechanics match your search.</p>}

      {mechanics.map((m) => (
        <section key={m._id}>
          <h2>{m.user.name}</h2>
          <p>{m.hourlyRate} EGP per hour · {m.yearsOfExperience} years of experience</p>
          <p>Rating: {m.reviewCount > 0 ? `${m.averageRating.toFixed(1)} (${m.reviewCount} reviews)` : 'No reviews yet'}</p>
          <p>Services: {m.services.join(', ')}</p>
          <p>Areas: {m.serviceAreas.join(', ')}</p>
          {m.bio && <p>{m.bio}</p>}
                    <Link className="button" to="/client/request" state={{ mechanic: m }}>Request a visit</Link>
        </section>
      ))}
    </main>
  )
}

export default FindMechanicsPage