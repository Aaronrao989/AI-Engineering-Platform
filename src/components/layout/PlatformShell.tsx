"use client";

import { usePathname } from "next/navigation";
import { TopBar } from "./TopBar";
import { AssistantPanel } from "./AssistantPanel";

export function PlatformShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="platform-shell">
      <TopBar />
      <div className="platform-body">
        <main className="platform-main">{children}</main>
        {/* The full assistant page already is a chat. */}
        {pathname !== "/platform/assistant" && <AssistantPanel />}
      </div>
    </div>
  );
}
