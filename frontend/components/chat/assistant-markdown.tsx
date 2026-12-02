import Markdown, { type Components, defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";

function safeMarkdownUrl(value: string) {
  const safeValue = defaultUrlTransform(value);
  if (!safeValue) {
    return undefined;
  }
  if (safeValue.startsWith("#")) {
    return safeValue;
  }

  const scheme = safeValue.match(/^([a-z][a-z\d+.-]*):/i)?.[1]?.toLowerCase();
  return scheme === "http" || scheme === "https" || scheme === "mailto"
    ? safeValue
    : undefined;
}

const components: Components = {
  h1({ node: _, ...props }) {
    return <h2 className="mt-5 mb-2 font-serif text-2xl" {...props} />;
  },
  h2({ node: _, ...props }) {
    return <h3 className="mt-5 mb-2 font-serif text-xl" {...props} />;
  },
  h3({ node: _, ...props }) {
    return <h4 className="mt-4 mb-2 text-base font-semibold" {...props} />;
  },
  h4({ node: _, ...props }) {
    return <h5 className="mt-4 mb-2 text-sm font-semibold" {...props} />;
  },
  h5({ node: _, ...props }) {
    return <h6 className="mt-4 mb-2 text-sm font-semibold" {...props} />;
  },
  h6({ node: _, ...props }) {
    return <h6 className="mt-4 mb-2 text-sm font-semibold" {...props} />;
  },
  p({ node: _, ...props }) {
    return (
      <p className="my-3 whitespace-pre-wrap first:mt-0 last:mb-0" {...props} />
    );
  },
  a({ node: _, href, children, ...props }) {
    const isExternal =
      href?.startsWith("http://") || href?.startsWith("https://");
    return (
      <a
        {...props}
        href={href}
        className="break-words font-semibold text-amber-deep underline decoration-amber/60 underline-offset-2 hover:text-ink"
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
      >
        {children}
        {isExternal ? (
          <span className="sr-only"> (opens in a new tab)</span>
        ) : null}
      </a>
    );
  },
  ul({ node: _, ...props }) {
    return (
      <ul
        className="my-3 list-disc space-y-1 pl-5 marker:text-slate"
        {...props}
      />
    );
  },
  ol({ node: _, ...props }) {
    return (
      <ol
        className="my-3 list-decimal space-y-1 pl-5 marker:font-semibold marker:text-slate"
        {...props}
      />
    );
  },
  li({ node: _, ...props }) {
    return <li className="pl-1" {...props} />;
  },
  blockquote({ node: _, ...props }) {
    return (
      <blockquote
        className="my-4 border-l-2 border-amber pl-4 text-slate"
        {...props}
      />
    );
  },
  code({ node: _, className, ...props }) {
    return (
      <code
        className={`${className ?? ""} rounded bg-ink/8 px-1.5 py-0.5 font-mono text-[0.875em]`}
        {...props}
      />
    );
  },
  pre({ node: _, ...props }) {
    return (
      <pre
        className="my-4 max-w-full overflow-x-auto rounded-xl bg-ink p-4 text-sm text-white [&>code]:bg-transparent [&>code]:p-0"
        {...props}
      />
    );
  },
  table({ node: _, ...props }) {
    return (
      <div className="my-4 max-w-full overflow-x-auto">
        <table
          className="w-full border-collapse text-left text-sm"
          {...props}
        />
      </div>
    );
  },
  thead({ node: _, ...props }) {
    return <thead className="bg-ink/5" {...props} />;
  },
  th({ node: _, ...props }) {
    return (
      <th className="border border-line px-3 py-2 font-semibold" {...props} />
    );
  },
  td({ node: _, ...props }) {
    return <td className="border border-line px-3 py-2 align-top" {...props} />;
  },
  hr({ node: _, ...props }) {
    return <hr className="my-5 border-line" {...props} />;
  },
  input({ node: _, ...props }) {
    return (
      <input className="pointer-events-none mr-2 accent-amber" {...props} />
    );
  },
};

export function AssistantMarkdown({ content }: { content: string }) {
  return (
    <div className="min-w-0 max-w-[85%] break-words text-sm leading-relaxed text-ink">
      <Markdown
        remarkPlugins={[[remarkGfm, { singleTilde: false }]]}
        skipHtml
        disallowedElements={["img"]}
        urlTransform={safeMarkdownUrl}
        components={components}
      >
        {content}
      </Markdown>
    </div>
  );
}
