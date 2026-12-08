import { useEffect, useState } from 'react'
import { api } from '../auth/api'
import { SERVICES, AREAS } from './options'

// Sends a request to the mechanic profile API with the logged-in user's token.
function profileApi(path, options = {}) {
  const token = sessionStorage.getItem('mernova-token')
  return api(`/mechanic-profile${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}` },
  })
}

// Use case 2: a mechanic creates their profile, edits it, and switches their availability on or off.
function MechanicProfilePage({ user }) {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Load the profile once when the page opens. It is null if the mechanic has not created one yet.
  useEffect(() => {
    profileApi('/me')
      .then((data) => setProfile(data.profile))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  // Create (POST) or edit (PUT) the profile from the form.
  async function saveProfile(event) {
    event.preventDefault()
    setError('')
    const form = new FormData(event.currentTarget)
    const body = {
      bio: form.get('bio'),
      services: form.getAll('services'),
      serviceAreas: form.getAll('serviceAreas'),
      hourlyRate: Number(form.get('hourlyRate')),
      yearsOfExperience: Number(form.get('yearsOfExperience')),
    }
    if (body.services.length === 0 || body.serviceAreas.length === 0) {
      setError('Choose at least one service and one area.')
      return
    }
    setBusy(true)
    try {
      const data = profile
        ? await profileApi('/me', { method: 'PUT', body: JSON.stringify(body) })
        : await profileApi('', { method: 'POST', body: JSON.stringify(body) })
      setProfile(data.profile)
      setEditing(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // Switch availability (PATCH) to the opposite of what it is now.
  async function toggleAvailability() {
    setError('')
    setBusy(true)
    try {
      const data = await profileApi('/me/availability', {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable: !profile.isAvailable }),
      })
      setProfile(data.profile)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <main className="auth-card" role="status">Loading your profile…</main>

  // No profile yet, or the mechanic clicked "Edit profile": show the form.
  if (!profile || editing) {
    return (
      <main className="auth-card profile-card">
        <h1>{profile ? 'Edit your profile' : 'Create your profile'}</h1>
        <p>This is what clients see when they look for a mechanic.</p>
        <form onSubmit={saveProfile} onChange={() => setError('')}>
          <fieldset disabled={busy}>
            <fieldset className="choices">
              <legend>Services you offer</legend>
              {SERVICES.map((service) => (
                <label key={service}>
                  <input type="checkbox" name="services" value={service}
                    defaultChecked={profile?.services.includes(service)} />
                  {service}
                </label>
              ))}
            </fieldset>
            <fieldset className="choices">
              <legend>Areas you serve</legend>
              {AREAS.map((area) => (
                <label key={area}>
                  <input type="checkbox" name="serviceAreas" value={area}
                    defaultChecked={profile?.serviceAreas.includes(area)} />
                  {area}
                </label>
              ))}
            </fieldset>
            <label>Hourly rate (EGP)
              <input name="hourlyRate" type="number" min="0" step="any" required defaultValue={profile?.hourlyRate} />
            </label>
            <label>Years of experience
              <input name="yearsOfExperience" type="number" min="0" step="1" required defaultValue={profile?.yearsOfExperience} />
            </label>
            <label>Short bio (optional)
              <textarea name="bio" rows="3" maxLength="500" defaultValue={profile?.bio}
                placeholder="For example: 10 years fixing Hyundai and Kia cars." />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <button type="submit">{busy ? 'Saving…' : profile ? 'Save changes' : 'Create profile'}</button>
            {profile && (
              <button type="button" className="secondary" onClick={() => { setEditing(false); setError('') }}>
                Cancel
              </button>
            )}
          </fieldset>
        </form>
      </main>
    )
  }

  // The profile exists: show it the way clients will see it.
  return (
    <main className="auth-card profile-card">
      <h1>{user.name}</h1>
      <p className={profile.isAvailable ? 'status available' : 'status unavailable'}>
        {profile.isAvailable ? 'Available for jobs' : 'Not available right now'}
      </p>
      <button type="button" className="secondary" onClick={toggleAvailability} disabled={busy}>
        {profile.isAvailable ? 'Set as unavailable' : 'Set as available'}
      </button>

      <dl className="profile-details">
        <dt>Services</dt>
        <dd>{profile.services.join(', ')}</dd>
        <dt>Areas</dt>
        <dd>{profile.serviceAreas.join(', ')}</dd>
        <dt>Hourly rate</dt>
        <dd>{profile.hourlyRate} EGP</dd>
        <dt>Experience</dt>
        <dd>{profile.yearsOfExperience} {profile.yearsOfExperience === 1 ? 'year' : 'years'}</dd>
        <dt>Rating</dt>
        <dd>{profile.reviewCount === 0 ? 'No reviews yet' : `${profile.averageRating.toFixed(1)} / 5 (${profile.reviewCount} reviews)`}</dd>
        {profile.bio && <>
          <dt>About</dt>
          <dd>{profile.bio}</dd>
        </>}
      </dl>

      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" onClick={() => setEditing(true)}>Edit profile</button>
    </main>
  )
}

export default MechanicProfilePage
