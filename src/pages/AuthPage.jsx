import { useState } from 'react'
import { useAuth } from '../context/useAuth.js'
import { supabase } from '../lib/supabase.js'
import '../styles/auth.css'

function AuthPage() {
  const { configured, authError } = useAuth()
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [hospitalName, setHospitalName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (!supabase) throw new Error('Supabase is not configured for this deployment.')
      if (mode === 'signup') {
        const { data, error: signupError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { hospital_name: hospitalName.trim() } },
        })
        if (signupError) throw signupError
        if (!data.session) {
          setMessage('Account created. Check your email to confirm the address, then sign in.')
        } else {
          setMessage('Account created. Loading your hospital workspace…')
        }
      } else {
        const { error: signinError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (signinError) throw signinError
      }
    } catch (authError) {
      console.error('Unable to complete Supabase authentication.', authError)
      setError(authError.message || 'Sign-in could not be completed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const toggleMode = () => {
    setMode((current) => current === 'signin' ? 'signup' : 'signin')
    setError('')
    setMessage('')
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-brand-mark" aria-hidden="true">+</div>
        <p className="eyebrow">FIXLY HOSPITAL MANAGEMENT</p>
        <h1 id="auth-title">{mode === 'signup' ? 'Create your hospital account' : 'Sign in to your hospital'}</h1>
        <p className="auth-description">Your hospital workspace is private to your account.</p>
        {!configured && <div className="auth-message error" role="alert">Supabase is not configured. Add the project URL and publishable key as Vite environment variables, then rebuild the app.</div>}
        {authError && <div className="auth-message error" role="alert">{authError}</div>}
        {error && <div className="auth-message error" role="alert">{error}</div>}
        {message && !error && <div className="auth-message" role="status">{message}</div>}
        <form className="auth-form" onSubmit={submit}>
          {mode === 'signup' && <label>Hospital name<input value={hospitalName} onChange={(event) => setHospitalName(event.target.value)} maxLength="120" autoComplete="organization" required /></label>}
          <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength="254" autoComplete="email" required /></label>
          <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength="8" maxLength="128" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required /></label>
          {mode === 'signup' && <p className="auth-note">Use at least 8 characters. Your hospital workspace is created when you sign up.</p>}
          <button className="primary-button auth-submit" type="submit" disabled={!configured || busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}</button>
        </form>
        {configured && <p className="auth-toggle">{mode === 'signup' ? 'Already have an account?' : 'New hospital?'} <button type="button" onClick={toggleMode}>{mode === 'signup' ? 'Sign in' : 'Create an account'}</button></p>}
      </section>
    </main>
  )
}

export default AuthPage
