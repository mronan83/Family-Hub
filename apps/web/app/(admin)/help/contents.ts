// [D-72][NFR-15-e][D-170 (12)] Help's contents, from the guide's own Contents list as Help renders it:
// Part A and Part B, each with its sections (the ones Help leaves out are already gone from it). On a
// laptop they sit beside the guide as groups; on a phone a Contents row opens them as a sheet.

export interface HelpPart {
  id: string;
  title: string;
  sections: { id: string; title: string }[];
}

const decode = (s: string) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

/** The parts and their sections, from the rendered guide's Contents (an empty list without one). */
export function helpContents(html: string): HelpPart[] {
  const start = html.indexOf('<h2 id="contents">');
  if (start < 0) return [];
  const end = html.indexOf('<h2 ', start + 1);
  const block = html.slice(start, end < 0 ? undefined : end);
  const parts: HelpPart[] = [];
  for (const m of block.matchAll(/<a href="#([^"]+)">([\s\S]*?)<\/a>/g)) {
    const [, id, text] = m;
    if (id!.startsWith('part-')) parts.push({ id: id!, title: decode(text!), sections: [] });
    else parts.at(-1)?.sections.push({ id: id!, title: decode(text!) });
  }
  return parts;
}

/** "Part A, 16 tasks · Part B, 7 references": the Contents row's line on a phone. */
export function contentsLine(parts: HelpPart[]): string {
  return parts
    .map((p, i) => {
      const n = p.sections.length;
      const what = i === 0 ? (n === 1 ? 'task' : 'tasks') : n === 1 ? 'reference' : 'references';
      return `${p.title.replace(/\s+—.*$/, '')}, ${n} ${what}`;
    })
    .join(' · ');
}
