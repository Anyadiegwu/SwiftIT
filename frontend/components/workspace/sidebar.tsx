"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Wordmark } from "@/components/brand/wordmark";
import { Button, buttonStyles } from "@/components/ui/button";
import { signOut } from "@/lib/api/auth";
import { useChatSessions } from "@/lib/queries/use-chat";

type SidebarProps = {
  email: string;
  onNavigate: () => void;
};

export function Sidebar({ email, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: sessions, isPending, isError } = useChatSessions();

  async function handleSignOut() {
    await signOut().catch(() => undefined);
    queryClient.clear();
    router.replace("/sign-in");
  }

  return (
    <nav
      aria-label="Workspace"
      className="flex h-full w-72 flex-col gap-6 border-r border-line bg-paper p-4"
    >
      <Link href="/chat" onClick={onNavigate} className="px-2 pt-2">
        <Wordmark />
      </Link>
      <Link
        href="/chat"
        onClick={onNavigate}
        className={buttonStyles("primary")}
      >
        New chat
      </Link>
      <div className="flex min-h-0 flex-1 flex-col gap-2">
        <h2 className="px-2 text-sm font-semibold text-slate">History</h2>
        <div className="-mx-1 flex-1 overflow-y-auto px-1">
          {isPending ? (
            <p className="px-2 text-sm text-slate">Loading history</p>
          ) : null}
          {isError ? (
            <p role="alert" className="px-2 text-sm text-danger">
              Could not load your history.
            </p>
          ) : null}
          {sessions && sessions.length === 0 ? (
            <p className="px-2 text-sm text-slate">
              Your conversations will appear here.
            </p>
          ) : null}
          <ul className="flex flex-col gap-0.5">
            {sessions?.map((session) => {
              const href = `/chat/${session.id}`;
              const isActive = pathname === href;
              return (
                <li key={session.id}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={isActive ? "page" : undefined}
                    className={`block truncate rounded-lg px-3 py-2 text-sm ${isActive ? "bg-ink/8 font-semibold text-ink" : "text-slate hover:bg-ink/5 hover:text-ink"}`}
                  >
                    {session.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div className="flex flex-col gap-1 border-t border-line pt-4">
        <Link
          href="/profile"
          onClick={onNavigate}
          aria-current={pathname === "/profile" ? "page" : undefined}
          className={`rounded-lg px-3 py-2 text-sm ${pathname === "/profile" ? "bg-ink/8 font-semibold text-ink" : "text-slate hover:bg-ink/5 hover:text-ink"}`}
        >
          Edit profile
        </Link>
        <Button
          unstyled
          onClick={handleSignOut}
          className="rounded-lg px-3 py-2 text-left text-sm text-slate hover:bg-ink/5 hover:text-ink"
        >
          Sign out
        </Button>
        <p className="truncate px-3 pt-2 text-xs text-slate">{email}</p>
      </div>
    </nav>
  );
}
