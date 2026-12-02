import type { Metadata } from "next";
import { NewChatView } from "@/components/chat/new-chat-view";
import { WorkspacePageGate } from "@/components/workspace/workspace-access";

export const metadata: Metadata = {
  title: "New chat",
};

export default function NewChatPage() {
  return (
    <WorkspacePageGate>
      <NewChatView />
    </WorkspacePageGate>
  );
}
