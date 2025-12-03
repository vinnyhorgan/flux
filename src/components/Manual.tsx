import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";

import remarkGfm from "remark-gfm";

export function Manual() {
  const [content, setContent] = useState("");

  useEffect(() => {
    fetch("/manual.md")
      .then((res) => res.text())
      .then((text) => setContent(text))
      .catch((err) => console.error("failed to load manual:", err));
  }, []);

  return (
    <div className="flex h-full flex-col bg-[#050505]">
      {/* header */}
      <div className="border-primary/30 bg-primary/5 border-b px-6 py-4">
        <div className="flex items-center justify-center">
          <div className="text-primary font-mono text-2xl font-bold tracking-tight">
            flux programming reference
          </div>
        </div>
      </div>

      {/* manual content */}
      <div className="manual-scrollbar flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl px-8 py-8">
          <article className="manual-content prose prose-invert prose-sm max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
          </article>
        </div>
      </div>

      <style>{`
        /* manual styling */
        .manual-content {
          font-family: 'JetBrains Mono', monospace;
          color: hsl(var(--foreground));
          line-height: 1.7;
        }

        .manual-content h1 {
          color: hsl(var(--primary));
          font-size: 2rem;
          font-weight: bold;
          letter-spacing: 0.05em;
          border-bottom: 2px solid hsl(var(--primary));
          padding-bottom: 0.5rem;
          margin-top: 2rem;
          margin-bottom: 1.5rem;
        }

        .manual-content h2 {
          color: hsl(var(--primary));
          font-size: 1.5rem;
          font-weight: bold;
          margin-top: 2rem;
          margin-bottom: 1rem;
          border-left: 4px solid hsl(var(--primary));
          padding-left: 1rem;
        }

        .manual-content h3 {
          color: hsl(var(--primary));
          font-size: 1.25rem;
          font-weight: bold;
          margin-top: 1.5rem;
          margin-bottom: 0.75rem;
        }

        .manual-content h4 {
          color: hsl(var(--primary));
          font-size: 1.1rem;
          font-weight: bold;
          margin-top: 1rem;
          margin-bottom: 0.5rem;
        }

        .manual-content p {
          color: hsl(var(--muted-foreground));
          margin-bottom: 1rem;
        }

        .manual-content strong {
          color: hsl(var(--primary));
          font-weight: bold;
        }

        .manual-content em {
          color: hsl(var(--primary) / 0.8);
          font-style: italic;
        }

        .manual-content code {
          background: hsl(var(--muted));
          color: hsl(var(--accent-foreground));
          padding: 0.2em 0.4em;
          border-radius: 3px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.9em;
          border: 1px solid hsl(var(--border));
        }

        .manual-content pre {
          background: hsl(var(--background));
          border: 2px solid hsl(var(--primary));
          border-radius: 4px;
          padding: 1rem;
          overflow-x: auto;
          margin: 1.5rem 0;
          box-shadow: 0 0 20px hsl(var(--primary) / 0.1);
        }

        .manual-content pre code {
          background: transparent;
          border: none;
          padding: 0;
          color: hsl(var(--primary));
        }

        .manual-content ul, .manual-content ol {
          color: hsl(var(--muted-foreground));
          margin-left: 1.5rem;
          margin-bottom: 1rem;
        }

        .manual-content li {
          margin-bottom: 0.5rem;
        }

        .manual-content li::marker {
          color: hsl(var(--primary));
        }

        .manual-content blockquote {
          border-left: 4px solid hsl(var(--accent));
          background: hsl(var(--muted));
          padding: 1rem;
          margin: 1rem 0;
          color: hsl(var(--muted-foreground));
        }

        .manual-content blockquote p {
          color: hsl(var(--muted-foreground));
          margin: 0;
        }

        .manual-content blockquote strong {
          color: hsl(var(--accent-foreground));
        }

        .manual-content table {
          width: 100%;
          border-collapse: collapse;
          margin: 1.5rem 0;
          background: hsl(var(--muted));
          border: 2px solid hsl(var(--primary));
        }

        .manual-content th {
          background: hsl(var(--primary));
          color: hsl(var(--primary-foreground));
          font-weight: bold;
          padding: 0.75rem;
          text-align: left;
          border: 1px solid hsl(var(--primary));
        }

        .manual-content td {
          color: hsl(var(--foreground));
          padding: 0.75rem;
          border: 1px solid hsl(var(--border));
        }

        .manual-content tr:nth-child(even) {
          background: hsl(var(--muted) / 0.5);
        }

        .manual-content tr:nth-child(odd) {
          background: hsl(var(--background));
        }

        .manual-content hr {
          border: none;
          border-top: 1px solid hsl(var(--border));
          margin: 2rem 0;
        }

        .manual-content a {
          color: hsl(var(--primary));
          text-decoration: underline;
        }

        .manual-content a:hover {
          color: hsl(var(--primary) / 0.8);
        }
      `}</style>
    </div>
  );
}
