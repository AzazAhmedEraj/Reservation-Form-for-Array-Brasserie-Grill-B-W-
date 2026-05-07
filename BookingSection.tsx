import { BookingForm } from "@/components/booking/BookingForm";

export function BookingSection() {
  return (
    <section id="booking" className="scroll-mt-20 py-4 sm:py-6" aria-label="Booking section">
      <div className="mx-auto max-w-lg">
        <div className="overflow-hidden rounded-2xl border border-zinc-200 shadow-lg">

         
          <div className="relative h-44 w-full overflow-hidden sm:h-52">
            <img
              src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200&auto=format&fit=crop&q=80"
              alt="Restaurant ambiance"
              className="h-full w-full object-cover grayscale"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/40 to-black/70" />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-300">Welcome to</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight drop-shadow-md sm:text-3xl">Array Brasserie & Grill</h2>
              <p className="mt-1 text-xs text-zinc-400 tracking-wide">Fine dining · Reservations</p>
            </div>
          </div>


          <div className="bg-white px-5 py-4 sm:px-7 sm:py-5">
            <div className="mb-3 text-center">
              <h3 className="text-base font-semibold text-zinc-800 uppercase tracking-tight">Make A Reservation</h3>
              <p className="text-xs text-zinc-400 mt-0.5">Choose your preferred date and time, and we will have your table ready.</p>
            </div>
            <BookingForm />
          </div>

        </div>
      </div>
    </section>
  );
}