import { WorkspaceAccessProvider } from "@/components/workspace/workspace-access";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";

export default function WorkspaceLayout({ children }: LayoutProps<"/">) {
  return (
    <WorkspaceAccessProvider>
      <WorkspaceShell>{children}</WorkspaceShell>
    </WorkspaceAccessProvider>
  );
}
