import { request } from "@/lib/api/client";
import type {
  ChatDocument,
  ChatExchange,
  ChatSession,
  ChatSessionSummary,
} from "@/lib/api/types";

export const chatSessionsKey = ["chat", "sessions"] as const;

export function chatSessionKey(sessionId: string) {
  return ["chat", "session", sessionId] as const;
}

export function fetchChatSessions(): Promise<ChatSessionSummary[]> {
  return request<ChatSessionSummary[]>("/chat/sessions");
}

export function fetchChatSession(sessionId: string): Promise<ChatSession> {
  return request<ChatSession>(`/chat/sessions/${sessionId}`);
}

export type ChatSubmission = {
  content: string;
  pastedText: string | null;
  files: File[];
};

export function createChatSession(input: ChatSubmission): Promise<ChatSession> {
  if (input.files.length > 0) {
    const formData = new FormData();
    formData.append("content", input.content);
    if (input.pastedText) {
      formData.append("pasted_text", input.pastedText);
    }
    for (const file of input.files) {
      formData.append("files", file);
    }
    return request<ChatSession>("/chat/sessions/with-documents", {
      method: "POST",
      formData,
    });
  }
  return request<ChatSession>("/chat/sessions", {
    method: "POST",
    body: { content: input.content, pastedText: input.pastedText },
  });
}

export function sendChatMessage(
  sessionId: string,
  content: string,
  pastedText: string | null,
  documentIds: string[],
): Promise<ChatExchange> {
  return request<ChatExchange>(`/chat/sessions/${sessionId}/messages`, {
    method: "POST",
    body: { content, pastedText, documentIds },
  });
}

export function uploadChatDocuments(
  sessionId: string,
  files: File[],
): Promise<ChatDocument[]> {
  const formData = new FormData();
  for (const file of files) {
    formData.append("files", file);
  }
  return request<ChatDocument[]>(`/chat/sessions/${sessionId}/documents`, {
    method: "POST",
    formData,
  });
}

export function removeChatDocument(
  sessionId: string,
  documentId: string,
): Promise<void> {
  return request<void>(`/chat/sessions/${sessionId}/documents/${documentId}`, {
    method: "DELETE",
  });
}
