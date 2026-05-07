"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type DatePickerProps = {
  id: string;
  label: string;
  value: string;
  onChange: (nextDate: string) => void;
  error?: string;
};

function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isValidDateText(input: string) {
  const matched = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
  if (!matched) return false;
  const [, y, m, d] = matched;
  const check = new Date(Number(y), Number(m) - 1, Number(d));
  return formatDate(check) === input;
}

export function DatePicker({ id, label, value, onChange, error }: DatePickerProps) {
  const initialMonth = value && isValidDateText(value) ? new Date(`${value}T00:00:00`) : new Date();
  const [monthView, setMonthView] = useState(new Date(initialMonth.getFullYear(), initialMonth.getMonth(), 1));

  useEffect(() => {
    if (!isValidDateText(value)) return;
    const nextMonth = new Date(`${value}T00:00:00`);
    setMonthView(new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 1));
  }, [value]);

  const days = useMemo(() => {
    const year = monthView.getFullYear();
    const month = monthView.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells = Array.from({ length: firstDay }, () => "");
    for (let day = 1; day <= totalDays; day += 1) {
      cells.push(formatDate(new Date(year, month, day)));
    }
    return cells;
  }, [monthView]);

  const today = formatDate(new Date());

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
        {label}
      </label>
      <div className="rounded-xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
        <input
          id={id}
          aria-label={label}
          placeholder="YYYY-MM-DD"
          value={value}
          readOnly
          className="w-full border-b border-zinc-100 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-600 outline-none placeholder:text-zinc-300"
        />
        <div className="p-2">
          <div className="mb-1.5 flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setMonthView(new Date(monthView.getFullYear(), monthView.getMonth() - 1, 1))}
              className="rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <p className="text-[11px] font-bold text-zinc-700 tracking-wide">
              {monthView.toLocaleString("en-US", { month: "long", year: "numeric" })}
            </p>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setMonthView(new Date(monthView.getFullYear(), monthView.getMonth() + 1, 1))}
              className="rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-7 text-center mb-0.5">
            {["S","M","T","W","T","F","S"].map((day, i) => (
              <span key={i} className="text-[9px] font-bold text-zinc-900 py-0.5">
                {day}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-0.5">
            {days.map((dateCell, index) =>
              dateCell ? (
                <button
                  key={dateCell}
                  type="button"
                  onClick={() => onChange(dateCell)}
                  className={`rounded py-0.5 text-[11px] font-medium transition-all ${
                    value === dateCell
                      ? "bg-zinc-900 text-white font-bold"
                      : dateCell === today
                        ? "border border-zinc-300 text-zinc-900 font-semibold"
                        : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                  }`}
                >
                  {new Date(`${dateCell}T00:00:00`).getDate()}
                </button>
              ) : (
                <span key={`empty-${index}`} />
              ),
            )}
          </div>
        </div>
      </div>
      {error ? <p className="text-[10px] text-rose-500">{error}</p> : null}
      {!isValidDateText(value) && value ? (
        <p className="text-[10px] text-zinc-600">Use YYYY-MM-DD format.</p>
      ) : null}
    </div>
  );
}