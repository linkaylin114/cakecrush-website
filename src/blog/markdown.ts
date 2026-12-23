/**
 * Small Markdown renderer for blog posts. Everything is escaped first and only
 * the tags below are ever produced, so post content cannot inject HTML.
 * Supports: ## and ### headings, paragraphs, **bold**, *italic*, [links](url),
 * ![images](url), "- " and "1. " lists, "> " quotes and | tables |.
 */
export interface Heading {
  id: string;
  text: string;
}

export const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const isSafeUrl = (url: string) => /^(https?:\/\/|mailto:|tel:|\/(?![/\\])|#)/i.test(url);

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 80)
    .replace(/^-+|-+$/g, '');
}

function inline(raw: string): string {
  // Links become placeholders so * inside an address is not read as emphasis
  const links: string[] = [];
  const text = escapeHtml(raw.replace(/\u0000/g, '')).replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    (whole, label: string, url: string) => {
      if (!isSafeUrl(url)) return label;
      const external = /^https?:/i.test(url) ? ' target="_blank" rel="noopener"' : '';
      links.push(`<a href="${url}"${external}>${emphasis(label)}</a>`);
      return `\u0000${links.length - 1}\u0000`;
    }
  );
  return emphasis(text).replace(/\u0000(\d+)\u0000/g, (_, i) => links[Number(i)]);
}

const emphasis = (s: string) =>
  s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*([^*\s](?:[^*]*[^*\s])?)\*/g, '<em>$1</em>');

const plain = (s: string) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*/g, '').trim();
const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

const IMAGE = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;
const BLOCK_START = /^(#{1,4}\s|[-*]\s|\d+[.)]\s|>|\||!\[)/;

export function renderMarkdown(source: string): { html: string; headings: Heading[] } {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  const headings: Heading[] = [];
  const usedIds = new Set<string>();
  let i = 0;

  const takeWhile = (test: RegExp) => {
    const taken: string[] = [];
    while (i < lines.length && test.test(lines[i].trim())) taken.push(lines[i++].trim());
    return taken;
  };

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      i++;
      const text = plain(heading[2]);
      // The page title is the only h1
      if (heading[1].length <= 2) {
        const base = slugify(text) || 'muc';
        let id = base;
        for (let n = 2; usedIds.has(id); n++) id = `${base}-${n}`;
        usedIds.add(id);
        headings.push({ id, text });
        out.push(`<h2 id="${id}">${inline(heading[2])}</h2>`);
      } else {
        out.push(`<h3>${inline(heading[2])}</h3>`);
      }
      continue;
    }

    const image = line.match(IMAGE);
    if (image) {
      i++;
      if (isSafeUrl(image[2])) {
        const alt = escapeHtml(image[1]);
        out.push(
          `<figure><img src="${escapeHtml(image[2])}" alt="${alt}" loading="lazy" decoding="async">${
            alt ? `<figcaption>${alt}</figcaption>` : ''
          }</figure>`
        );
      }
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      out.push(`<ul>${takeWhile(/^[-*]\s+/).map((l) => `<li>${inline(l.replace(/^[-*]\s+/, ''))}</li>`).join('')}</ul>`);
      continue;
    }
    if (/^\d+[.)]\s+/.test(line)) {
      out.push(`<ol>${takeWhile(/^\d+[.)]\s+/).map((l) => `<li>${inline(l.replace(/^\d+[.)]\s+/, ''))}</li>`).join('')}</ol>`);
      continue;
    }
    if (line.startsWith('>')) {
      out.push(`<blockquote><p>${takeWhile(/^>/).map((l) => inline(l.replace(/^>\s?/, ''))).join('<br>')}</p></blockquote>`);
      continue;
    }
    if (line.startsWith('|') && /^\|?[\s:|-]+\|?$/.test((lines[i + 1] || '').trim()) && (lines[i + 1] || '').includes('-')) {
      const [head, , ...rows] = takeWhile(/^\|/);
      out.push(
        `<div class="table-scroll"><table><thead><tr>${cells(head)
          .map((c) => `<th scope="col">${inline(c)}</th>`)
          .join('')}</tr></thead><tbody>${rows
          .map((r) => `<tr>${cells(r).map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`
      );
      continue;
    }

    const paragraph = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !BLOCK_START.test(lines[i].trim())) paragraph.push(lines[i++].trim());
    out.push(`<p>${paragraph.map(inline).join('<br>')}</p>`);
  }

  return { html: out.join('\n'), headings };
}
