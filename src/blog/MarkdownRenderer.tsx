import React from 'react';

// Simple Markdown renderer — no external deps
// Supports: # h1, ## h2, ### h3, **bold**, - list, blank line = paragraph
function parseMarkdown(md: string): React.ReactNode[] {
  const lines = md.split('\n');
  const nodes: React.ReactNode[] = [];
  let listItems: string[] = [];
  let key = 0;

  const flushList = () => {
    if (listItems.length) {
      nodes.push(
        <ul key={key++} className="my-4 ml-6 list-disc space-y-1 text-slate-300">
          {listItems.map((item, i) => (
            <li key={i} dangerouslySetInnerHTML={{ __html: inlineFormat(item) }} />
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  const inlineFormat = (text: string) =>
    text
      .replace(/\*\*(.+?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')
      .replace(/`(.+?)`/g, '<code class="bg-slate-800 px-1 rounded text-green-400 text-xs">$1</code>');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.startsWith('# ')) {
      flushList();
      nodes.push(<h1 key={key++} className="text-2xl font-bold text-white mt-8 mb-4 leading-tight">{line.slice(2)}</h1>);
    } else if (line.startsWith('## ')) {
      flushList();
      nodes.push(<h2 key={key++} className="text-xl font-semibold text-white mt-8 mb-3 border-b border-slate-800 pb-2">{line.slice(3)}</h2>);
    } else if (line.startsWith('### ')) {
      flushList();
      nodes.push(<h3 key={key++} className="text-base font-semibold text-slate-200 mt-6 mb-2">{line.slice(4)}</h3>);
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      listItems.push(line.slice(2));
    } else if (/^\d+\.\s/.test(line)) {
      listItems.push(line.replace(/^\d+\.\s/, ''));
    } else if (line.trim() === '') {
      flushList();
    } else {
      flushList();
      nodes.push(
        <p key={key++} className="my-3 text-slate-300 leading-7"
          dangerouslySetInnerHTML={{ __html: inlineFormat(line) }} />
      );
    }
  }

  flushList();
  return nodes;
}

export function MarkdownRenderer({ content }: { content: string }) {
  return <div className="prose-custom">{parseMarkdown(content)}</div>;
}
