"use client";

import {
  type ChangeEvent,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/client";
import type { ChatDocument } from "@/lib/api/types";

const MAX_DOCUMENT_BYTES = 1024 * 1024;
const MAX_DOCUMENTS = 5;
const PASTED_TEXT_THRESHOLD = 4000;
const MAX_PASTED_TEXT_LENGTH = 60_000;
const MAX_MESSAGE_LENGTH = 4000;
const allowedExtensions = [".pdf", ".docx", ".md", ".txt"];

type ComposerProps = {
  onSend: (
    content: string,
    pastedText: string | null,
    files: File[],
    documents: ChatDocument[],
  ) => Promise<void>;
  documents?: ChatDocument[];
  pendingDocuments?: ChatDocument[];
  onUploadDocuments?: (files: File[]) => Promise<ChatDocument[]>;
  onRemoveDocument?: (documentId: string) => Promise<void>;
  disabled?: boolean;
  placeholder?: string;
};

export function Composer({
  onSend,
  documents = [],
  pendingDocuments = [],
  onUploadDocuments,
  onRemoveDocument,
  disabled = false,
  placeholder = "Ask about a role, a cover letter or an interview",
}: ComposerProps) {
  const inputId = useId();
  const modalTitleId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState("");
  const [pastedText, setPastedText] = useState("");
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [queuedDocuments, setQueuedDocuments] =
    useState<ChatDocument[]>(pendingDocuments);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const visibleDocuments = [
    ...new Map(
      [...documents, ...queuedDocuments].map((document) => [
        document.id,
        document,
      ]),
    ).values(),
  ];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (isModalOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isModalOpen && dialog.open) {
      dialog.close();
    }
  }, [isModalOpen]);

  function resizeTextarea(textarea: HTMLTextAreaElement) {
    textarea.style.height = "auto";
    const rootFontSize = Number.parseFloat(
      window.getComputedStyle(document.documentElement).fontSize,
    );
    textarea.style.height = `${textarea.scrollHeight / (rootFontSize || 16)}rem`;
  }

  function validateFiles(files: File[]): string | null {
    if (
      visibleDocuments.length + queuedFiles.length + files.length >
      MAX_DOCUMENTS
    ) {
      return `A chat can contain up to ${MAX_DOCUMENTS} documents.`;
    }
    for (const file of files) {
      if (
        !allowedExtensions.some((extension) =>
          file.name.toLowerCase().endsWith(extension),
        )
      ) {
        return "Choose a PDF, DOCX, Markdown, or text file.";
      }
      if (file.size > MAX_DOCUMENT_BYTES) {
        return "Each document must be 1 MB or smaller.";
      }
    }
    return null;
  }

  function handleFilesChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    setModalError(validateFiles(files));
    setSelectedFiles(files);
  }

  async function addDocuments() {
    if (selectedFiles.length === 0) {
      setModalError("Choose at least one document.");
      return;
    }
    const problem = validateFiles(selectedFiles);
    if (problem) {
      setModalError(problem);
      return;
    }
    setModalError(null);
    if (!onUploadDocuments) {
      setQueuedFiles((current) => [...current, ...selectedFiles]);
      setSelectedFiles([]);
      setIsModalOpen(false);
      return;
    }
    setIsUploading(true);
    try {
      const added = await onUploadDocuments(selectedFiles);
      setQueuedDocuments((current) => [...current, ...added]);
      setSelectedFiles([]);
      setIsModalOpen(false);
    } catch (failure) {
      setModalError(getErrorMessage(failure));
    } finally {
      setIsUploading(false);
    }
  }

  async function removeDocument(documentId: string) {
    if (!onRemoveDocument) {
      return;
    }
    setError(null);
    try {
      await onRemoveDocument(documentId);
      setQueuedDocuments((current) =>
        current.filter((document) => document.id !== documentId),
      );
    } catch (failure) {
      setError(getErrorMessage(failure));
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const text = event.clipboardData.getData("text");
    const selectionLength =
      event.currentTarget.selectionEnd - event.currentTarget.selectionStart;
    const nextDraftLength = draft.length - selectionLength + text.length;
    if (
      text.length <= PASTED_TEXT_THRESHOLD &&
      nextDraftLength <= MAX_MESSAGE_LENGTH
    ) {
      return;
    }
    event.preventDefault();
    if (
      pastedText.length + text.length + (pastedText ? 1 : 0) >
      MAX_PASTED_TEXT_LENGTH
    ) {
      setError("Pasted text must be 60,000 characters or fewer.");
      return;
    }
    setError(null);
    setPastedText((current) => (current ? `${current}\n${text}` : text));
  }

  async function submit() {
    const content = draft.trim();
    if (!content && !pastedText.trim()) {
      return;
    }
    if (disabled || isSending) {
      return;
    }
    setError(null);
    setIsSending(true);
    try {
      await onSend(content, pastedText || null, queuedFiles, queuedDocuments);
      setDraft("");
      setPastedText("");
      setQueuedFiles([]);
      setQueuedDocuments([]);
    } catch (failure) {
      setError(getErrorMessage(failure));
    } finally {
      setIsSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submit();
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      {queuedDocuments.map((document) => (
        <div
          key={document.id}
          className="flex items-center justify-between gap-3 rounded-lg border border-line bg-paper px-3 py-2 text-sm"
        >
          <span className="truncate text-ink">{document.fileName}</span>
          {onRemoveDocument ? (
            <Button
              variant="ghost"
              size="compact"
              aria-label={`Remove ${document.fileName}`}
              onClick={() => void removeDocument(document.id)}
            >
              Remove
            </Button>
          ) : null}
        </div>
      ))}
      {queuedFiles.map((file, index) => (
        <div
          key={`${file.name}-${file.lastModified}-${index}`}
          className="flex items-center justify-between gap-3 rounded-lg border border-line bg-paper px-3 py-2 text-sm"
        >
          <span className="truncate text-ink">{file.name} · ready to add</span>
          <Button
            variant="ghost"
            size="compact"
            aria-label={`Remove ${file.name}`}
            onClick={() =>
              setQueuedFiles((current) =>
                current.filter((_, item) => item !== index),
              )
            }
          >
            Remove
          </Button>
        </div>
      ))}
      {pastedText ? (
        <div className="rounded-xl border border-line bg-paper p-3">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-medium text-ink">
              Pasted text · {pastedText.length.toLocaleString()} characters
            </span>
            <Button
              variant="ghost"
              size="compact"
              onClick={() => setPastedText("")}
            >
              Remove
            </Button>
          </div>
          <details className="mt-2 text-sm text-slate">
            <summary className="cursor-pointer">Preview pasted text</summary>
            <pre className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap break-words font-sans">
              {pastedText}
            </pre>
          </details>
        </div>
      ) : null}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 rounded-2xl border border-line bg-paper p-2 focus-within:border-ink/40"
      >
        <Button
          variant="ghost"
          size="icon"
          aria-label="Add document"
          title="Add document"
          disabled={
            disabled ||
            isSending ||
            visibleDocuments.length + queuedFiles.length >= MAX_DOCUMENTS
          }
          onClick={() => {
            setModalError(null);
            setSelectedFiles([]);
            setIsModalOpen(true);
          }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="size-5"
          >
            <path d="M12 5v14M5 12h14" strokeLinecap="round" />
          </svg>
        </Button>
        <label htmlFor={inputId} className="sr-only">
          Message
        </label>
        <textarea
          ref={textareaRef}
          id={inputId}
          rows={1}
          maxLength={MAX_MESSAGE_LENGTH}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            resizeTextarea(event.currentTarget);
          }}
          onPaste={handlePaste}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="min-h-11 min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 text-sm text-ink outline-none placeholder:text-slate/60"
        />
        <Button
          type="submit"
          size="icon"
          aria-label="Send message"
          title="Send message"
          disabled={
            disabled || isSending || (!draft.trim() && !pastedText.trim())
          }
          aria-busy={isSending || undefined}
        >
          {isSending ? (
            <span
              aria-hidden="true"
              className="size-5 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
            />
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="size-5"
            >
              <path d="m4 4 16 8-16 8 3-8-3-8Z" strokeLinejoin="round" />
              <path d="M7 12h13" strokeLinecap="round" />
            </svg>
          )}
        </Button>
      </form>
      <dialog
        ref={dialogRef}
        aria-labelledby={modalTitleId}
        onClose={() => setIsModalOpen(false)}
        className="m-auto w-11/12 max-w-lg rounded-2xl border border-line bg-paper p-6 text-ink backdrop:bg-ink/50"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={modalTitleId} className="font-serif text-2xl">
              Add documents to this chat
            </h2>
            <p className="mt-2 text-sm text-slate">
              PDF, DOCX, Markdown, or text · up to 1 MB each · up to 5 documents
              per chat. The first 60,000 readable characters from each document
              are available to the assistant.
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close document upload"
            onClick={() => setIsModalOpen(false)}
          >
            <span aria-hidden="true">×</span>
          </Button>
        </div>
        <label className="mt-5 flex flex-col gap-2 text-sm font-medium text-ink">
          Select documents
          <input
            type="file"
            accept=".pdf,.docx,.md,.txt"
            multiple
            onChange={handleFilesChange}
            className="text-sm font-normal text-slate file:mr-3 file:rounded-md file:border-0 file:bg-ink file:px-3 file:py-2 file:font-semibold file:text-white"
          />
        </label>
        {selectedFiles.length ? (
          <ul className="mt-3 list-inside list-disc text-sm text-slate">
            {selectedFiles.map((file) => (
              <li key={`${file.name}-${file.lastModified}`}>{file.name}</li>
            ))}
          </ul>
        ) : null}
        {modalError ? (
          <p role="alert" className="mt-3 text-sm text-danger">
            {modalError}
          </p>
        ) : null}
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setIsModalOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => void addDocuments()}
            disabled={selectedFiles.length === 0 || isUploading}
            isLoading={isUploading}
          >
            Add to chat
          </Button>
        </div>
      </dialog>
    </div>
  );
}
