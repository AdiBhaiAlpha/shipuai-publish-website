import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';

type MarkdownBlock =
  | { type: 'heading'; level: number; text: string }
  | { type: 'code'; code: string; language: string }
  | {
      type: 'list';
      items: Array<{ text: string; isOrdered: boolean; number: number; indentLevel: number }>;
    }
  | { type: 'quote'; text: string }
  | { type: 'divider' }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'paragraph'; text: string };

const REGEX_ORDERED_LIST = /^\d+\.\s.*/;
const REGEX_ORDERED_LIST_NUM = /^(\d+)\./;
const REGEX_ORDERED_LIST_SPLIT = /^\d+\.\s/;

function parseMarkdown(rawText: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  const lines = rawText.split(/\r?\n/);
  let i = 0;
  const total = lines.length;

  while (i < total) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < total && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < total && lines[i].trim().startsWith('```')) {
        i++;
      }
      blocks.push({ type: 'code', code: codeLines.join('\n').trimEnd(), language });
      continue;
    }

    if (trimmed === '---' || trimmed === '***' || trimmed === '___') {
      blocks.push({ type: 'divider' });
      i++;
      continue;
    }

    if (trimmed.startsWith('#')) {
      let level = 0;
      while (level < trimmed.length && trimmed[level] === '#') level++;
      if (level >= 1 && level <= 6 && trimmed.length > level && trimmed[level] === ' ') {
        blocks.push({ type: 'heading', level, text: trimmed.slice(level + 1).trim() });
        i++;
        continue;
      }
    }

    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < total && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, '').trim());
        i++;
      }
      blocks.push({ type: 'quote', text: quoteLines.join('\n').trimEnd() });
      continue;
    }

    if (
      trimmed.startsWith('|') &&
      trimmed.endsWith('|') &&
      i + 1 < total &&
      lines[i + 1].trim().includes('---')
    ) {
      const headers = trimmed
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean);
      i += 2;
      const rows: string[][] = [];
      while (i < total && lines[i].trim().startsWith('|')) {
        rows.push(
          lines[i]
            .trim()
            .split('|')
            .map((c) => c.trim())
            .filter(Boolean)
        );
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    const isUnordered =
      trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('+ ');
    const isOrdered = REGEX_ORDERED_LIST.test(trimmed);

    if (isUnordered || isOrdered) {
      const items: Array<{
        text: string;
        isOrdered: boolean;
        number: number;
        indentLevel: number;
      }> = [];
      while (i < total) {
        const curLine = lines[i];
        const curTrimmed = curLine.trim();
        const curUnordered =
          curTrimmed.startsWith('- ') ||
          curTrimmed.startsWith('* ') ||
          curTrimmed.startsWith('+ ');
        const curOrdered = REGEX_ORDERED_LIST.test(curTrimmed);
        if (!curUnordered && !curOrdered) break;

        const leadingSpaces = curLine.length - curLine.trimStart().length;
        const indentLevel = Math.floor(leadingSpaces / 2);

        if (curUnordered) {
          items.push({
            text: curTrimmed.slice(2).trim(),
            isOrdered: false,
            number: 1,
            indentLevel
          });
        } else {
          const numMatch = REGEX_ORDERED_LIST_NUM.exec(curTrimmed);
          const number = numMatch ? parseInt(numMatch[1], 10) : 1;
          const content = curTrimmed.replace(REGEX_ORDERED_LIST_SPLIT, '').trim();
          items.push({ text: content, isOrdered: true, number, indentLevel });
        }
        i++;
      }
      blocks.push({ type: 'list', items });
      continue;
    }

    if (trimmed.length > 0) {
      const paraParts: string[] = [];
      while (
        i < total &&
        lines[i].trim().length > 0 &&
        !lines[i].trim().startsWith('```') &&
        !lines[i].trim().startsWith('#') &&
        !lines[i].trim().startsWith('>') &&
        !lines[i].trim().startsWith('|') &&
        !lines[i].trim().startsWith('- ') &&
        !lines[i].trim().startsWith('* ') &&
        !REGEX_ORDERED_LIST.test(lines[i].trim())
      ) {
        paraParts.push(lines[i]);
        i++;
      }
      blocks.push({ type: 'paragraph', text: paraParts.join(' ').trim() });
      continue;
    }

    i++;
  }

  return blocks;
}

function renderFormattedInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  let keyIdx = 0;

  while (cursor < text.length) {
    if (cursor + 1 < text.length && text[cursor] === '*' && text[cursor + 1] === '*') {
      const end = text.indexOf('**', cursor + 2);
      if (end !== -1) {
        nodes.push(<strong key={keyIdx++}>{text.slice(cursor + 2, end)}</strong>);
        cursor = end + 2;
        continue;
      }
    }

    if (text[cursor] === '*' && (cursor + 1 >= text.length || text[cursor + 1] !== '*')) {
      const end = text.indexOf('*', cursor + 1);
      if (end !== -1) {
        nodes.push(<em key={keyIdx++}>{text.slice(cursor + 1, end)}</em>);
        cursor = end + 1;
        continue;
      }
    }

    if (cursor + 1 < text.length && text[cursor] === '~' && text[cursor + 1] === '~') {
      const end = text.indexOf('~~', cursor + 2);
      if (end !== -1) {
        nodes.push(<del key={keyIdx++}>{text.slice(cursor + 2, end)}</del>);
        cursor = end + 2;
        continue;
      }
    }

    if (text[cursor] === '`') {
      const end = text.indexOf('`', cursor + 1);
      if (end !== -1) {
        nodes.push(
          <code
            key={keyIdx++}
            style={{
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: 13,
              backgroundColor: 'rgba(164, 167, 171, 0.16)',
              padding: '1px 5px',
              borderRadius: 4
            }}
          >
            {text.slice(cursor + 1, end)}
          </code>
        );
        cursor = end + 1;
        continue;
      }
    }

    if (text[cursor] === '[') {
      const closeBracket = text.indexOf(']', cursor + 1);
      if (closeBracket !== -1 && text[closeBracket + 1] === '(') {
        const closeParen = text.indexOf(')', closeBracket + 2);
        if (closeParen !== -1) {
          const linkText = text.slice(cursor + 1, closeBracket);
          const href = text.slice(closeBracket + 2, closeParen);
          const safeHref =
            href.startsWith('http://') || href.startsWith('https://') ? href : undefined;
          nodes.push(
            safeHref ? (
              <a
                key={keyIdx++}
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: 'var(--brand-accent)',
                  textDecoration: 'underline',
                  fontWeight: 500
                }}
              >
                {linkText}
              </a>
            ) : (
              <span
                key={keyIdx++}
                style={{ color: 'var(--brand-accent)', textDecoration: 'underline' }}
              >
                {linkText}
              </span>
            )
          );
          cursor = closeParen + 1;
          continue;
        }
      }
    }

    let nextSpecial = text.length;
    for (const ch of ['*', '~', '`', '[']) {
      const idx = text.indexOf(ch, cursor + 1);
      if (idx !== -1 && idx < nextSpecial) nextSpecial = idx;
    }
    nodes.push(text.slice(cursor, nextSpecial));
    cursor = nextSpecial;
  }

  return nodes;
}

const CodeBlockView: React.FC<{ code: string; language: string }> = ({ code, language }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      style={{
        width: '100%',
        margin: '6px 0',
        borderRadius: 10,
        backgroundColor: '#0D1117',
        border: '1px solid #30363D',
        overflow: 'hidden'
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#161B22',
          padding: '6px 12px'
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            color: '#8B949E'
          }}
        >
          {(language || 'Code').toUpperCase()}
        </span>

        <button
          type="button"
          onClick={handleCopy}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            backgroundColor: '#21262D',
            border: 'none',
            borderRadius: 6,
            padding: '4px 8px',
            color: copied ? '#3FB950' : '#C9D1D9',
            fontSize: 11,
            fontWeight: 500
          }}
        >
          {copied ? <Check size={14} color="#3FB950" /> : <Copy size={14} color="#C9D1D9" />}
          <span>{copied ? 'Copied!' : 'Copy'}</span>
        </button>
      </div>

      <div style={{ overflowX: 'auto', padding: 12 }}>
        <pre
          style={{
            margin: 0,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: 13,
            lineHeight: '19px',
            color: '#E6EDF3',
            whiteSpace: 'pre'
          }}
        >
          {code}
        </pre>
      </div>
    </div>
  );
};

export const MarkdownText: React.FC<{ markdown: string }> = ({ markdown }) => {
  const blocks = useMemo(() => parseMarkdown(markdown), [markdown]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, userSelect: 'text' }}>
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'heading': {
            const size =
              block.level === 1 ? 22 : block.level === 2 ? 19 : block.level === 3 ? 17 : 15;
            return (
              <div
                key={idx}
                style={{
                  fontSize: size,
                  fontWeight: block.level <= 2 ? 700 : 600,
                  lineHeight: `${Math.round(size * 1.3)}px`,
                  paddingTop: 4,
                  paddingBottom: 2,
                  color: 'var(--text-primary)'
                }}
              >
                {renderFormattedInline(block.text)}
              </div>
            );
          }
          case 'code':
            return <CodeBlockView key={idx} code={block.code} language={block.language} />;
          case 'divider':
            return (
              <hr
                key={idx}
                style={{
                  width: '100%',
                  border: 'none',
                  borderTop: '1px solid var(--border-subtle)',
                  margin: '6px 0'
                }}
              />
            );
          case 'quote':
            return (
              <div
                key={idx}
                style={{
                  borderRadius: '0 8px 8px 0',
                  backgroundColor: 'rgba(39, 42, 46, 0.35)',
                  border: '1px solid var(--border-subtle)',
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'stretch',
                  gap: 10
                }}
              >
                <div
                  style={{
                    width: 4,
                    borderRadius: 2,
                    backgroundColor: 'var(--brand-accent)',
                    flexShrink: 0
                  }}
                />
                <div
                  style={{
                    fontSize: 14,
                    fontStyle: 'italic',
                    lineHeight: '20px',
                    color: 'var(--text-primary)'
                  }}
                >
                  {renderFormattedInline(block.text)}
                </div>
              </div>
            );
          case 'table':
            return (
              <div
                key={idx}
                style={{
                  overflowX: 'auto',
                  borderRadius: 8,
                  backgroundColor: 'var(--surface)',
                  border: '1px solid var(--border-subtle)',
                  padding: 8
                }}
              >
                <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 12 }}>
                  <thead>
                    <tr style={{ backgroundColor: 'rgba(164, 167, 171, 0.14)' }}>
                      {block.headers.map((h, hIdx) => (
                        <th
                          key={hIdx}
                          style={{
                            textAlign: 'left',
                            padding: 8,
                            fontWeight: 700,
                            borderBottom: '1px solid var(--border-subtle)',
                            minWidth: 100
                          }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {block.headers.map((_, cIdx) => (
                          <td
                            key={cIdx}
                            style={{
                              padding: 8,
                              borderBottom: '1px solid rgba(164, 167, 171, 0.15)',
                              minWidth: 100
                            }}
                          >
                            {row[cIdx] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'list':
            return (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {block.items.map((item, itemIdx) => (
                  <div
                    key={itemIdx}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      paddingLeft: item.indentLevel * 16,
                      fontSize: 14,
                      lineHeight: '20px'
                    }}
                  >
                    <span
                      style={{
                        width: 22,
                        flexShrink: 0,
                        fontWeight: 700,
                        color: 'var(--brand-accent)'
                      }}
                    >
                      {item.isOrdered ? `${item.number}.` : '•'}
                    </span>
                    <span style={{ flex: 1 }}>{renderFormattedInline(item.text)}</span>
                  </div>
                ))}
              </div>
            );
          case 'paragraph':
            return (
              <div
                key={idx}
                style={{
                  fontSize: 15,
                  lineHeight: '22px',
                  color: 'var(--text-primary)',
                  wordBreak: 'break-word'
                }}
              >
                {renderFormattedInline(block.text)}
              </div>
            );
        }
      })}
    </div>
  );
};
