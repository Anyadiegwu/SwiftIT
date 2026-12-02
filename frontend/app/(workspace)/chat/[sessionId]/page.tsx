import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatSessionView } from "@/components/chat/chat-session-view";
import { WorkspacePageGate } from "@/components/workspace/workspace-access";

export const metadata: Metadata = {
  title: "Conversation",
};

async function SessionContent({
  params,
}: {
  params: PageProps<"/chat/[sessionId]">["params"];
}) {
  const { sessionId } = await params;
  return <ChatSessionView sessionId={sessionId} />;
}

export default function ChatSessionPage({
  params,
}: PageProps<"/chat/[sessionId]">) {
  return (
    <WorkspacePageGate>
      <Suspense
        fallback={<p className="p-8 text-slate">Loading conversation</p>}
      >
        <SessionContent params={params} />
      </Suspense>
    </WorkspacePageGate>
  );
}
