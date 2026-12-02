"use client";

import Image from "next/image";
import { type ReactNode, useState } from "react";
import { menuIcon } from "@/asset/icon";
import { LogoMark } from "@/components/brand/logo-mark";
import { Button } from "@/components/ui/button";
import { ScreenLoader } from "@/components/ui/screen-loader";
import { Sidebar } from "@/components/workspace/sidebar";
import { useWorkspaceAccess } from "@/components/workspace/workspace-access";

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const { user, isReady, hasError } = useWorkspaceAccess();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const showWorkspace = isReady && user !== undefined;

  return (
    <div className="relative h-dvh bg-canvas">
      {!isReady && !hasError ? (
        <div className="fixed inset-0 z-50">
          <ScreenLoader />
        </div>
      ) : null}
      {hasError ? (
        <p role="alert" className="p-8 text-center text-danger">
          We could not reach the server. Refresh the page to try again.
        </p>
      ) : null}
      <div
        className={`h-full flex-col lg:flex-row ${showWorkspace ? "flex" : "hidden"}`}
      >
        <header className="flex items-center justify-between border-b border-line bg-paper px-4 py-3 lg:hidden">
          <LogoMark className="size-8" />
          <Button
            variant="ghost"
            size="icon"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            aria-controls="workspace-sidebar"
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            <Image src={menuIcon} alt="" className="size-5" />
          </Button>
        </header>
        {showWorkspace ? (
          <div
            id="workspace-sidebar"
            className={`${isMenuOpen ? "fixed inset-0 z-30 flex" : "hidden"} lg:static lg:flex lg:shrink-0`}
          >
            <Sidebar
              email={user.email}
              onNavigate={() => setIsMenuOpen(false)}
            />
            <Button
              unstyled
              aria-label="Close menu"
              onClick={() => setIsMenuOpen(false)}
              className="flex-1 bg-ink/40 lg:hidden"
            />
          </div>
        ) : null}
        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
