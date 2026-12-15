import type { Metadata } from "next";
import { ToastProvider } from "@/components/admin/Toaster";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | ADD MET Admin" }, robots: { index: false, follow: false } };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}
