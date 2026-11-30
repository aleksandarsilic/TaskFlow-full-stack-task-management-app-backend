import { useState } from 'react';
import Icon from './Icons';

export default function AuthPage({ onSubmit }) {
  const [mode, setMode] = useState('signup');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', agree: false });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const isSignup = mode === 'signup';

  const switchMode = () => {
    setMode(isSignup ? 'signin' : 'signup');
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    if (isSignup && form.name.trim().length < 2) return setError('Please enter your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError('Enter a valid email address.');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    if (isSignup && form.password !== form.confirm) return setError('Passwords do not match.');
    if (isSignup && !form.agree) return setError('Please accept the terms to continue.');

    setBusy(true);
    try {
      await onSubmit({
        mode,
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-aside">
        <div className="auth-brand">
          <div className="brand-mark"><Icon name="check" size={22} strokeWidth={2.8} /></div>
          <span>TaskFlow</span>
        </div>

        <div className="auth-pitch">
          <span className="auth-kicker"><Icon name="sparkles" size={15} /> Your personal workspace</span>
          <h2>A clearer way to<br />get things done.</h2>
          <p>Capture every task, see what matters today, and move work forward — all in one calm, focused space.</p>
        </div>

        <div className="auth-features">
          <div><span><Icon name="target" size={17} /></span><p><strong>Plan with intention</strong>Keep everything in one place</p></div>
          <div><span><Icon name="board" size={17} /></span><p><strong>Move work along</strong>Drag tasks from idea to done</p></div>
          <div><span><Icon name="shield" size={17} /></span><p><strong>Your space, your data</strong>Pick up where you left off</p></div>
        </div>

        <div className="auth-aside-card">
          <div className="auth-aside-card-top">
            <span>Today at a glance</span>
            <Icon name="arrowRight" size={16} />
          </div>
          <strong>Make today count.</strong>
          <div className="auth-bars"><i style={{ height: '45%' }} /><i style={{ height: '70%' }} /><i style={{ height: '55%' }} /><i style={{ height: '90%' }} /><i style={{ height: '65%' }} /></div>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand">
            <div className="brand-mark"><Icon name="check" size={20} strokeWidth={2.8} /></div>
            <strong>TaskFlow</strong>
          </div>

          <h1>{isSignup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="auth-subtitle">
            {isSignup ? 'Start with an empty workspace and make it yours.' : 'Sign in to get back to your tasks.'}
          </p>

          <form onSubmit={submit} noValidate>
            {isSignup && (
              <label className="auth-field">
                <span>Full name</span>
                <div className="auth-input"><Icon name="user" size={17} /><input type="text" value={form.name} onChange={set('name')} placeholder="Alex Morgan" autoComplete="name" /></div>
              </label>
            )}

            <label className="auth-field">
              <span>Email address</span>
              <div className="auth-input"><Icon name="mail" size={17} /><input type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" /></div>
            </label>

            <label className="auth-field">
              <span>Password</span>
              <div className="auth-input">
                <Icon name="lock" size={17} />
                <input type={showPassword ? 'text' : 'password'} value={form.password} onChange={set('password')} placeholder="At least 8 characters" autoComplete={isSignup ? 'new-password' : 'current-password'} />
                <button type="button" className="auth-eye" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  <Icon name={showPassword ? 'eyeOff' : 'eye'} size={17} />
                </button>
              </div>
            </label>

            {isSignup && (
              <label className="auth-field">
                <span>Confirm password</span>
                <div className="auth-input"><Icon name="lock" size={17} /><input type={showPassword ? 'text' : 'password'} value={form.confirm} onChange={set('confirm')} placeholder="Repeat your password" autoComplete="new-password" /></div>
              </label>
            )}

            {isSignup && (
              <label className="auth-terms">
                <input type="checkbox" checked={form.agree} onChange={(e) => setForm((prev) => ({ ...prev, agree: e.target.checked }))} />
                <span>I agree to the terms of use and privacy policy.</span>
              </label>
            )}

            {error && <div className="auth-error" role="alert"><Icon name="alert" size={16} /> {error}</div>}

            <button type="submit" className="auth-submit" disabled={busy}>
              {busy ? 'Please wait...' : isSignup ? 'Create account' : 'Sign in'}
              {!busy && <Icon name="arrowRight" size={17} />}
            </button>
          </form>

          <p className="auth-switch">
            {isSignup ? 'Already have an account?' : 'New to TaskFlow?'}{' '}
            <button type="button" onClick={switchMode}>{isSignup ? 'Sign in' : 'Create an account'}</button>
          </p>
        </div>
      </section>
    </div>
  );
}
