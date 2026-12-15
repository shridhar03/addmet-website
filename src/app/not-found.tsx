import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <section className="grid min-h-screen place-items-center bg-navy-900 px-6 pt-24 text-center text-white">
      <div>
        <p className="font-mono text-[12px] uppercase tracking-[0.2em] text-gold-400">404</p>
        <h1 className="mt-4 text-4xl font-semibold">Page not found</h1>
        <p className="mt-4 text-white/65">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
        <div className="mt-8 flex justify-center gap-3"><ButtonLink href="/">Home</ButtonLink><ButtonLink href="/contact" variant="outline-light">Contact</ButtonLink></div>
      </div>
    </section>
  );
}
