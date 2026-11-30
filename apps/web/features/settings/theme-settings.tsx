'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';

const options = [
  { value: 'light', label: 'Light', description: 'Use the light color palette.', Icon: Sun },
  { value: 'dark', label: 'Dark', description: 'Use the dark color palette.', Icon: Moon },
  { value: 'system', label: 'System', description: 'Follow your device or browser preference.', Icon: Monitor },
] as const;

export function ThemeSettings() {
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <section className="panel space-y-4 p-5">
      <div>
        <h2 className="font-semibold">Appearance</h2>
        <p className="mt-1 text-xs text-muted">Choose how UpdatePilot looks on this browser. Your choice is saved locally.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {options.map(({ value, label, description, Icon }) => {
          const selected = mounted && theme === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={selected}
              onClick={() => setTheme(value)}
              className={`flex items-start gap-3 rounded-xl border p-3 text-left ${selected ? 'border-primary bg-primary-soft text-primary' : 'border-border bg-surface text-muted hover:bg-inset'}`}
            >
              <Icon size={18} className="mt-0.5" />
              <span>
                <span className="block text-sm font-semibold text-foreground">{label}</span>
                <span className="mt-0.5 block text-[11px] leading-4 text-muted">{description}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
