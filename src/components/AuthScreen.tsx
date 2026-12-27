import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Sparkles, UserPlus, X } from 'lucide-react';
import { I18N } from '../data/i18n';
import {
  signInAsGuest,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../services/gameApi';
import type { AvatarConfig, Gender, Language, PlayerProfile } from '../types/game';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29a7.17 7.17 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.09c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

interface AuthScreenProps {
  mode?: 'full' | 'upgrade';
  lang: Language;
  gender: Gender;
  avatarConfig: AvatarConfig;
  initialUsername?: string;
  initialError?: string | null;
  onLangChange: (lang: Language) => void;
  onGenderChange: (gender: Gender) => void;
  onAuthenticated: (profile: PlayerProfile) => void;
  onClose?: () => void;
}

export function AuthScreen({
  mode = 'full',
  lang,
  gender,
  avatarConfig,
  initialUsername = '',
  initialError = null,
  onLangChange,
  onGenderChange,
  onAuthenticated,
  onClose,
}: AuthScreenProps) {
  const t = I18N[lang];
  const isUpgrade = mode === 'upgrade';
  const [tab, setTab] = useState<'login' | 'signup'>(isUpgrade ? 'signup' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState(initialUsername);
  const [loading, setLoading] = useState<'auth' | 'google' | 'guest' | null>(null);
  const [error, setError] = useState<string | null>(initialError);
  const [emailSent, setEmailSent] = useState(false);

  useEffect(() => {
    if (initialError) {
      setError(initialError);
    }
  }, [initialError]);

  // Keep prop active for potential callers in upgrade modal toggle
  void onLangChange;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setEmailSent(false);

    if (!email.trim() || !password) {
      setError(t.auth.errorInvalid);
      return;
    }

    setLoading('auth');
    try {
      if (tab === 'login') {
        const profile = await signInWithEmail(email, password);
        onAuthenticated(profile);
      } else {
        const cleanName = username.trim() || email.split('@')[0] || 'Player';
        const res = await signUpWithEmail(email, password, cleanName, gender, avatarConfig, lang);
        if (res.needsEmailConfirmation) {
          setEmailSent(true);
        } else if (res.profile) {
          onAuthenticated(res.profile);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errorInvalid);
    } finally {
      setLoading(null);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setEmailSent(false);
    setLoading('google');
    try {
      await signInWithGoogle(gender, avatarConfig, lang);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.auth.errorInvalid;
      if (/provider is not enabled|unsupported provider/i.test(msg)) {
        setError(t.auth.googleNotEnabled);
      } else {
        setError(msg);
      }
      setLoading(null);
    }
  };

  const handleGuest = async () => {
    setError(null);
    setEmailSent(false);
    setLoading('guest');
    try {
      const guestName = username.trim() || (lang === 'zh' ? '茶室游客' : 'Guest Lah');
      const res = await signInAsGuest(guestName, gender, avatarConfig, lang);
      if (res.profile) {
        onAuthenticated(res.profile);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errorInvalid);
    } finally {
      setLoading(null);
    }
  };

  const formContent = (
    <div className="stack-xs" style={{ gap: 8 }}>
      {isUpgrade ? (
        <div className="row-between" style={{ alignItems: 'flex-start' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              {lang === 'zh' ? '绑定账号・冲上全马总榜' : 'Save Progress & Join Ranking'}
            </h2>
            <p className="muted" style={{ margin: '2px 0 0', fontSize: '0.77rem' }}>
              {lang === 'zh'
                ? '注册后就能把最满意的作品放上实时全球榜！'
                : 'Sign up to post your prized log onto the live online leaderboard!'}
            </p>
          </div>
          {onClose && (
            <button type="button" className="icon-btn" onClick={onClose} aria-label={t.close}>
              <X size={16} />
            </button>
          )}
        </div>
      ) : (
        <div className="auth-lockup">
          <span className="auth-lockup__eyebrow">
            {lang === 'zh' ? 'KL 街头排便大作' : 'KL Kopitiam Arcade'}
          </span>
          <h1 className="auth-lockup__title">
            POO<span className="auth-lockup__accent">THE</span>BEST
          </h1>
          <p className="auth-lockup__tag">{t.appTagline}</p>
        </div>
      )}

      <div className="segmented" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'login'}
          className={`segmented__btn ${tab === 'login' ? 'segmented__btn--active' : ''}`}
          onClick={() => {
            setTab('login');
            setError(null);
            setEmailSent(false);
          }}
        >
          {t.auth.loginTab}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'signup'}
          className={`segmented__btn ${tab === 'signup' ? 'segmented__btn--active' : ''}`}
          onClick={() => {
            setTab('signup');
            setError(null);
            setEmailSent(false);
          }}
        >
          {t.auth.signupTab}
        </button>
      </div>

      {error && (
        <div className="inline-alert inline-alert--error" role="alert">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}

      {emailSent && (
        <div className="inline-alert inline-alert--success" role="status">
          <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            {lang === 'zh'
              ? '验证邮件已发送！请去邮箱点击链接，再回来登录。'
              : 'Confirmation email sent! Check your inbox, click the link, then log in here.'}
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="stack-xs" style={{ gap: 7 }}>
        {tab === 'signup' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 7 }}>
            <div>
              <label className="field-label" htmlFor="auth-username">
                {t.auth.usernameLabel}
              </label>
              <input
                id="auth-username"
                className="pop-input"
                type="text"
                maxLength={24}
                placeholder={lang === 'zh' ? 'KL 便神' : 'Kopi Boss'}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="nickname"
                style={{ minHeight: 38 }}
              />
            </div>

            <div>
              <span className="field-label">{t.avatar.genderLabel}</span>
              <div className="segmented" role="group" aria-label={t.avatar.genderLabel}>
                <button
                  type="button"
                  className={`segmented__btn ${gender === 'male' ? 'segmented__btn--active' : ''}`}
                  style={{ minHeight: 30, fontSize: '0.73rem' }}
                  onClick={() => onGenderChange('male')}
                >
                  👦 {t.avatar.male}
                </button>
                <button
                  type="button"
                  className={`segmented__btn ${gender === 'female' ? 'segmented__btn--active' : ''}`}
                  style={{ minHeight: 30, fontSize: '0.73rem' }}
                  onClick={() => onGenderChange('female')}
                >
                  👧 {t.avatar.female}
                </button>
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="field-label" htmlFor="auth-email">
            {t.auth.emailLabel}
          </label>
          <input
            id="auth-email"
            className="pop-input"
            type="email"
            required
            placeholder="boss@poothebest.my"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            style={{ minHeight: 38 }}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="auth-password">
            {t.auth.passwordLabel}
          </label>
          <input
            id="auth-password"
            className="pop-input"
            type="password"
            required
            minLength={6}
            placeholder="••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
            style={{ minHeight: 38 }}
          />
        </div>

        <button
          type="submit"
          className="pop-btn pop-btn--coral pop-btn--block"
          disabled={loading !== null}
          style={{ marginTop: 2, minHeight: 42 }}
        >
          {loading === 'auth' ? (
            <span className="spinner" />
          ) : tab === 'signup' ? (
            <UserPlus size={17} />
          ) : null}
          <span>{tab === 'login' ? t.auth.loginBtn : t.auth.signupBtn}</span>
        </button>
      </form>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          color: 'var(--ink-muted)',
          fontSize: '0.7rem',
          fontWeight: 700,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
        }}
      >
        <span style={{ flex: 1, height: 1.5, background: 'var(--hairline)' }} />
        <span>{lang === 'zh' ? '或' : 'OR'}</span>
        <span style={{ flex: 1, height: 1.5, background: 'var(--hairline)' }} />
      </div>

      <button
        type="button"
        className="pop-btn pop-btn--surface pop-btn--block"
        disabled={loading !== null}
        onClick={handleGoogleSignIn}
        style={{ minHeight: 42 }}
      >
        {loading === 'google' ? <span className="spinner" /> : <GoogleIcon />}
        <span>{t.auth.googleBtn}</span>
      </button>

      {!isUpgrade && (
        <button
          type="button"
          className="pop-btn pop-btn--pandan pop-btn--block"
          disabled={loading !== null}
          onClick={handleGuest}
          style={{ minHeight: 42 }}
        >
          {loading === 'guest' ? <span className="spinner" /> : <Sparkles size={17} />}
          <span>{t.auth.guestBtn}</span>
        </button>
      )}
    </div>
  );

  if (isUpgrade) {
    return (
      <div
        className="modal-backdrop modal-backdrop--sheet"
        role="dialog"
        aria-modal="true"
        aria-label={t.auth.upgradeBtn}
        onClick={(e) => {
          if (e.target === e.currentTarget && onClose) onClose();
        }}
      >
        <div className="modal-card modal-card--sheet">
          <div className="modal-sheet-handle" aria-hidden="true">
            <span className="sheet-grab-pill" />
          </div>
          {formContent}
        </div>
      </div>
    );
  }

  return <div style={{ paddingTop: 2 }}>{formContent}</div>;
}
