import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Sparkles, UserPlus, X } from 'lucide-react';
import { I18N } from '../data/i18n';
import { signInAsGuest, signInWithEmail, signUpWithEmail } from '../services/gameApi';
import type { AvatarConfig, Gender, Language, PlayerProfile } from '../types/game';

interface AuthScreenProps {
  mode?: 'full' | 'upgrade';
  lang: Language;
  gender: Gender;
  avatarConfig: AvatarConfig;
  initialUsername?: string;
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
  const [loading, setLoading] = useState<'auth' | 'guest' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);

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
    <div className="stack-sm">
      {isUpgrade ? (
        <div className="row-between">
          <div>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              {lang === 'zh' ? '绑定账号・冲上全马总榜' : 'Save Progress & Join Ranking'}
            </h2>
            <p className="muted" style={{ margin: '2px 0 0', fontSize: '0.78rem' }}>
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
        <div className="row-between" style={{ alignItems: 'center' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{t.auth.title}</h2>
            <p className="muted" style={{ margin: '2px 0 0', fontSize: '0.8rem' }}>
              {t.auth.subtitle}
            </p>
          </div>
          <div
            className="segmented"
            role="group"
            aria-label="Language"
            style={{ width: 108, flexShrink: 0 }}
          >
            <button
              type="button"
              className={`segmented__btn ${lang === 'en' ? 'segmented__btn--active' : ''}`}
              style={{ minHeight: 30, fontSize: '0.76rem' }}
              onClick={() => onLangChange('en')}
            >
              EN
            </button>
            <button
              type="button"
              className={`segmented__btn ${lang === 'zh' ? 'segmented__btn--active' : ''}`}
              style={{ minHeight: 30, fontSize: '0.76rem' }}
              onClick={() => onLangChange('zh')}
            >
              中文
            </button>
          </div>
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
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}

      {emailSent && (
        <div className="inline-alert inline-alert--success" role="status">
          <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            {lang === 'zh'
              ? '验证邮件已发送！请去邮箱点击链接，再回来登录。'
              : 'Confirmation email sent! Check your inbox, click the link, then log in here.'}
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="stack-xs">
        {tab === 'signup' && (
          <>
            <div>
              <label className="field-label" htmlFor="auth-username">
                {t.auth.usernameLabel}
              </label>
              <input
                id="auth-username"
                className="toy-input"
                type="text"
                maxLength={24}
                placeholder={lang === 'zh' ? '例如：KL 便神' : 'e.g. Kopi Boss'}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="nickname"
              />
            </div>

            <div>
              <span className="field-label">{t.avatar.genderLabel}</span>
              <div className="segmented" role="group" aria-label={t.avatar.genderLabel}>
                <button
                  type="button"
                  className={`segmented__btn ${gender === 'male' ? 'segmented__btn--active' : ''}`}
                  onClick={() => onGenderChange('male')}
                >
                  👦 {t.avatar.male}
                </button>
                <button
                  type="button"
                  className={`segmented__btn ${gender === 'female' ? 'segmented__btn--active' : ''}`}
                  onClick={() => onGenderChange('female')}
                >
                  👧 {t.avatar.female}
                </button>
              </div>
            </div>
          </>
        )}

        <div>
          <label className="field-label" htmlFor="auth-email">
            {t.auth.emailLabel}
          </label>
          <input
            id="auth-email"
            className="toy-input"
            type="email"
            required
            placeholder="boss@poothebest.my"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>

        <div>
          <label className="field-label" htmlFor="auth-password">
            {t.auth.passwordLabel}
          </label>
          <input
            id="auth-password"
            className="toy-input"
            type="password"
            required
            minLength={6}
            placeholder="••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
          />
        </div>

        <button
          type="submit"
          className="toy-btn toy-btn--amber toy-btn--block"
          disabled={loading !== null}
          style={{ marginTop: 4 }}
        >
          {loading === 'auth' ? (
            <span className="spinner" />
          ) : tab === 'signup' ? (
            <UserPlus size={18} />
          ) : null}
          <span>{tab === 'login' ? t.auth.loginBtn : t.auth.signupBtn}</span>
        </button>
      </form>

      {!isUpgrade && (
        <>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              color: 'var(--espresso-muted)',
              fontSize: '0.76rem',
              fontWeight: 700,
            }}
          >
            <span style={{ flex: 1, height: 1.5, background: 'rgba(58,36,22,0.16)' }} />
            <span>{lang === 'zh' ? '或先试玩' : 'OR'}</span>
            <span style={{ flex: 1, height: 1.5, background: 'rgba(58,36,22,0.16)' }} />
          </div>

          <button
            type="button"
            className="toy-btn toy-btn--primary toy-btn--block"
            disabled={loading !== null}
            onClick={handleGuest}
          >
            {loading === 'guest' ? <span className="spinner" /> : <Sparkles size={18} />}
            <span>{t.auth.guestBtn}</span>
          </button>
        </>
      )}
    </div>
  );

  if (isUpgrade) {
    return (
      <div
        className="modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label={t.auth.upgradeBtn}
        onClick={(e) => {
          if (e.target === e.currentTarget && onClose) onClose();
        }}
      >
        <div className="modal-card">{formContent}</div>
      </div>
    );
  }

  return <div className="toy-card">{formContent}</div>;
}
