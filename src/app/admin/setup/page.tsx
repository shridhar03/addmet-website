import { notFound } from "next/navigation";
import { AuthCard } from "@/components/admin/AuthCard";
import { setupAllowed } from "./actions";
import { SetupForm } from "./SetupForm";

export const metadata = { title: "Create admin account" };
export const dynamic = "force-dynamic";

/** One-time page to create the first admin. Needs the secret link and stops working once an admin exists. */
export default async function SetupPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!(await setupAllowed(token).catch(() => false))) notFound();
  return (
    <AuthCard title="Create the admin account">
      <p className="mb-5 text-[14px] text-ink/70">This page works once. After you create the account it closes, and you sign in with your password and a code from your phone.</p>
      <SetupForm token={token!} />
    </AuthCard>
  );
}
