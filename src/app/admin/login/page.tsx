import { redirect } from "next/navigation";
import { AuthCard } from "@/components/admin/AuthCard";
import { isDbConfigured } from "@/lib/db/mysql";
import { getSession } from "@/lib/auth/session";
import { enrollmentFor } from "@/lib/auth/mfa";
import { LoginForm } from "./LoginForm";
import type { LoginState } from "./actions";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; setup?: string }> }) {
  if (!isDbConfigured) {
    return <AuthCard title="Sign in"><p className="text-[14px] text-ink/70">The database is not configured yet. Set the DB_* environment variables described in docs/DEPLOYMENT.md.</p></AuthCard>;
  }
  // Pick up a half-finished sign-in (password done, code not yet entered).
  const s = await getSession();
  if (s?.aal === 2) {
    const next = (await searchParams).next;
    redirect(next && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
  }
  let initial: LoginState = { step: "password" };
  if (s?.aal === 1) {
    initial = s.pending_factor_id
      ? { step: "mfa-enroll", enrollment: await enrollmentFor(s.pending_factor_id, s.email).catch(() => null as never) }
      : { step: "mfa-verify" };
    if (initial.step === "mfa-enroll" && !initial.enrollment) initial = { step: "password" };
  }
  const justCreated = (await searchParams).setup === "1" && initial.step === "password";
  return (
    <AuthCard title="Sign in">
      {justCreated && <p className="mb-5 border border-green-200 bg-green-50 px-4 py-3 text-[14px] text-green-800">Account created. Sign in now; next you&apos;ll set up the code app on your phone.</p>}
      <LoginForm initial={initial} />
    </AuthCard>
  );
}
