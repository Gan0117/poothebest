import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { I18N } from '../data/i18n';
import type { Language } from '../types/game';

const STEP_EMOJIS = ['🍜', '⚠️', '💩', '🧐'];

interface OnboardingModalProps {
  lang: Language;
  onComplete: () => void;
}

export function OnboardingModal({ lang, onComplete }: OnboardingModalProps) {
  const t = I18N[lang];
  const [step, setStep] = useState(0);
  const steps = t.onboarding.steps;
  const current = steps[step];
  const isLast = step === steps.length - 1;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={t.onboarding.title}>
      <div className="modal-card stack-md" style={{ textAlign: 'center' }}>
        <div className="row-between">
          <span className="pill pill--amber">{t.onboarding.title}</span>
          <button
            type="button"
            className="toy-btn toy-btn--ghost toy-btn--sm"
            onClick={onComplete}
            style={{ minHeight: 32, padding: '2px 8px' }}
          >
            {t.onboarding.skip}
          </button>
        </div>

        <div
          className="toy-card toy-card--amber"
          style={{ padding: '18px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}
        >
          <div style={{ fontSize: '2.9rem', lineHeight: 1 }} aria-hidden="true">
            {STEP_EMOJIS[step]}
          </div>
          <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{current.title}</h3>
          <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.45, color: 'var(--espresso-soft)' }}>
            {current.body}
          </p>
        </div>

        <div className="row-center" style={{ justifyContent: 'center', gap: 7 }} role="tablist">
          {steps.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              role="tab"
              aria-selected={idx === step}
              aria-label={`Step ${idx + 1}`}
              onClick={() => setStep(idx)}
              style={{
                width: idx === step ? 24 : 10,
                height: 10,
                padding: 0,
                borderRadius: 99,
                border: '2px solid var(--espresso)',
                background: idx === step ? 'var(--amber)' : 'var(--cream-dark)',
                cursor: 'pointer',
                transition: 'width 0.18s ease',
              }}
            />
          ))}
        </div>

        <button
          type="button"
          className="toy-btn toy-btn--primary toy-btn--block"
          onClick={() => {
            if (isLast) onComplete();
            else setStep((prev) => prev + 1);
          }}
        >
          <span>{isLast ? t.onboarding.start : t.onboarding.next}</span>
          {!isLast && <ChevronRight size={18} />}
        </button>
      </div>
    </div>
  );
}
