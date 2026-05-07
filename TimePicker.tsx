"use client";

import { ChevronDown } from "lucide-react";

type TimePickerProps = {
  id: string;
  label: string;
  value: string;
  onChange: (nextTime: string) => void;
  error?: string;
};

const intervalOptions = Array.from({ length: 24 * 2 }, (_, index) => {
  const hour = Math.floor(index / 2);
  const minute = (index % 2) * 30;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
});

export function TimePicker({ id, label, value, onChange, error }: TimePickerProps) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none rounded-xl border border-zinc-200 bg-white px-3 py-2 pr-8 text-xs font-medium text-zinc-700 outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-100 shadow-sm"
        >
          <option value="">Select time</option>
          {intervalOptions.map((slot) => (
            <option key={slot} value={slot}>
              {slot}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-900" aria-hidden="true" />
      </div>
      {error ? <p className="text-[10px] text-rose-500">{error}</p> : null}
    </div>
  );
}