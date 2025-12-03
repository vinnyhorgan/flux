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
      <div className="manual-scrollbar flex-1 overflow-y-auto" style={{ background: "#0a0a0a" }}>
        <div className="mx-auto max-w-4xl px-8 py-8">
          <article className="manual-content max-w-none">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                h1: ({ _, ...props }) => (
                  <h1
                    style={{
                      color: "#4ade80",
                      fontSize: "2rem",
                      fontWeight: "bold",
                      borderBottom: "2px solid #4ade80",
                      paddingBottom: "0.5rem",
                      marginTop: "2rem",
                      marginBottom: "1.5rem",
                      letterSpacing: "0.05em",
                    }}
                    {...props}
                  />
                ),
                h2: ({ _, ...props }) => (
                  <h2
                    style={{
                      color: "#4ade80",
                      fontSize: "1.5rem",
                      fontWeight: "bold",
                      marginTop: "2rem",
                      marginBottom: "1rem",
                      borderLeft: "4px solid #4ade80",
                      paddingLeft: "1rem",
                    }}
                    {...props}
                  />
                ),
                h3: ({ _, ...props }) => (
                  <h3
                    style={{
                      color: "#4ade80",
                      fontSize: "1.25rem",
                      fontWeight: "bold",
                      marginTop: "1.5rem",
                      marginBottom: "0.75rem",
                    }}
                    {...props}
                  />
                ),
                h4: ({ _, ...props }) => (
                  <h4
                    style={{
                      color: "#4ade80",
                      fontSize: "1.1rem",
                      fontWeight: "bold",
                      marginTop: "1rem",
                      marginBottom: "0.5rem",
                    }}
                    {...props}
                  />
                ),
                p: ({ _, ...props }) => (
                  <p
                    style={{
                      color: "#9ca3af",
                      marginBottom: "1rem",
                      lineHeight: "1.7",
                    }}
                    {...props}
                  />
                ),
                ul: ({ _, ...props }) => (
                  <ul
                    style={{
                      marginLeft: "2rem",
                      listStyleType: "disc",
                      color: "#9ca3af",
                      marginBottom: "1rem",
                      paddingLeft: "0.5rem",
                    }}
                    {...props}
                  />
                ),
                ol: ({ _, ...props }) => (
                  <ol
                    style={{
                      marginLeft: "2rem",
                      listStyleType: "decimal",
                      color: "#9ca3af",
                      marginBottom: "1rem",
                      paddingLeft: "0.5rem",
                    }}
                    {...props}
                  />
                ),
                li: ({ _, ...props }) => (
                  <li
                    style={{
                      display: "list-item",
                      marginBottom: "0.5rem",
                      paddingLeft: "0.25rem",
                      color: "#9ca3af",
                    }}
                    {...props}
                  />
                ),
                strong: ({ _, ...props }) => (
                  <strong
                    style={{
                      color: "#4ade80",
                      fontWeight: "bold",
                    }}
                    {...props}
                  />
                ),
                em: ({ _, ...props }) => (
                  <em
                    style={{
                      color: "rgba(74, 222, 128, 0.8)",
                      fontStyle: "italic",
                    }}
                    {...props}
                  />
                ),
                code: ({
                  _,
                  inline,
                  ...props
                }: React.ComponentPropsWithoutRef<"code"> & { inline?: boolean }) =>
                  inline ? (
                    <code
                      style={{
                        background: "rgba(74, 222, 128, 0.1)",
                        color: "#4ade80",
                        padding: "0.2em 0.4em",
                        borderRadius: "3px",
                        fontSize: "0.9em",
                        border: "1px solid rgba(74, 222, 128, 0.3)",
                      }}
                      {...props}
                    />
                  ) : (
                    <code
                      style={{
                        color: "#4ade80",
                      }}
                      {...props}
                    />
                  ),
                pre: ({ ...props }) => (
                  <pre
                    style={{
                      background: "#0a0a0a",
                      border: "2px solid #4ade80",
                      borderRadius: "4px",
                      padding: "1rem",
                      overflowX: "auto",
                      margin: "1.5rem 0",
                      boxShadow: "0 0 20px rgba(74, 222, 128, 0.1)",
                    }}
                    {...props}
                  />
                ),
                hr: ({ ...props }) => (
                  <hr
                    style={{
                      border: "none",
                      borderTop: "2px solid rgba(74, 222, 128, 0.3)",
                      margin: "2rem 0",
                    }}
                    {...props}
                  />
                ),
                blockquote: ({ ...props }) => (
                  <blockquote
                    style={{
                      borderLeft: "4px solid rgba(74, 222, 128, 0.5)",
                      background: "rgba(74, 222, 128, 0.05)",
                      padding: "1rem",
                      margin: "1rem 0",
                      color: "#9ca3af",
                    }}
                    {...props}
                  />
                ),
                table: ({ ...props }) => (
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      border: "2px solid rgba(74, 222, 128, 0.5)",
                      margin: "1.5rem 0",
                      borderRadius: "4px",
                      overflow: "hidden",
                    }}
                    {...props}
                  />
                ),
                thead: ({ ...props }) => (
                  <thead
                    style={{
                      background: "rgba(74, 222, 128, 0.2)",
                    }}
                    {...props}
                  />
                ),
                th: ({ ...props }) => (
                  <th
                    style={{
                      background: "rgba(74, 222, 128, 0.3)",
                      color: "#4ade80",
                      fontWeight: "bold",
                      padding: "0.75rem",
                      textAlign: "left",
                      border: "1px solid rgba(74, 222, 128, 0.3)",
                    }}
                    {...props}
                  />
                ),
                td: ({ ...props }) => (
                  <td
                    style={{
                      color: "#9ca3af",
                      padding: "0.75rem",
                      border: "1px solid rgba(74, 222, 128, 0.2)",
                    }}
                    {...props}
                  />
                ),
                tr: ({ ...props }) => (
                  <tr
                    style={{
                      background: "rgba(0, 0, 0, 0.2)",
                    }}
                    {...props}
                  />
                ),
                a: ({ ...props }) => (
                  <a
                    style={{
                      color: "#4ade80",
                      textDecoration: "underline",
                    }}
                    {...props}
                  />
                ),
              }}
            >
              {content}
            </ReactMarkdown>
          </article>
        </div>
      </div>
    </div>
  );
}
