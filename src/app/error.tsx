"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="grid min-h-screen place-items-center bg-navy-900 px-6 text-center text-white">
      <div>
        <p className="font-mono text-[12px] uppercase tracking-[0.2em] text-gold-400">Error</p>
        <h1 className="mt-4 text-3xl font-semibold">Something went wrong</h1>
        <p className="mt-3 text-white/65">Please try again. If the problem continues, call +91 88794 30795.</p>
        <button onClick={reset} className="mt-8 min-h-11 rounded-[3px] bg-gold-400 px-5 font-semibold text-navy-900">Try again</button>
      </div>
    </section>
  );
}
