import { requireAdmin } from "@/lib/auth/admin";
import { AdminHeader } from "@/components/admin/ui";
import { SecuritySettings } from "@/components/admin/SecuritySettings";

export const metadata = { title: "Security" };

export default async function SecurityPage() {
  const { user } = await requireAdmin();
  return (
    <>
      <AdminHeader title="Security" description="Two-factor authentication protects the admin panel: signing in needs your password and a 6-digit code from your phone." />
      <SecuritySettings email={user.email ?? ""} />
    </>
  );
}
