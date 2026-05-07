"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, Check, ChevronDown, Clock3, UserRound } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { DatePicker } from "@/components/booking/DatePicker";
import { TimePicker } from "@/components/booking/TimePicker";
import { getRestaurantBookingDetails, type RestaurantBookingDetails } from "@/demo-data/restaurant";
import { bookingSchema, type BookingFormValues } from "@/lib/validations";

function isValidDateText(input: string) {
  const matched = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
  if (!matched) return false;
  const [, y, m, d] = matched;
  const check = new Date(Number(y), Number(m) - 1, Number(d));
  return (
    check.getFullYear() === Number(y) &&
    check.getMonth() === Number(m) - 1 &&
    check.getDate() === Number(d)
  );
}

function isValidTimeText(input: string) {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(input);
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api/v1";
const API_KEY = process.env.NEXT_PUBLIC_API_KEY ?? "";

function toMinutes(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

function toTimeText(minutes: number) {
  const normalized = ((minutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const hour = Math.floor(normalized / 60);
  const minute = normalized % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function buildNearbySlots(time: string) {
  if (!isValidTimeText(time)) return [];
  const center = toMinutes(time);
  const offsets = [-60, -30, 0, 30, 60];
  return offsets
    .map((offset) => center + offset)
    .filter((candidate) => candidate >= 0 && candidate < 24 * 60)
    .map((candidate) => toTimeText(candidate));
}

const OCCASIONS = [
  "Birthday", "Anniversary", "Wedding", "Engagement",
  "Baby Shower", "Graduation", "Corporate Event",
  "Date Night", "Holiday Celebration", "Other",
];

export function BookingForm() {
  const [dateValue, setDateValue] = useState("");
  const [timeValue, setTimeValue] = useState("");
  const [step, setStep] = useState(0);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState(300);
  const [restaurant, setRestaurant] = useState<RestaurantBookingDetails | null>(null);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [isFindingTable, setIsFindingTable] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [bookingRef, setBookingRef] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [occasionOpen, setOccasionOpen] = useState(false);
  const [selectedOccasion, setSelectedOccasion] = useState("");
  const [extraNotes, setExtraNotes] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    clearErrors,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      party_size: 2,
      reserved_at: "",
      guest_name: "",
      guest_mobile: "",
      guest_email: "",
      notes: "",
    },
  });

  const partySize = watch("party_size");
  const canFindTable = isValidDateText(dateValue) && isValidTimeText(timeValue) && Number(partySize) >= 1;

  const holdTimerText = useMemo(() => {
    const minutes = Math.floor(holdSecondsLeft / 60);
    const seconds = holdSecondsLeft % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }, [holdSecondsLeft]);

  const reservationPreviewDate = useMemo(() => {
    if (!isValidDateText(dateValue)) return "-";
    return new Date(`${dateValue}T00:00:00`).toLocaleDateString("en-GB", {
      weekday: "short", day: "2-digit", month: "short",
    });
  }, [dateValue]);

  const reservedAt = useMemo(() => {
    if (!isValidDateText(dateValue) || !isValidTimeText(timeValue)) return "";
    return new Date(`${dateValue}T${timeValue}:00`).toISOString();
  }, [dateValue, timeValue]);

  useEffect(() => {
    if (reservedAt) {
      setValue("reserved_at", reservedAt, { shouldValidate: true });
      return;
    }
    setValue("reserved_at", "", { shouldValidate: false });
    clearErrors("reserved_at");
  }, [clearErrors, reservedAt, setValue]);

 
  useEffect(() => {
    const parts = [];
    if (selectedOccasion) parts.push(`Occasion: ${selectedOccasion}`);
    if (extraNotes.trim()) parts.push(extraNotes.trim());
    setValue("notes", parts.join(" | "), { shouldValidate: false });
  }, [selectedOccasion, extraNotes, setValue]);

  const onSubmit = async (data: BookingFormValues) => {
    setSubmitError(null);
    try {
      const res = await fetch(`${API_URL}/public/reservations`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-API-Key": API_KEY },
        body: JSON.stringify({
          guest_name: data.guest_name,
          guest_phone: data.guest_mobile,
          guest_email: data.guest_email,
          party_size: data.party_size,
          reserved_at: data.reserved_at,
          notes: data.notes ?? "",
          channel: "web",
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? `Request failed (${res.status})`);
      }
      const booking = await res.json();
      setBookingRef(booking.id as string);
      setIsComplete(true);
      setDateValue(""); setTimeValue(""); setAvailableSlots([]); setStep(0);
      setSelectedOccasion(""); setExtraNotes("");
      reset({ party_size: 2, reserved_at: "", guest_name: "", guest_mobile: "", guest_email: "", notes: "" });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Booking failed. Please try again.");
    }
  };

  const handleFindTable = () => {
    if (!canFindTable || isFindingTable) return;
    setIsFindingTable(true);
    window.setTimeout(() => {
      setAvailableSlots(buildNearbySlots(timeValue));
      setIsFindingTable(false);
    }, 180);
  };

  const handleBack = () => setStep((prev) => Math.max(prev - 1, 0));
  const handleSelectSlot = (slot: string) => { setTimeValue(slot); setStep(1); };

  useEffect(() => {
    if (step !== 0) return;
    setAvailableSlots([]);
  }, [dateValue, partySize, step, timeValue]);

  useEffect(() => {
    if (step !== 1) { setHoldSecondsLeft(300); return; }
    setHoldSecondsLeft(300);
    const interval = window.setInterval(() => {
      setHoldSecondsLeft((previous) => {
        if (previous <= 1) { window.clearInterval(interval); return 0; }
        return previous - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [step]);

  useEffect(() => {
    let isMounted = true;
    getRestaurantBookingDetails().then((details) => { if (isMounted) setRestaurant(details); });
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!isComplete) return;
    const timer = window.setTimeout(() => setIsComplete(false), 2400);
    return () => window.clearTimeout(timer);
  }, [isComplete]);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto w-full max-w-xl space-y-3" noValidate>

      
      <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-1.5 shadow-sm">
        <div className="inline-flex items-center gap-1.5">
          <span className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${
            step === 1 ? "bg-zinc-900 text-white" : "bg-zinc-900 text-white"
          }`}>
            {step === 1 ? <Check className="h-2.5 w-2.5" /> : 1}
          </span>
          <span className={`text-[11px] font-medium ${step === 0 ? "text-zinc-700" : "text-zinc-400"}`}>Find a table</span>
        </div>
        <div className="h-px w-4 bg-zinc-200" />
        <div className="inline-flex items-center gap-1.5">
          <span className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${
            step === 1 ? "bg-zinc-900 text-white" : "border border-zinc-300 text-zinc-400"
          }`}>2</span>
          <span className={`text-[11px] font-medium ${step === 1 ? "text-zinc-700" : "text-zinc-400"}`}>Your details</span>
        </div>
      </div>

      
      {step === 1 ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-sm text-center">
          <p className="text-sm font-semibold text-zinc-700">You're almost done!</p>
          <div className="mt-1.5 flex items-center justify-center gap-2.5">
            <img
              src={restaurant?.imageUrl ?? "/demo-data/restaurant-placeholder.svg"}
              alt={restaurant?.name ?? "Restaurant"}
              className="h-9 w-9 rounded-lg object-cover grayscale"
            />
            <div className="text-left">
              <p className="text-xs font-bold text-zinc-800">{restaurant?.name ?? "Restaurant"}</p>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-zinc-500">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-3 w-3 text-zinc-900" />{reservationPreviewDate}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="h-3 w-3 text-zinc-900" />{timeValue || "-"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <UserRound className="h-3 w-3 text-zinc-900" />{partySize || "-"} guests
                </span>
              </div>
            </div>
          </div>
          {holdSecondsLeft > 0 ? (
            <p className="mt-1.5 flex items-center justify-center gap-1 text-[10px] text-zinc-600">
              <Clock3 className="h-3 w-3" />
              Seat held for <span className="font-bold text-zinc-900">{holdTimerText}</span> min
            </p>
          ) : (
            <p className="mt-1.5 text-[10px] font-medium text-rose-500">Hold expired. Please try again.</p>
          )}
        </div>
      ) : null}

      
      {isComplete && bookingRef ? (
        <div className="rounded-xl border border-zinc-900 bg-zinc-50 p-3 text-center text-xs text-zinc-900 shadow-sm">
          <div className="font-semibold">✅ Booking Confirmed!</div>
          <div>Ref: <span className="font-mono font-bold">#{bookingRef.slice(0, 8).toUpperCase()}</span></div>
          <div className="text-zinc-400 text-[10px]">Pending confirmation shortly.</div>
        </div>
      ) : null}

      {submitError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-600 shadow-sm text-center">{submitError}</div>
      ) : null}

      <div key={step} className="space-y-3">

        
        {step === 0 ? (
          <div className="flex gap-5 items-start">

            
            <div className="w-[56%] shrink-0">
              <DatePicker
                id="reservation_date"
                label="Reservation Date"
                value={dateValue}
                onChange={setDateValue}
                error={!reservedAt && errors.reserved_at ? errors.reserved_at.message : undefined}
              />
            </div>

            
            <div className="flex-1 flex flex-col gap-2.5 pt-0.5">
              <TimePicker
                id="reservation_time"
                label="Reservation Time"
                value={timeValue}
                onChange={setTimeValue}
                error={!reservedAt && errors.reserved_at ? errors.reserved_at.message : undefined}
              />
              <div className="space-y-1">
                <label htmlFor="party_size" className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Guests</label>
                <div className="relative">
                  <select
                    id="party_size"
                    aria-label="Guest Number"
                    {...register("party_size", { setValueAs: (value) => Number(value) })}
                    className="w-full appearance-none rounded-xl border border-zinc-200 bg-white px-3 py-2 pr-8 text-xs font-medium text-zinc-700 outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-100 shadow-sm"
                  >
                    {Array.from({ length: 20 }, (_, i) => i + 1).map((size) => (
                      <option key={size} value={size}>{size} {size === 1 ? "person" : "people"}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-900" />
                </div>
                {errors.party_size ? <p className="text-[10px] text-rose-500">{errors.party_size.message}</p> : null}
              </div>
              <button
                type="button"
                onClick={handleFindTable}
                disabled={!canFindTable || isFindingTable}
                className="w-full rounded-xl bg-zinc-900 py-2 text-xs font-bold text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 shadow-sm"
              >
                {isFindingTable ? "Checking..." : "Find a Table"}
              </button>
              {availableSlots.length > 0 ? (
                <div className="space-y-1">
                  <p className="text-[10px] text-zinc-400">Available near {timeValue}</p>
                  <div className="grid grid-cols-2 gap-1">
                    {availableSlots.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => handleSelectSlot(slot)}
                        className="rounded-lg border border-zinc-200 bg-white py-1.5 text-[11px] font-semibold text-zinc-900 hover:bg-zinc-50 transition-colors"
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        
        {step === 1 ? (
          <div className="space-y-2.5">

            
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label htmlFor="guest_name" className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Name</label>
                <input
                  id="guest_name"
                  aria-label="Guest Name"
                  {...register("guest_name")}
                  className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-700 outline-none placeholder:text-zinc-300 focus:border-zinc-900 focus:ring-1 focus:ring-zinc-100 shadow-sm"
                  placeholder="Alex Morgan"
                />
                {errors.guest_name ? <p className="text-[10px] text-rose-500">{errors.guest_name.message}</p> : null}
              </div>
              <div className="space-y-1">
                <label htmlFor="guest_mobile" className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Mobile</label>
                <input
                  id="guest_mobile"
                  aria-label="Guest Mobile"
                  {...register("guest_mobile")}
                  className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-700 outline-none placeholder:text-zinc-300 focus:border-zinc-900 focus:ring-1 focus:ring-zinc-100 shadow-sm"
                  placeholder="2065551234"
                />
                {errors.guest_mobile ? <p className="text-[10px] text-rose-500">{errors.guest_mobile.message}</p> : null}
              </div>
            </div>

            
            <div className="space-y-1">
              <label htmlFor="guest_email" className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Email</label>
              <input
                id="guest_email"
                aria-label="Guest Email"
                type="email"
                {...register("guest_email")}
                className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-700 outline-none placeholder:text-zinc-300 focus:border-zinc-900 focus:ring-1 focus:ring-zinc-100 shadow-sm"
                placeholder="you@example.com"
              />
              {errors.guest_email ? <p className="text-[10px] text-rose-500">{errors.guest_email.message}</p> : null}
            </div>

            <div className="rounded-lg border border-zinc-200 bg-white shadow-sm overflow-hidden">
              <button
                type="button"
                onClick={() => setOccasionOpen((o) => !o)}
                className="flex w-full items-center justify-between px-3 py-2 text-left"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-zinc-600">Special Occasion?</span>
                  {selectedOccasion && (
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-900">{selectedOccasion}</span>
                  )}
                </div>
                <span className="text-base font-light text-zinc-400 leading-none">{occasionOpen ? "−" : "+"}</span>
              </button>
              {occasionOpen && (
                <div className="border-t border-zinc-100 px-3 pb-3 pt-2">
                  <div className="flex flex-wrap gap-1.5">
                    {OCCASIONS.map((o) => (
                      <button
                        key={o}
                        type="button"
                        onClick={() => setSelectedOccasion(selectedOccasion === o ? "" : o)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          selectedOccasion === o
                            ? "border-zinc-900 bg-zinc-900 text-white"
                            : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-900 hover:text-zinc-900"
                        }`}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Anything else */}
            <div className="space-y-1">
              <label htmlFor="extra_notes" className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                Anything else? <span className="normal-case font-normal text-zinc-400">(optional)</span>
              </label>
              <textarea
                id="extra_notes"
                rows={2}
                value={extraNotes}
                onChange={(e) => setExtraNotes(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-700 outline-none placeholder:text-zinc-300 focus:border-zinc-900 focus:ring-1 focus:ring-zinc-100 shadow-sm"
                placeholder="Seating preferences, accessibility needs, special requests..."
              />
            </div>

            {/* Back + Confirm — no arrow on Back */}
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={handleBack}
                className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 hover:border-zinc-300 shadow-sm transition-colors"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !reservedAt}
                className="rounded-lg bg-zinc-900 px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 shadow-sm"
              >
                {isSubmitting ? "Submitting..." : "Confirm Reservation"}
              </button>
            </div>

          </div>
        ) : null}

      </div>

      <input type="hidden" {...register("reserved_at")} />
      <input type="hidden" {...register("notes")} />

    </form>
  );
}