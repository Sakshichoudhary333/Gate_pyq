import { useMemo } from 'react';
import katex from 'katex';
import DOMPurify from 'dompurify';

function renderMathInSegment(text) {
  if (!text) return '';
  // Render display math $$...$$ and \[...\] first, then inline $...$ and \(...\)
  let html = text;

  // Protect code blocks and inline code from math parsing
  const codePlaceholders = [];
  html = html.replace(/(<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>)/gi, (match) => {
    const idx = codePlaceholders.length;
    codePlaceholders.push(match);
    return `@@CODE_BLOCK_${idx}@@`;
  });

  // Markdown fenced code blocks if present
  html = html.replace(/```([a-zA-Z0-9+#-]*)\n([\s\S]*?)```/g, (_, _lang, code) => {
    const escaped = code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const idx = codePlaceholders.length;
    codePlaceholders.push(`<pre><code>${escaped}</code></pre>`);
    return `@@CODE_BLOCK_${idx}@@`;
  });

  const renderLatex = (expr, displayMode) => {
    try {
      return katex.renderToString(expr.trim(), {
        displayMode,
        throwOnError: false,
        strict: false,
        trust: false,
      });
    } catch {
      return expr;
    }
  };

  // Display math $$ ... $$
  html = html.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr) => renderLatex(expr, true));
  // Display math \[ ... \]
  html = html.replace(/\\\[([\s\S]+?)\\\]/g, (_, expr) => renderLatex(expr, true));
  // Inline math \( ... \)
  html = html.replace(/\\\(([\s\S]+?)\\\)/g, (_, expr) => renderLatex(expr, false));
  // Inline math $ ... $ (avoid matching currency like $100)
  html = html.replace(/\$([^\$\n]+?)\$/g, (full, expr) => {
    const trimmed = expr.trim();
    if (!trimmed) return full;
    // Skip if purely a number with commas/spaces followed by text like "$5 and $"
    if (/^\d+(?:,\d+)*(?:\.\d+)?\s+[a-zA-Z]/.test(trimmed) && !/[\\^_{}=<>+\-*/]/.test(trimmed)) {
      return full;
    }
    return renderLatex(trimmed, false);
  });

  // Restore code blocks
  html = html.replace(/@@CODE_BLOCK_(\d+)@@/g, (_, idx) => codePlaceholders[Number(idx)] || '');

  // If plain text with newlines and no block HTML tags, preserve line breaks cleanly
  const hasBlockTags = /<(p|div|pre|table|ul|ol|blockquote|br|h[1-6])\b/i.test(html);
  if (!hasBlockTags && html.includes('\n')) {
    html = html.replace(/\n/g, '<br />');
  }

  return html;
}

// Allowed image hostname – all 286 question diagrams are hosted here.
const ALLOWED_IMG_HOST = 'practicepaper.in';

function isSafeImgSrc(value) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === ALLOWED_IMG_HOST;
  } catch {
    return false;
  }
}

// Register DOMPurify hook once to allow img src from the trusted host.
// uponSanitizeAttribute fires during attribute processing, before removal.
let hookAdded = false;
function ensureImgHook() {
  if (hookAdded || typeof window === 'undefined') return;
  hookAdded = true;
  DOMPurify.addHook('uponSanitizeAttribute', (node, data) => {
    if (node.tagName === 'IMG' && data.attrName === 'src') {
      if (isSafeImgSrc(data.attrValue)) {
        // Tell DOMPurify this attribute is allowed
        data.forceKeepAttr = true;
      }
    }
  });
}

export default function RichContent({ content, className = '' }) {
  ensureImgHook();

  const sanitizedHtml = useMemo(() => {
    if (!content) return '';
    const rendered = renderMathInSegment(String(content));
    return DOMPurify.sanitize(rendered, {
      ADD_TAGS: [
        'math', 'semantics', 'mrow', 'mi', 'mo', 'mn', 'msup', 'msub', 'msubsup',
        'mfrac', 'msqrt', 'mroot', 'mover', 'munder', 'munderover', 'mtable',
        'mtr', 'mtd', 'mtext', 'mspace', 'annotation', 'mpadded', 'mstyle', 'menclose',
        'svg', 'path', 'line', 'rect', 'circle', 'polyline', 'polygon', 'g',
      ],
      ADD_ATTR: [
        'xmlns', 'aria-hidden', 'style', 'class', 'mathvariant', 'encoding',
        'd', 'viewBox', 'width', 'height', 'fill', 'stroke', 'stroke-width',
        'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'points', 'transform', 'preserveAspectRatio',
        'target', 'rel',
        // img
        'src', 'alt', 'loading',
      ],
    });
  }, [content]);

  if (!content) return null;

  return (
    <div
      className={`q-content leading-relaxed ${className}`}
      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
    />
  );
}
