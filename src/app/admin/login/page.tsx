import { AuthCard } from "@/components/admin/AuthCard";
import { LoginForm } from "./LoginForm";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthCard title="Sign in">
      {isSupabaseConfigured ? <LoginForm /> : <p className="text-[14px] text-ink/70">Supabase is not configured. Set the environment variables described in the README.</p>}
    </AuthCard>
  );
}
