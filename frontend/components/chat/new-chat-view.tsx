"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Composer } from "@/components/chat/composer";
import {
  MessageBubble,
  ThinkingIndicator,
} from "@/components/chat/message-bubble";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/client";
import type { ChatDocument } from "@/lib/api/types";
import { useCreateChatSession } from "@/lib/queries/use-chat";

const suggestions = [
  "Review my resume for a backend engineer role",
  "Write a cover letter for a role I found",
  "Help me prepare for an interview",
];

export function NewChatView() {
  const router = useRouter();
  const createSession = useCreateChatSession();
  const [pendingMessage, setPendingMessage] = useState<{
    content: string;
    pastedText: string | null;
    files: File[];
    documents: ChatDocument[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSend(
    content: string,
    pastedText: string | null,
    files: File[],
    documents: ChatDocument[],
  ) {
    setError(null);
    setPendingMessage({ content, pastedText, files, documents });
    try {
      const session = await createSession.mutateAsync({
        content,
        pastedText,
        files,
      });
      router.push(`/chat/${session.id}`);
    } catch (sendError) {
      setPendingMessage(null);
      throw sendError;
    }
  }

  function handleSuggestion(content: string) {
    void handleSend(content, null, [], []).catch((sendError: unknown) => {
      setError(getErrorMessage(sendError));
    });
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-6 py-8">
        {pendingMessage ? (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
            <MessageBubble
              author="user"
              content={pendingMessage.content}
              pastedText={pendingMessage.pastedText}
              documents={[
                ...pendingMessage.documents,
                ...pendingMessage.files.map((file) => ({
                  fileName: file.name,
                })),
              ]}
            />
            <ThinkingIndicator />
          </div>
        ) : (
          <div className="mx-auto flex h-full w-full max-w-3xl flex-col justify-center gap-8">
            <h1 className="font-serif text-5xl leading-tight">
              What are you applying for?
            </h1>
            <ul className="flex flex-wrap gap-3">
              {suggestions.map((suggestion) => (
                <li key={suggestion}>
                  <Button
                    variant="secondary"
                    size="compact"
                    onClick={() => handleSuggestion(suggestion)}
                    className="rounded-full font-normal"
                  >
                    {suggestion}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="mx-auto w-full max-w-3xl px-6 pb-6">
        {error ? (
          <p role="alert" className="mb-3 text-sm text-danger">
            {error}
          </p>
        ) : null}
        <Composer onSend={handleSend} disabled={pendingMessage !== null} />
      </div>
    </div>
  );
}
