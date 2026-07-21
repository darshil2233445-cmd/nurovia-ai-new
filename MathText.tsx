import React from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

// Helper to render KaTeX math safely
export function renderMath(tex: string, displayMode: boolean): React.ReactNode {
  try {
    // Strip any leading/trailing math mode delimiters if they somehow leaked into tex
    let cleanTex = tex.trim();
    if (cleanTex.startsWith("$$") && cleanTex.endsWith("$$")) {
      cleanTex = cleanTex.slice(2, -2).trim();
    } else if (cleanTex.startsWith("$") && cleanTex.endsWith("$")) {
      cleanTex = cleanTex.slice(1, -1).trim();
    } else if (cleanTex.startsWith("\\[") && cleanTex.endsWith("\\]")) {
      cleanTex = cleanTex.slice(2, -2).trim();
    } else if (cleanTex.startsWith("\\(") && cleanTex.endsWith("\\)")) {
      cleanTex = cleanTex.slice(2, -2).trim();
    }

    const html = katex.renderToString(cleanTex, {
      displayMode,
      throwOnError: false,
    });
    return <span dangerouslySetInnerHTML={{ __html: html }} />;
  } catch (err) {
    console.error("KaTeX rendering error for:", tex, err);
    // If KaTeX fails, fallback to clean text with delimiters stripped
    return <span>{tex}</span>;
  }
}

// Render text, bolding, inline code, and math mixed together
export default function MathText({ content, className = "" }: { content: string; className?: string }) {
  if (!content) return null;

  // 1. Split by display math blocks first to pull them out as block level
  const displayRegex = /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\])/g;
  const blocks = content.split(displayRegex);

  return (
    <div className={`space-y-1 inline-block w-full ${className}`}>
      {blocks.map((block, idx) => {
        // Handle display math blocks
        if (block.startsWith("$$") && block.endsWith("$$")) {
          const math = block.slice(2, -2).trim();
          return (
            <div key={idx} className="my-2.5 overflow-x-auto overflow-y-hidden text-center w-full block">
              {renderMath(math, true)}
            </div>
          );
        }
        if (block.startsWith("\\[") && block.endsWith("\\]")) {
          const math = block.slice(2, -2).trim();
          return (
            <div key={idx} className="my-2.5 overflow-x-auto overflow-y-hidden text-center w-full block">
              {renderMath(math, true)}
            </div>
          );
        }

        // 2. Parse inline math, bolding, inline code for non-display-math block
        return <span key={idx}>{renderInlineElements(block)}</span>;
      })}
    </div>
  );
}

// Parses inline elements: inline math, bold, inline code, plain text
function renderInlineElements(text: string): React.ReactNode[] {
  // Split by inline math: $...$ or \(...\)
  const inlineMathRegex = /(\$[^\$\n]+?\$|\\\([\s\S]*?\\\))/g;
  const parts = text.split(inlineMathRegex);

  return parts.flatMap((part, i) => {
    if (part.startsWith("$") && part.endsWith("$")) {
      const math = part.slice(1, -1).trim();
      if (!math) return [<span key={`text-${i}`}>{part}</span>];
      return [<span key={`math-${i}`} className="inline-block px-0.5">{renderMath(math, false)}</span>];
    }
    if (part.startsWith("\\(") && part.endsWith("\\)")) {
      const math = part.slice(2, -2).trim();
      return [<span key={`math-${i}`} className="inline-block px-0.5">{renderMath(math, false)}</span>];
    }

    // Process bold (**bold**) and inline code (`code`) in plain text part
    return renderBoldAndCode(part, i);
  });
}

function renderBoldAndCode(text: string, baseIdx: number): React.ReactNode[] {
  // Split by bold (**bold**)
  const boldRegex = /(\*\*.*?\*\*)/g;
  const parts = text.split(boldRegex);

  return parts.flatMap((part, j) => {
    const key = `inline-${baseIdx}-${j}`;
    if (part.startsWith("**") && part.endsWith("**")) {
      const inner = part.slice(2, -2);
      return [
        <strong key={key} className="font-semibold text-slate-900">
          {renderCodeOnly(inner, key)}
        </strong>
      ];
    }
    return [renderCodeOnly(part, key)];
  });
}

function renderCodeOnly(text: string, keyPrefix: string): React.ReactNode {
  // Split by inline code (`code`)
  const codeRegex = /(`.*?`)/g;
  const parts = text.split(codeRegex);

  return (
    <React.Fragment key={keyPrefix}>
      {parts.map((part, k) => {
        const key = `${keyPrefix}-code-${k}`;
        if (part.startsWith("`") && part.endsWith("`")) {
          return (
            <code key={key} className="bg-slate-100 text-rose-600 font-mono text-xs px-1.5 py-0.5 rounded border border-slate-200">
              {part.slice(1, -1)}
            </code>
          );
        }

        // Clean up raw LaTeX delimiters like \[, \], \(, \) if they escaped as raw text
        let cleanText = part;
        cleanText = cleanText.replace(/\\\(|\\\)|\\\[|\\\]/g, "");

        return <span key={key}>{cleanText}</span>;
      })}
    </React.Fragment>
  );
}
