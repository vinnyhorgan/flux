import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";

import remarkGfm from "remark-gfm";

export function Manual() {
  const [content, setContent] = useState("");

  useEffect(() => {
    fetch("/MANUAL.md")
      .then((res) => res.text())
      .then((text) => setContent(text))
      .catch((err) => console.error("failed to load manual:", err));
  }, []);

  return (
    <div className="flex h-full flex-col bg-[#050505]">
      {/* header - c64 style */}
      <div className="border-primary/30 bg-primary/5 border-b px-6 py-4">
        <div className="flex items-center gap-4">
          <div className="text-primary font-mono text-2xl font-bold tracking-tight">
            **** FLUX-16 PROGRAMMER'S REFERENCE ****
          </div>
        </div>
        <div className="text-primary/60 mt-1 font-mono text-xs">
          64K RAM SYSTEM 38911 BASIC BYTES FREE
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
        /* c64-inspired manual styling */
        .manual-content {
          font-family: 'JetBrains Mono', monospace;
          color: #4ade80;
          line-height: 1.7;
        }

        .manual-content h1 {
          color: #4ade80;
          font-size: 2rem;
          font-weight: bold;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          border-bottom: 2px solid #4ade80;
          padding-bottom: 0.5rem;
          margin-top: 2rem;
          margin-bottom: 1.5rem;
        }

        .manual-content h2 {
          color: #86efac;
          font-size: 1.5rem;
          font-weight: bold;
          text-transform: uppercase;
          margin-top: 2rem;
          margin-bottom: 1rem;
          border-left: 4px solid #4ade80;
          padding-left: 1rem;
        }

        .manual-content h3 {
          color: #bbf7d0;
          font-size: 1.25rem;
          font-weight: bold;
          margin-top: 1.5rem;
          margin-bottom: 0.75rem;
        }

        .manual-content h4 {
          color: #86efac;
          font-size: 1.1rem;
          font-weight: bold;
          margin-top: 1rem;
          margin-bottom: 0.5rem;
        }

        .manual-content p {
          color: #d1fae5;
          margin-bottom: 1rem;
        }

        .manual-content strong {
          color: #4ade80;
          font-weight: bold;
        }

        .manual-content em {
          color: #86efac;
          font-style: italic;
        }

        .manual-content code {
          background: #0a0a0a;
          color: #facc15;
          padding: 0.2em 0.4em;
          border-radius: 3px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.9em;
          border: 1px solid #4ade80/20;
        }

        .manual-content pre {
          background: #000;
          border: 2px solid #4ade80;
          border-radius: 4px;
          padding: 1rem;
          overflow-x: auto;
          margin: 1.5rem 0;
          box-shadow: 0 0 20px rgba(74, 222, 128, 0.1);
        }

        .manual-content pre code {
          background: transparent;
          border: none;
          padding: 0;
          color: #4ade80;
        }

        .manual-content ul, .manual-content ol {
          color: #d1fae5;
          margin-left: 1.5rem;
          margin-bottom: 1rem;
        }

        .manual-content li {
          margin-bottom: 0.5rem;
        }

        .manual-content li::marker {
          color: #4ade80;
        }

        .manual-content blockquote {
          border-left: 4px solid #facc15;
          background: #0a0a0a;
          padding: 1rem;
          margin: 1rem 0;
          color: #fef3c7;
        }

        .manual-content blockquote p {
          color: #fef3c7;
          margin: 0;
        }

        .manual-content blockquote strong {
          color: #facc15;
        }

        .manual-content table {
          width: 100%;
          border-collapse: collapse;
          margin: 1.5rem 0;
          background: #0a0a0a;
          border: 2px solid #4ade80;
        }

        .manual-content th {
          background: #4ade80;
          color: #000;
          font-weight: bold;
          padding: 0.75rem;
          text-align: left;
          border: 1px solid #4ade80;
        }

        .manual-content td {
          color: #d1fae5;
          padding: 0.75rem;
          border: 1px solid #4ade80/30;
        }

        .manual-content tr:nth-child(even) {
          background: #0a0a0a;
        }

        .manual-content tr:nth-child(odd) {
          background: #050505;
        }

        .manual-content hr {
          border: none;
          border-top: 1px solid #4ade80/30;
          margin: 2rem 0;
        }

        .manual-content a {
          color: #60a5fa;
          text-decoration: underline;
        }

        .manual-content a:hover {
          color: #93c5fd;
        }

        /* scrollbar styling */
        .manual-content::-webkit-scrollbar {
          width: 12px;
        }

        .manual-content::-webkit-scrollbar-track {
          background: #0a0a0a;
        }

        .manual-content::-webkit-scrollbar-thumb {
          background: #4ade80;
          border-radius: 6px;
        }

        .manual-content::-webkit-scrollbar-thumb:hover {
          background: #86efac;
        }
      `}</style>
    </div>
  );
}
