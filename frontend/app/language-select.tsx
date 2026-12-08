'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { Language } from './api-client';

function Flag({ lang }: { lang: Language }) {
  const clip = useId();
  if (lang === 'vi') {
    return (
      <svg className="flag" viewBox="0 0 30 20" aria-hidden>
        <rect width="30" height="20" fill="#da251d" />
        <polygon
          fill="#ffdd00"
          points="15,3.6 16.65,8.6 21.9,8.6 17.65,11.7 19.25,16.7 15,13.6 10.75,16.7 12.35,11.7 8.1,8.6 13.35,8.6"
        />
      </svg>
    );
  }
  return (
    <svg className="flag" viewBox="0 0 60 30" aria-hidden>
      <clipPath id={clip}>
        <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
      </clipPath>
      <rect width="60" height="30" fill="#012169" />
      <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
      <path
        d="M0,0 L60,30 M60,0 L0,30"
        clipPath={`url(#${clip})`}
        stroke="#c8102e"
        strokeWidth="4"
      />
      <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
      <path d="M30,0 v30 M0,15 h60" stroke="#c8102e" strokeWidth="6" />
    </svg>
  );
}

const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'vi', label: 'Tiếng Việt' },
  { value: 'en', label: 'English' },
];

export function LanguageSelect({
  lang,
  onChange,
  tone = 'light',
}: {
  lang: Language;
  onChange: (next: Language) => void;
  tone?: 'light' | 'dark';
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();
  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === 'Escape'
          : !root.current?.contains(event.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);
  const current = LANGUAGES.find((item) => item.value === lang) ?? LANGUAGES[0];
  const pick = (next: Language) => {
    setOpen(false);
    if (next !== lang) onChange(next);
  };
  return (
    <div className={`lang-select ${tone}`} ref={root}>
      <button
        type="button"
        className="lang-current"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={
          lang === 'vi' ? 'Ngôn ngữ: Tiếng Việt' : 'Language: English'
        }
        onClick={() => setOpen(!open)}
      >
        <Flag lang={current.value} />
        <span>{current.label}</span>
        <span className="caret" aria-hidden>
          ▾
        </span>
      </button>
      {open && (
        <ul
          className="lang-menu"
          role="listbox"
          id={listId}
          aria-label="Ngôn ngữ / Language"
        >
          {LANGUAGES.map((item) => (
            <li
              key={item.value}
              role="option"
              aria-selected={item.value === lang}
              tabIndex={0}
              onClick={() => pick(item.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  pick(item.value);
                }
              }}
            >
              <Flag lang={item.value} />
              <span>{item.label}</span>
              {item.value === lang && (
                <span className="lang-check" aria-hidden>
                  ✓
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
