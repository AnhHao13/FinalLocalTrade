'use client';

import { useEffect, useState } from 'react';

type Tone = 'success' | 'error' | 'info';
type Item = { id: number; text: string; tone: Tone; leaving?: boolean };

let items: Item[] = [];
let nextId = 1;
const listeners = new Set<(items: Item[]) => void>();
const emit = () => listeners.forEach((listener) => listener(items));

export function dismissToast(id: number) {
  if (!items.some((item) => item.id === id && !item.leaving)) return;
  items = items.map((item) =>
    item.id === id ? { ...item, leaving: true } : item,
  );
  emit();
  setTimeout(() => {
    items = items.filter((item) => item.id !== id);
    emit();
  }, 220);
}

export function toast(text: string, tone: Tone = 'success') {
  if (!text) return;
  const id = nextId++;
  items = [...items.slice(-3), { id, text, tone }];
  emit();
  setTimeout(() => dismissToast(id), tone === 'error' ? 6000 : 3500);
}

const ICONS: Record<Tone, string> = { success: '✓', error: '!', info: 'i' };

export function Toaster() {
  const [shown, setShown] = useState<Item[]>([]);
  useEffect(() => {
    listeners.add(setShown);
    return () => {
      listeners.delete(setShown);
    };
  }, []);
  return (
    <div className="toaster" aria-live="polite">
      {shown.map((item) => (
        <div
          key={item.id}
          className={`toast ${item.tone}${item.leaving ? ' leaving' : ''}`}
          role={item.tone === 'error' ? 'alert' : 'status'}
        >
          <span className="toast-icon" aria-hidden>
            {ICONS[item.tone]}
          </span>
          <p>{item.text}</p>
          <button
            type="button"
            onClick={() => dismissToast(item.id)}
            aria-label="Đóng thông báo"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
