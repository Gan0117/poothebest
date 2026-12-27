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
    <div
      className="modal-backdrop modal-backdrop--sheet"
      role="dialog"
      aria-modal="true"
      aria-label={t.onboarding.title}
    >
      <div className="modal-card modal-card--sheet stack-md" style={{ textAlign: 'center' }}>
        <div className="modal-sheet-handle" aria-hidden="true">
          <span className="sheet-grab-pill" />
        </div>

        <div className="row-between">
          <span className="pill pill--keladi">{t.onboarding.title}</span>
          <button
            type="button"
            className="pop-btn pop-btn--ghost pop-btn--sm"
            onClick={onComplete}
            style={{ minHeight: 30, padding: '2px 8px' }}
          >
            {t.onboarding.skip}
          </button>
        </div>

        <div
          className="bento-card bento-card--soft"
          style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}
        >
          <div
            style={{
              width: 68,
              height: 68,
              margin: '0 auto',
              borderRadius: 22,
              background: 'var(--card-bg)',
              border: '1.5px solid var(--hairline)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2.2rem',
              boxShadow: 'var(--shadow-bento)',
            }}
            aria-hidden="true"
          >
            {STEP_EMOJIS[step]}
          </div>
          <h3 style={{ margin: 0, fontSize: '1.16rem', color: 'var(--ink)' }}>{current.title}</h3>
          <p style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.48, color: 'var(--ink-soft)' }}>
            {current.body}
          </p>
        </div>

        <div className="row-center" style={{ justifyContent: 'center', gap: 6 }} role="tablist">
          {steps.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              role="tab"
              aria-selected={idx === step}
              aria-label={`Step ${idx + 1}`}
              onClick={() => setStep(idx)}
              style={{
                width: idx === step ? 24 : 8,
                height: 8,
                padding: 0,
                borderRadius: 99,
                border: 'none',
                background: idx === step ? 'var(--coral)' : 'var(--hairline-strong)',
                cursor: 'pointer',
                transition: 'width 0.18s ease, background 0.18s ease',
              }}
            />
          ))}
        </div>

        <button
          type="button"
          className="pop-btn pop-btn--coral pop-btn--block"
          onClick={() => {
            if (isLast) onComplete();
            else setStep((prev) => prev + 1);
          }}
        >
          <span>{isLast ? t.onboarding.start : t.onboarding.next}</span>
          {!isLast && <ChevronRight size={17} />}
        </button>
      </div>
    </div>
  );
}
