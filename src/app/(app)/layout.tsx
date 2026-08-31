import type { ReactNode } from "react";
import { DesktopNav, MobileNav } from "@/components/nav";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <DesktopNav />
      <div className="flex-1 pb-16 md:pb-0">{children}</div>
      <MobileNav />
    </div>
  );
}
