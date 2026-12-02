"use client";

import Link from "next/link";
import { useState } from "react";
import { Composer } from "@/components/chat/composer";
import {
  MessageBubble,
  ThinkingIndicator,
} from "@/components/chat/message-bubble";
import { ScrollAnchor } from "@/components/chat/scroll-anchor";
import { buttonStyles } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import type { ChatDocument } from "@/lib/api/types";
import {
  useChatSession,
  useRemoveChatDocument,
  useSendChatMessage,
  useUploadChatDocuments,
} from "@/lib/queries/use-chat";

export function ChatSessionView({ sessionId }: { sessionId: string }) {
  const { data: session, isPending, error } = useChatSession(sessionId);
  const sendMessage = useSendChatMessage(sessionId);
  const uploadDocuments = useUploadChatDocuments(sessionId);
  const removeDocument = useRemoveChatDocument(sessionId);
  const [pendingMessage, setPendingMessage] = useState<{
    content: string;
    pastedText: string | null;
    documents: ChatDocument[];
  } | null>(null);

  async function handleSend(
    content: string,
    pastedText: string | null,
    files: File[],
    documents: ChatDocument[],
  ) {
    setPendingMessage({ content, pastedText, documents });
    try {
      let attachments = documents;
      if (files.length > 0) {
        attachments = [
          ...attachments,
          ...(await uploadDocuments.mutateAsync(files)),
        ];
        setPendingMessage({ content, pastedText, documents: attachments });
      }
      await sendMessage.mutateAsync({
        content,
        pastedText,
        documentIds: attachments.map((document) => document.id),
      });
    } finally {
      setPendingMessage(null);
    }
  }

  async function handleUploadDocuments(files: File[]) {
    return uploadDocuments.mutateAsync(files);
  }

  async function handleRemoveDocument(documentId: string) {
    await removeDocument.mutateAsync(documentId);
  }

  if (isPending) {
    return <p className="p-8 text-slate">Loading conversation</p>;
  }

  if (error || !session) {
    const isMissing = error instanceof ApiError && error.status === 404;
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
        <p role="alert" className="text-ink">
          {isMissing
            ? "This conversation does not exist or was removed."
            : "We could not load this conversation."}
        </p>
        <Link href="/chat" className={buttonStyles("primary")}>
          Start a new chat
        </Link>
      </div>
    );
  }

  const messageDocumentIds = new Set(
    session.messages.flatMap((message) =>
      message.documents.map((document) => document.id),
    ),
  );
  const pendingDocuments = session.documents.filter(
    (document) => !messageDocumentIds.has(document.id),
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <h1 className="sr-only">{session.title}</h1>
          {session.messages.map((message) => (
            <MessageBubble
              key={message.id}
              author={message.role}
              content={message.content}
              pastedText={message.pastedText}
              documents={message.documents}
            />
          ))}
          {pendingMessage ? (
            <>
              <MessageBubble
                author="user"
                content={pendingMessage.content}
                pastedText={pendingMessage.pastedText}
                documents={pendingMessage.documents}
              />
              <ThinkingIndicator />
            </>
          ) : null}
          <ScrollAnchor
            key={`${session.messages.length}-${pendingMessage?.content ?? ""}`}
          />
        </div>
      </div>
      <div className="mx-auto w-full max-w-3xl px-6 pb-6">
        <Composer
          onSend={handleSend}
          documents={session.documents}
          pendingDocuments={pendingDocuments}
          onUploadDocuments={handleUploadDocuments}
          onRemoveDocument={handleRemoveDocument}
          disabled={pendingMessage !== null}
        />
      </div>
    </div>
  );
}
