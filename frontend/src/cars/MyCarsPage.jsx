import { useEffect, useState } from 'react'
import { api } from '../auth/api'

const empty = { brand: '', carModel: '', year: '', plateNumber: '', color: '' }

function authHeaders() {
  return { Authorization: `Bearer ${sessionStorage.getItem('mernova-token')}` }
}

export default function MyCarsPage() {
  const [cars, setCars] = useState([])
  const [form, setForm] = useState(empty)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function loadCars() {
      try {
        const data = await api('/cars', { headers: authHeaders(), signal })
        if (signal.aborted) return
        setCars(data)
        setError('')
      } catch (err) {
        if (!signal.aborted) setError(err.message)
      } finally {
        if (!signal.aborted) setLoading(false)
      }
    }
    loadCars()
    return () => controller.abort()
  }, [revision])

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      const body = JSON.stringify({ ...form, year: Number(form.year) })
      if (editingId) {
        await api(`/cars/${editingId}`, { method: 'PUT', body, headers: authHeaders() })
      } else {
        await api('/cars', { method: 'POST', body, headers: authHeaders() })
      }
      setForm(empty)
      setEditingId(null)
      setRevision((value) => value + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  function startEdit(car) {
    setEditingId(car._id)
    setForm({
      brand: car.brand,
      carModel: car.carModel,
      year: car.year,
      plateNumber: car.plateNumber,
      color: car.color || '',
    })
    window.scrollTo(0, 0)
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this car?')) return
    try {
      await api(`/cars/${id}`, { method: 'DELETE', headers: authHeaders() })
      setRevision((value) => value + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  const box = { padding: 8, fontSize: 16 }

  return (
    <div style={{ maxWidth: 700, margin: '30px auto', padding: 16 }}>
      <h1>My Cars</h1>
      {error && <p style={{ color: 'red' }}>{error}</p>}

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 10, marginBottom: 30 }}>
        <h3>{editingId ? 'Edit car' : 'Add a car'}</h3>
        <input style={box} name="brand" placeholder="Make (e.g. Toyota)" value={form.brand} onChange={handleChange} required />
        <input style={box} name="carModel" placeholder="Model (e.g. Corolla)" value={form.carModel} onChange={handleChange} required />
        <input style={box} name="year" type="number" min="1950" max="2100" placeholder="Year" value={form.year} onChange={handleChange} required />
        <input style={box} name="plateNumber" placeholder="Plate number" value={form.plateNumber} onChange={handleChange} required />
        <input style={box} name="color" placeholder="Colour" value={form.color} onChange={handleChange} />
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="submit">{editingId ? 'Save changes' : 'Add car'}</button>
          {editingId && (
            <button type="button" onClick={() => { setEditingId(null); setForm(empty) }}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <h3>Saved cars</h3>
      {loading && <p>Loading...</p>}
      {!loading && cars.length === 0 && !error && <p>You have no cars yet.</p>}
      {cars.map((car) => (
        <div key={car._id} style={{ border: '1px solid #888', borderRadius: 8, padding: 12, marginBottom: 10 }}>
          <strong>{car.brand} {car.carModel}</strong> ({car.year})
          <div>Plate: {car.plateNumber}</div>
          <div>Colour: {car.color || '-'}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button onClick={() => startEdit(car)}>Edit</button>
            <button onClick={() => handleDelete(car._id)}>Delete</button>
          </div>
        </div>
      ))}
    </div>
  )
}