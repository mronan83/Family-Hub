import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { anchor, guidePath, jpegSize, loadHelp, renderHelp } from './help';

// [D-72] Help is the user guide (docs/07) made into a page at build time.
const page = loadHelp();
const root = dirname(dirname(guidePath()));

describe('Help', () => {
  it('[D-72] says which version of the guide it is', () => {
    expect(page.version).toMatch(/^\d+\.\d+$/);
  });

  it("[D-72] every link inside the guide lands on one of the page's headings", () => {
    const ids = new Set([...page.html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    const links = [...page.html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThan(20);
    expect(links.filter((l) => !ids.has(l))).toEqual([]);
  });

  it('[D-72] keeps out what is only for the people building FamilyWise', () => {
    expect(page.html).not.toContain('How this guide is kept current');
    expect(page.html).not.toContain('Stories this guide covers');
    expect(page.html).not.toContain('covers:');
    expect(page.html).not.toContain('guide-exclusions');
    expect(page.html).toContain('id="a1-getting-started"');
    expect(page.html).toContain('id="b7-coming-soon"');
  });

  it('[D-72] shows every picture from the guide, each one there to show', () => {
    const shots = [...page.html.matchAll(/<img src="\/guide\/img\/([^"]+)" alt="([^"]*)"/g)];
    expect(shots.length).toBeGreaterThan(20);
    for (const [, file, alt] of shots) {
      expect(existsSync(join(root, 'docs/guide/img', file!)), file).toBe(true);
      expect(alt!.length, file).toBeGreaterThan(20);
    }
  });

  it('[NFR-11-j][D-72] gives every picture its width and height, so the page is laid out before it loads', () => {
    const shots = [
      ...page.html.matchAll(
        /<img src="\/guide\/img\/([^"]+)" alt="[^"]*" width="(\d+)" height="(\d+)"/g,
      ),
    ];
    expect(shots.length).toBe([...page.html.matchAll(/<img /g)].length);
    for (const [, file, width, height] of shots) {
      expect(jpegSize(readFileSync(join(root, 'docs/guide/img', file!))), file).toEqual({
        width: Number(width),
        height: Number(height),
      });
    }
  });

  it('[NFR-11-j] reads a JPEG’s size from its frame header, past the segments before it, and nothing from other bytes', () => {
    // SOI, an APP0 of 4 bytes, fill, then SOF2 (progressive): 8 bits, 300 high, 780 wide.
    const jpeg = Uint8Array.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xff, 0xc2, 0x00, 0x11, 0x08, 0x01,
      0x2c, 0x03, 0x0c, 0x03, 0x01, 0x22, 0x00,
    ]);
    expect(jpegSize(jpeg)).toEqual({ width: 780, height: 300 });
    // A Huffman table (C4) is not a frame.
    const dht = Uint8Array.from([
      0xff, 0xd8, 0xff, 0xc4, 0x00, 0x04, 0x01, 0x02, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x10,
      0x00, 0x20, 0x03, 0x01, 0x22,
    ]);
    expect(jpegSize(dht)).toEqual({ width: 32, height: 16 });
    expect(jpegSize(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]))).toBeNull();
    expect(jpegSize(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x01]))).toBeNull();
    // A picture whose size isn't known is written without one.
    expect(renderHelp(readFileSync(guidePath(), 'utf8')).html).not.toContain(' width="');
  });

  it('[D-72] keeps diagrams as source for the browser to draw, and wraps tables to scroll', () => {
    const md = readFileSync(guidePath(), 'utf8');
    const diagrams = (md.match(/^```mermaid/gm) ?? []).length;
    expect(page.html.match(/<pre class="mermaid">/g)).toHaveLength(diagrams);
    expect(page.html).toContain('<div class="fw-help__table"><table>');
  });

  it("uses GitHub's heading anchors", () => {
    expect(anchor("A2 A parent's day")).toBe('a2-a-parents-day');
    expect(anchor('Part A — User Guide')).toBe('part-a--user-guide');
    expect(anchor('"Not actually done"')).toBe('not-actually-done');
  });

  it('marks tips and notes, and escapes code', () => {
    const { html } = renderHelp(
      '# T\n\n> Version 9.9\n\n## How this guide is kept current\n\nx\n\n## B8 Stories this guide covers\n\ny\n\n## Part\n\n> **Tip:** do it.\n\n```\n<b>\n```\n',
    );
    expect(html).toContain('fw-help__callout--tip');
    expect(html).toContain('&lt;b&gt;');
  });
});
