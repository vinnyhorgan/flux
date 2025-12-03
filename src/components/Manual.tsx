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
    <div className="flex h-full flex-col bg-[#0a0a0a]">
      {/* header */}
      <div className="border-b border-amber-400/30 bg-amber-400/5 px-6 py-4">
        <div className="flex items-center justify-center">
          <div className="font-mono text-2xl font-bold tracking-tight text-amber-400">
            flux programming reference
          </div>
        </div>
      </div>

      {/* manual content */}
      <div className="manual-scrollbar flex-1 overflow-y-auto bg-[#0a0a0a]">
        <div className="mx-auto max-w-4xl px-8 py-8">
          <article className="manual-content max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
          </article>
        </div>
      </div>
    </div>
  );
}
