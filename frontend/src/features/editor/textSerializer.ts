import * as Y from 'yjs';

/**
 * Renders the shared rich-text fragment as HTML for read-only views
 * (reading mode, page flip and PDF export), so those views do not need a
 * Tiptap instance per page.
 */

const NODE_TAGS: Record<string, string> = {
  paragraph: 'p',
  heading: 'h2',
  bulletList: 'ul',
  orderedList: 'ol',
  listItem: 'li',
  blockquote: 'blockquote',
  codeBlock: 'pre',
  horizontalRule: 'hr',
  hardBreak: 'br',
};

const MARK_TAGS: Record<string, string> = {
  bold: 'strong',
  italic: 'em',
  underline: 'u',
  strike: 's',
  highlight: 'mark',
  code: 'code',
  link: 'a',
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function styleFromAttributes(tag: string, attrs: Record<string, unknown>): string {
  const styles: string[] = [];
  if (typeof attrs.textAlign === 'string') styles.push(`text-align:${attrs.textAlign}`);
  if (typeof attrs.color === 'string' && tag === 'span') styles.push(`color:${attrs.color}`);
  if (typeof attrs.fontFamily === 'string' && tag === 'span') {
    styles.push(`font-family:${attrs.fontFamily.replace(/"/g, "'")}`);
  }
  if (typeof attrs.fontSize === 'string' && tag === 'span') styles.push(`font-size:${attrs.fontSize}`);
  if (typeof attrs.backgroundColor === 'string' && tag === 'span') {
    styles.push(`background-color:${attrs.backgroundColor}`);
  }
  return styles.length ? ` style="${escapeHtml(styles.join(';'))}"` : '';
}

function attributesOf(node: Y.XmlElement): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const attrs = node.getAttributes();
  Object.entries(attrs).forEach(([key, value]) => {
    if (value !== null && value !== undefined) out[key] = value;
  });
  return out;
}

function renderChildren(parent: Y.XmlFragment | Y.XmlElement): string {
  let html = '';
  parent.forEach((child) => {
    html += renderNode(child);
  });
  return html;
}

function renderNode(node: Y.XmlElement | Y.XmlText | Y.XmlHook): string {
  if (node instanceof Y.XmlText) {
    const text = escapeHtml(node.toString());
    if (!text) return '';
    return text.replace(/\n/g, '<br />');
  }

  if (!(node instanceof Y.XmlElement)) return '';

  const name = node.nodeName;
  const attrs = attributesOf(node);
  const children = renderChildren(node);

  if (name === 'heading') {
    const level = Math.min(4, Math.max(1, Number(attrs.level) || 2));
    return `<h${level}${styleFromAttributes('heading', attrs)}>${children}</h${level}>`;
  }

  if (name === 'span' || name === 'textStyle') {
    return `<span${styleFromAttributes('span', attrs)}>${children}</span>`;
  }

  if (name === 'link') {
    const href = typeof attrs.href === 'string' ? escapeHtml(attrs.href) : '#';
    return `<a href="${href}" target="_blank" rel="noreferrer noopener">${children}</a>`;
  }

  if (name === 'horizontalRule') return '<hr />';
  if (name === 'hardBreak') return '<br />';
  if (name === 'image') return '';

  const markTag = MARK_TAGS[name];
  if (markTag) return `<${markTag}>${children}</${markTag}>`;

  const tag = NODE_TAGS[name];
  if (tag) return `<${tag}${styleFromAttributes(tag, attrs)}>${children}</${tag}>`;

  return children;
}

export function fragmentToHtml(fragment: Y.XmlFragment | null | undefined): string {
  if (!fragment) return '';
  const html = renderChildren(fragment);
  return html.trim() ? html : '';
}

export function fragmentToPlainText(fragment: Y.XmlFragment | null | undefined): string {
  if (!fragment) return '';
  const parts: string[] = [];
  const walk = (node: Y.XmlFragment | Y.XmlElement) => {
    node.forEach((child) => {
      if (child instanceof Y.XmlText) parts.push(child.toString());
      else if (child instanceof Y.XmlElement) {
        if (child.nodeName === 'paragraph' || child.nodeName === 'heading') parts.push('\n');
        walk(child);
      }
    });
  };
  walk(fragment);
  return parts
    .join('')
    .replace(/\n{2,}/g, '\n')
    .replace(/\s+/g, ' ')
    .trim();
}
