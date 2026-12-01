import { useEffect, useState } from 'react';
import { getApps, initializeApp } from '@firebase/app';
import {
  applyActionCode, checkActionCode, confirmPasswordReset, connectAuthEmulator, createUserWithEmailAndPassword,
  getAuth, GoogleAuthProvider, onAuthStateChanged, reload, sendEmailVerification, sendPasswordResetEmail,
  signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile, verifyPasswordResetCode,
} from '@firebase/auth';
import { request } from './catalog.js';
import { PageHeading } from './StoreInfo.jsx';

const account = '/customer-account';
const context = new URLSearchParams(window.location.search);
const emailAction = window.location.pathname.replace(/\/$/, '') === account + '/action';
const minimum = 8;
const emailSettings = () => ({ url: window.location.origin + account });
const resetNotice = 'If that email has an account with a password, you’ll receive a reset link shortly.';

function errorMessage(error) {
  switch (error.code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found': return 'Check your email and password, or request a reset link.';
    case 'auth/email-already-in-use': return 'Try signing in or requesting a password reset for that email.';
    case 'auth/account-exists-with-different-credential': return 'Sign in with the method you originally used for this email.';
    case 'auth/popup-blocked': return 'Your browser blocked the Google window. Allow pop-ups for this site and try again.';
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements': return 'Choose a stronger password with at least eight characters.';
    case 'auth/invalid-email': return 'Enter a valid email address.';
    case 'auth/expired-action-code':
    case 'auth/invalid-action-code': return 'This link is expired or has already been used. Request a new link from your account.';
    case 'auth/too-many-requests': return 'Too many attempts. Wait a few minutes and try again.';
    case 'auth/operation-not-allowed':
    case 'auth/unauthorized-domain': return 'This sign-in method is temporarily unavailable. Please try again later.';
    default: return 'We couldn’t complete that request. Please try again.';
  }
}

function useAuth() {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    const controller = new AbortController();
    let unsubscribe;
    request('customer-config', { signal: controller.signal }).then(({ configured, config, localEmulator }) => {
      if (controller.signal.aborted) return;
      if (!configured) {
        setState({ loading: false });
        return;
      }
      const label = 'dfauzy-customer';
      const app = getApps().find(({ name }) => name === label) || initializeApp(config, label);
      const auth = getAuth(app);
      if (localEmulator && !auth.emulatorConfig) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      unsubscribe = onAuthStateChanged(auth, (user) => setState({ loading: false, auth, user }));
    }).catch(() => { if (!controller.signal.aborted) setState({ loading: false, unavailable: true }); });
    return () => { controller.abort(); unsubscribe?.(); };
  }, []);
  return state;
}

function AccountForm({ auth, view }) {
  const [pending, setPending] = useState('');
  const [feedback, setFeedback] = useState({});
  const registration = view === 'register';
  const resetting = view === 'reset';

  async function submit(event) {
    event.preventDefault();
    setFeedback({});
    setPending('email');
    const data = new FormData(event.currentTarget);
    const email = data.get('email').trim();
    const password = data.get('password');
    try {
      if (resetting) {
        await sendPasswordResetEmail(auth, email, emailSettings());
        setFeedback({ message: resetNotice });
      } else if (registration) {
        if (password !== data.get('confirm')) {
          setFeedback({ error: 'The passwords don’t match.' });
          return;
        }
        const { user } = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(user, { displayName: data.get('name').trim() }).catch(() => {});
        await sendEmailVerification(user, emailSettings()).catch(() => {});
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (error) {
      setFeedback(resetting && error.code === 'auth/user-not-found' ? { message: resetNotice } : { error: errorMessage(error) });
    } finally { setPending(''); }
  }

  async function google() {
    setPending('google');
    setFeedback({});
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (error) {
      if (error.code !== 'auth/popup-closed-by-user' && error.code !== 'auth/cancelled-popup-request') {
        setFeedback({ error: errorMessage(error) });
      }
    } finally { setPending(''); }
  }

  const heading = resetting ? 'Reset your password' : registration ? 'Create your account' : 'Sign in';
  return <div className="panel customer-panel">
    <h2>{heading}</h2>
    {!resetting && <button className="button button-outline google-button" type="button" disabled={Boolean(pending)} onClick={google}>
      {pending === 'google' ? 'Opening Google…' : 'Continue with Google'}
    </button>}
    <form className="editor-form" onSubmit={submit}>
      {registration && <label>Name <input name="name" autoComplete="name" maxLength="100" required /></label>}
      <label>Email address <input name="email" type="email" autoComplete="email" maxLength="254" required /></label>
      {!resetting && <label>Password <input name="password" type="password" minLength={registration ? minimum : undefined}
        maxLength="128" autoComplete={registration ? 'new-password' : 'current-password'} required /></label>}
      {registration && <label>Confirm password <input name="confirm" type="password" minLength={minimum} maxLength="128"
        autoComplete="new-password" required /><small>Use at least eight characters.</small></label>}
      {feedback.error && <p className="form-error" role="alert">{feedback.error}</p>}
      {feedback.message && <p role="status">{feedback.message}</p>}
      <button type="submit" className="button button-primary" disabled={Boolean(pending)}>
        {pending === 'email' ? 'Please wait…' : resetting ? 'Send reset link' : heading}
      </button>
    </form>
    <div className="customer-links">
      {view !== 'sign-in' && <a className="text-link" href={account}>Back to sign in</a>}
      {!registration && !resetting && <a className="text-link" href={account + '?view=register'}>Create an account</a>}
      {!resetting && <a className="text-link" href={account + '?view=reset'}>Forgot password?</a>}
    </div>
  </div>;
}

function SignedIn({ auth, user }) {
  const [verified, setVerified] = useState(user.emailVerified);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState({});
  async function perform(action) {
    setPending(true);
    setFeedback({});
    try {
      if (action === 'resend') {
        await sendEmailVerification(user, emailSettings());
        setFeedback({ message: 'Check your inbox for the verification link.' });
      }
      if (action === 'refresh') {
        await reload(user);
        setVerified(user.emailVerified);
        if (!user.emailVerified) setFeedback({ message: 'Open the verification email and follow the link, then try again.' });
      }
      if (action === 'logout') await signOut(auth);
    } catch (error) { setFeedback({ error: errorMessage(error) }); }
    finally { setPending(false); }
  }
  return <section className="panel customer-panel">
    <h2>{verified ? 'You’re signed in' : 'Verify your email'}</h2>
    <p>{user.email}</p>
    {!verified && <p>Open the verification email to finish setting up your account.</p>}
    {feedback.error && <p className="form-error" role="alert">{feedback.error}</p>}
    {feedback.message && <p role="status">{feedback.message}</p>}
    <div className="actions">
      {verified ? <a className="button button-primary" href="/#shop">Continue shopping</a> : <>
        <button className="button button-primary" type="button" disabled={pending} onClick={() => perform('refresh')}>I’ve verified my email</button>
        <button className="button button-outline" type="button" disabled={pending} onClick={() => perform('resend')}>Resend verification email</button>
      </>}
      <button className="button button-outline" type="button" disabled={pending} onClick={() => perform('logout')}>Sign out</button>
    </div>
  </section>;
}

function EmailAction({ auth }) {
  const mode = context.get('mode');
  const code = context.get('oobCode');
  const isReset = mode === 'resetPassword';
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    if ((!isReset && mode !== 'verifyEmail') || !code || code.length > 1024) {
      setState('invalid');
      return;
    }
    const validation = isReset ? verifyPasswordResetCode(auth, code) : checkActionCode(auth, code);
    validation.then((result) => {
      if (active) setState(isReset || result.operation === 'VERIFY_EMAIL' ? 'ready' : 'invalid');
    }).catch(() => { if (active) setState('invalid'); });
    return () => { active = false; };
  }, [auth, code, isReset, mode]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    const form = new FormData(event.currentTarget);
    if (isReset && form.get('password') !== form.get('confirm')) {
      setError('The passwords don’t match.');
      return;
    }
    setState('pending');
    try {
      if (isReset) await confirmPasswordReset(auth, code, form.get('password'));
      else await applyActionCode(auth, code);
      if (auth.currentUser) {
        if (isReset) await signOut(auth).catch(() => {});
        else await reload(auth.currentUser).catch(() => {});
      }
      window.history.replaceState(null, '', account + '/action');
      setState('done');
    } catch (failure) {
      setError(errorMessage(failure));
      setState('ready');
    }
  }

  return <section className="panel customer-panel">
    <h2>{isReset ? 'Choose a new password' : 'Confirm your email'}</h2>
    {state === 'loading' && <p role="status">Checking your link…</p>}
    {state === 'invalid' && <p role="alert">This link is invalid or expired. Open your account to request a new one.</p>}
    {state === 'done' && <p role="status">{isReset ? 'Password updated. You can sign in with your new password.' : 'Your email is verified.'}</p>}
    {['ready', 'pending'].includes(state) && <form className="editor-form" onSubmit={submit}>
      {isReset && <>
        <label>New password <input name="password" type="password" minLength={minimum} maxLength={128} autoComplete="new-password" required /></label>
        <label>Confirm new password <input name="confirm" type="password" minLength={minimum} maxLength={128} autoComplete="new-password" required /></label>
      </>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-primary" type="submit" disabled={state === 'pending'}>
        {state === 'pending' ? 'Please wait…' : isReset ? 'Update password' : 'Verify email'}
      </button>
    </form>}
    <a className="text-link" href={state === 'invalid' && isReset ? account + '?view=reset' : account}>
      {state === 'invalid' && isReset ? 'Request another reset link' : 'Go to your account'}
    </a>
  </section>;
}

export default function CustomerAccount() {
  const state = useAuth();
  const view = context.get('view');
  return <div className="container inside-page">
    <PageHeading title="Customer account" />
    {state.loading ? <p className="panel customer-panel" role="status">Loading customer accounts…</p>
      : !state.auth ? <div className="panel customer-panel">
        <p>{state.unavailable ? 'Customer accounts are temporarily unavailable.' : 'Customer accounts will be available once the shop activates sign-in.'}</p>
        <a className="text-link" href="/#shop">Continue shopping</a>
      </div> : emailAction ? <EmailAction auth={state.auth} />
      : state.user ? <SignedIn key={state.user.uid} auth={state.auth} user={state.user} />
      : <AccountForm auth={state.auth} view={view === 'register' || view === 'reset' ? view : 'sign-in'} />}
  </div>;
}
