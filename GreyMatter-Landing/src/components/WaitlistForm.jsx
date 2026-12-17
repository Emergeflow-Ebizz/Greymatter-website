import { useId, useState } from 'react';

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FAILED = 'We couldn’t add you just now. Please try again in a moment.';

// The page's one action: leave an email address and join the waiting list.
export default function WaitlistForm({ dark = false }) {
  const id = useId();
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState(''); // hidden from people; only bots fill it in
  const [state, setState] = useState('idle'); // 'idle' | 'sending' | 'done'
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (state === 'sending') return;
    const address = email.trim();
    if (!EMAIL_OK.test(address)) {
      setError('Enter a valid email address, like name@clinic.in.');
      return;
    }
    setError('');
    setState('sending');
    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: address, website }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body.ok) throw new Error(body.error || FAILED);
      setState('done');
    } catch (err) {
      // A dropped connection has only a technical message ("Failed to fetch").
      setError(err instanceof TypeError ? FAILED : err.message);
      setState('idle');
    }
  };

  if (state === 'done') {
    return (
      <div className={`wl-done ${dark ? 'wl-dark' : ''}`} role="status">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4 12 14.01l-3-3" />
        </svg>
        <p><strong>You’re on the waiting list.</strong> We’ll email {email.trim()} when Grey Matter opens.</p>
      </div>
    );
  }

  return (
    <form className={`wl ${dark ? 'wl-dark' : ''}`} onSubmit={submit} noValidate>
      <div className="wl-row">
        <label htmlFor={`${id}-email`} className="wl-hidden">Work email</label>
        <input id={`${id}-email`} className="wl-input" type="email" autoComplete="email" inputMode="email" maxLength={254}
          placeholder="Your work email" value={email} aria-invalid={Boolean(error)} aria-describedby={`${id}-note`}
          onChange={(e) => { setEmail(e.target.value); setError(''); }} />
        <button type="submit" className={`lp-btn lp-btn-lg ${dark ? 'lp-btn-white' : 'lp-btn-primary'}`} disabled={state === 'sending'}>
          {state === 'sending' ? 'Adding you…' : 'Join the waiting list'}
        </button>
      </div>
      <div className="wl-trap" aria-hidden="true">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      <p id={`${id}-note`} className={error ? 'wl-note wl-error' : 'wl-note'} role={error ? 'alert' : undefined}>
        {error || 'We only use your email to tell you about Grey Matter.'}
      </p>
    </form>
  );
}
