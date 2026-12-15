import { createContext, useContext, useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useNavigate } from 'react-router-dom'
import { api } from './auth/api'
import MechanicProfilePage from './mechanic/MechanicProfilePage'
import MechanicRequestsPage from './mechanic/MechanicRequestsPage'
import MyCarsPage from './cars/MyCarsPage'
import FindMechanicsPage from './client/FindMechanicsPage'
import RequestVisitPage from './client/RequestVisitPage'
import MyRequestsPage from './client/MyRequestsPage'
import MyReviewsPage from './reviews/MyReviewsPage'
import MechanicReviewsPage from './reviews/MechanicReviewsPage'
import './App.css'

const AuthContext = createContext(null)

function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sessionError, setSessionError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const token = sessionStorage.getItem('mernova-token')
    async function restoreSession() {
      try {
        if (token) {
          const data = await api('/auth/me', {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          })
          if (!controller.signal.aborted) setUser(data.user)
        }
      } catch (error) {
        if (controller.signal.aborted) return
        if (error.status === 401) sessionStorage.removeItem('mernova-token')
        else setSessionError('Could not check your session. Check the backend and reload this page.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    restoreSession()
    return () => controller.abort()
  }, [])

  function signIn(data) {
    sessionStorage.setItem('mernova-token', data.token)
    setUser(data.user)
  }

  function signOut() {
    sessionStorage.removeItem('mernova-token')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, sessionError, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

function Header() {
  const { user, signOut } = useContext(AuthContext)
  return (
    <header className="site-header">
      <Link className="brand" to="/">Mernova</Link>
      <nav aria-label="Account">
        {user ? <>
          <span>{user.name}</span>
          <Link to={`/${user.role}`}>My home</Link>
          <button className="secondary" onClick={signOut}>Log out</button>
        </> : <>
          <Link to="/login">Log in</Link>
          <Link className="button" to="/register">Create account</Link>
        </>}
      </nav>
    </header>
  )
}

function Landing() {
  return (
    <main className="landing">
      <h1 id="project-name">Mernova</h1>
      <p>Car care at your doorstep.</p>
      <p>Connect with local mechanics and request a home visit.</p>
      <Link className="button" to="/register">Get started</Link>
    </main>
  )
}

function AuthForm({ register = false }) {
  const { user, signIn } = useContext(AuthContext)
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to={`/${user.role}`} replace />

  async function submit(event) {
    event.preventDefault()
    setError('')
    const values = Object.fromEntries(new FormData(event.currentTarget))
    if (new TextEncoder().encode(values.password).length > 72) {
      setError('Password must be at most 72 UTF-8 bytes. Use a shorter password.')
      return
    }
    setBusy(true)
    try {
      const data = await api(register ? '/auth/register' : '/auth/login', {
        method: 'POST', body: JSON.stringify(values),
      })
      signIn(data)
      navigate(`/${data.user.role}`, { replace: true })
    } catch (error) {
      setError(error.status ? error.message : 'Could not connect. Check the backend and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-card">
      <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
      <form onSubmit={submit}>
        <fieldset disabled={busy}>
          {register && <label>Full name<input name="name" autoComplete="name" required /></label>}
          <label>Email<input name="email" type="email" autoComplete="email" required /></label>
          <label>Password<input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} required /></label>
          {register && <>
            <label>Phone<input name="phone" type="tel" autoComplete="tel" required /></label>
            <label>Account type
              <select name="role" defaultValue="" required>
                <option value="" disabled>Choose your account type</option>
                <option value="client">Client</option>
                <option value="mechanic">Mechanic</option>
              </select>
            </label>
          </>}
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit">{busy ? 'Please wait…' : register ? 'Create account' : 'Log in'}</button>
        </fieldset>
      </form>
      <p>{register ? 'Already have an account?' : 'New to Mernova?'}{' '}
        <Link to={register ? '/login' : '/register'}>{register ? 'Log in' : 'Create account'}</Link>
      </p>
    </main>
  )
}

function ProtectedHome({ role }) {
  const { user } = useContext(AuthContext)
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role) return <Navigate to={`/${user.role}`} replace />
  return (
    <main className="auth-card">
      <h1>{role === 'client' ? 'Client home' : 'Mechanic home'}</h1>
      <p>Welcome, {user.name}.</p>
      <p>You are logged in as a {role}.</p>
      {role === 'mechanic' && <Link className="button" to="/mechanic/profile">My profile</Link>}
      {role === 'mechanic' && <Link className="button" to="/mechanic/requests">Service requests</Link>}
      {role === 'client' && <Link className="button" to="/client/mechanics">Find a mechanic</Link>}
      {role === 'client' && <Link className="button" to="/client/cars">My cars</Link>}
      {role === 'mechanic' && <> <Link className="button secondary" to="/mechanic/reviews">My reviews</Link></>}
      {role === 'client' && <Link className="button" to="/client/reviews">Rate your mechanics</Link>}
{role === 'client' && <Link className="button" to="/client/requests">My requests</Link>}
    </main>
  )
}

// Use case 2: only a logged-in mechanic can open their profile page.
function MechanicProfileRoute() {
  const { user } = useContext(AuthContext)
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'mechanic') return <Navigate to={`/${user.role}`} replace />
  return <MechanicProfilePage user={user} />
}

// Use case 4: only a logged-in client can search for mechanics.
function FindMechanicsRoute() {
  const { user } = useContext(AuthContext)
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'client') return <Navigate to={`/${user.role}`} replace />
  return <FindMechanicsPage />
}

// Use case 6: only a logged-in user with the right role can open the review pages.
function RoleRoute({ role, children }) {
  const { user } = useContext(AuthContext)
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) return <Navigate to={`/${user.role}`} replace />
  return children
}

function OwnReviewsRoute() {
  const { user } = useContext(AuthContext)
  return <RoleRoute role="mechanic"><MechanicReviewsPage mechanicId={user?.id} /></RoleRoute>
}

function SessionGate() {
  const { loading, sessionError } = useContext(AuthContext)
  if (loading) return <main className="auth-card" role="status">Checking your session…</main>
  if (sessionError) return <main className="auth-card" role="alert">{sessionError}</main>
  return <Outlet />
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Header />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route element={<SessionGate />}>
            <Route path="/register" element={<AuthForm key="register" register />} />
            <Route path="/login" element={<AuthForm key="login" />} />
            <Route path="/client/cars" element={<RoleRoute role="client"><MyCarsPage /></RoleRoute>} />
            <Route path="/client" element={<ProtectedHome role="client" />} />
            <Route path="/mechanic" element={<ProtectedHome role="mechanic" />} />
            <Route path="/mechanic/profile" element={<MechanicProfileRoute />} />
            <Route path="/mechanic/requests" element={<RoleRoute role="mechanic"><MechanicRequestsPage /></RoleRoute>} />
            <Route path="/client/mechanics" element={<FindMechanicsRoute />} />
<Route path="/client/request" element={<RoleRoute role="client"><RequestVisitPage /></RoleRoute>} />
<Route path="/client/requests" element={<RoleRoute role="client"><MyRequestsPage /></RoleRoute>} />
            <Route path="/mechanic/reviews" element={<OwnReviewsRoute />} />
            <Route path="/client/reviews" element={<RoleRoute role="client"><MyReviewsPage /></RoleRoute>} />
            <Route path="/mechanics/:mechanicId/reviews" element={<RoleRoute><MechanicReviewsPage /></RoleRoute>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
