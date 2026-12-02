import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  chatSessionKey,
  chatSessionsKey,
  createChatSession,
  fetchChatSession,
  fetchChatSessions,
  removeChatDocument,
  sendChatMessage,
  uploadChatDocuments,
} from "@/lib/api/chat";
import type { ChatSession } from "@/lib/api/types";

export function useChatSessions() {
  return useQuery({
    queryKey: chatSessionsKey,
    queryFn: fetchChatSessions,
  });
}

export function useChatSession(sessionId: string) {
  return useQuery({
    queryKey: chatSessionKey(sessionId),
    queryFn: () => fetchChatSession(sessionId),
  });
}

export function useCreateChatSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createChatSession,
    onSuccess: (session) => {
      queryClient.setQueryData(chatSessionKey(session.id), session);
      void queryClient.invalidateQueries({ queryKey: chatSessionsKey });
    },
  });
}

export function useSendChatMessage(sessionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      content,
      pastedText,
      documentIds,
    }: {
      content: string;
      pastedText: string | null;
      documentIds: string[];
    }) => sendChatMessage(sessionId, content, pastedText, documentIds),
    onSuccess: (exchange) => {
      queryClient.setQueryData<ChatSession>(
        chatSessionKey(sessionId),
        (session) =>
          session
            ? {
                ...session,
                messages: [
                  ...session.messages,
                  exchange.userMessage,
                  exchange.assistantMessage,
                ],
              }
            : session,
      );
      void queryClient.invalidateQueries({ queryKey: chatSessionsKey });
    },
  });
}

export function useUploadChatDocuments(sessionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (files: File[]) => uploadChatDocuments(sessionId, files),
    onSuccess: (documents) => {
      queryClient.setQueryData<ChatSession>(
        chatSessionKey(sessionId),
        (session) =>
          session
            ? { ...session, documents: [...session.documents, ...documents] }
            : session,
      );
      void queryClient.invalidateQueries({ queryKey: chatSessionsKey });
    },
  });
}

export function useRemoveChatDocument(sessionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (documentId: string) =>
      removeChatDocument(sessionId, documentId),
    onSuccess: (_, documentId) => {
      queryClient.setQueryData<ChatSession>(
        chatSessionKey(sessionId),
        (session) =>
          session
            ? {
                ...session,
                documents: session.documents.filter(
                  (document) => document.id !== documentId,
                ),
              }
            : session,
      );
      void queryClient.invalidateQueries({ queryKey: chatSessionsKey });
    },
  });
}
