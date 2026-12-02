import { LogoMark } from "@/components/brand/logo-mark";
import { AssistantMarkdown } from "@/components/chat/assistant-markdown";
import type { ChatRole } from "@/lib/api/types";

type MessageBubbleProps = {
  author: ChatRole;
  content: string;
  pastedText?: string | null;
  documents?: { fileName: string }[];
};

export function MessageBubble({
  author,
  content,
  pastedText,
  documents = [],
}: MessageBubbleProps) {
  if (author === "user") {
    return (
      <div className="flex flex-col items-end gap-2">
        {documents.length > 0 ? (
          <div className="flex max-w-[85%] flex-wrap justify-end gap-2">
            {documents.map((document, index) => (
              <span
                key={`${document.fileName}-${index}`}
                className="inline-flex min-w-0 items-center gap-2 rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="size-4 shrink-0"
                >
                  <path
                    d="M7 3.75h6l4.25 4.5v12H7a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2Z"
                    strokeLinejoin="round"
                  />
                  <path d="M13 4v5h4M8 14h8M8 17h6" />
                </svg>
                <span className="max-w-64 truncate">{document.fileName}</span>
              </span>
            ))}
          </div>
        ) : null}
        {content ? (
          <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-ink px-4 py-3 text-sm leading-relaxed text-white">
            {content}
          </p>
        ) : null}
        {pastedText ? (
          <details className="max-w-[85%] rounded-xl border border-line bg-paper p-3 text-sm text-ink">
            <summary className="cursor-pointer font-medium">
              Pasted text · {pastedText.length.toLocaleString()} characters
            </summary>
            <pre className="mt-3 max-h-96 overflow-y-auto whitespace-pre-wrap break-words font-sans text-slate">
              {pastedText}
            </pre>
          </details>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">
      <LogoMark className="mt-0.5 size-7 shrink-0" />
      <AssistantMarkdown content={content} />
    </div>
  );
}

export function ThinkingIndicator() {
  return (
    <output className="flex items-center gap-3">
      <LogoMark className="size-7 shrink-0" />
      <span className="flex gap-1" aria-hidden="true">
        <span className="size-1.5 animate-pulse motion-reduce:animate-none rounded-full bg-slate" />
        <span className="size-1.5 animate-pulse motion-reduce:animate-none rounded-full bg-slate [animation-delay:150ms]" />
        <span className="size-1.5 animate-pulse motion-reduce:animate-none rounded-full bg-slate [animation-delay:300ms]" />
      </span>
      <span className="sr-only">SwiftIT is writing a reply</span>
    </output>
  );
}
