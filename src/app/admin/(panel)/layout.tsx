import { requireAdmin } from "@/lib/auth/admin";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdmin(); // server-side authorization for every admin page
  return <AdminShell email={user.email ?? ""}>{children}</AdminShell>;
}
