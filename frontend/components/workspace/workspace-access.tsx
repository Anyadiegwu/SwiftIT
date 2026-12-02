"use client";

import { createContext, type ReactNode, useContext } from "react";
import { useAuthGuard } from "@/lib/queries/use-auth-guard";

type WorkspaceAccess = ReturnType<typeof useAuthGuard>;

const WorkspaceAccessContext = createContext<WorkspaceAccess | null>(null);

export function WorkspaceAccessProvider({ children }: { children: ReactNode }) {
  const access = useAuthGuard("workspace");

  return (
    <WorkspaceAccessContext.Provider value={access}>
      {children}
    </WorkspaceAccessContext.Provider>
  );
}

export function useWorkspaceAccess() {
  const access = useContext(WorkspaceAccessContext);
  if (!access) {
    throw new Error(
      "useWorkspaceAccess must be used within WorkspaceAccessProvider",
    );
  }
  return access;
}

export function WorkspacePageGate({ children }: { children: ReactNode }) {
  const { user, isReady, hasError } = useWorkspaceAccess();

  if (hasError || !isReady || !user) {
    return null;
  }

  return children;
}
