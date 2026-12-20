import { describe, expect, it } from 'vitest';
import { renderHelp } from '@/lib/help';
import { contentsLine, helpContents } from './contents';

const GUIDE = `# 07 — User Guide

> Version 0.6

## How this guide is kept current

Only for the people building it.

## Contents

- [Part A — User Guide](#part-a--user-guide)
  - [A1 Getting started](#a1-getting-started)
  - [A2 A parent's day](#a2-a-parents-day)
- [Part B — User Manual](#part-b--user-manual)
  - [B1 The admin app, page by page](#b1-the-admin-app-page-by-page)
  - [B8 Stories this guide covers](#b8-stories-this-guide-covers)

## Part A — User Guide

### A1 Getting started

Words.

### A2 A parent's day

More words.

## Part B — User Manual

### B1 The admin app, page by page

The reference.

### B8 Stories this guide covers

Left out of the app.
`;

describe('Help’s contents', () => {
  it('[NFR-15][D-72] Part A and Part B, each with its sections, from the guide’s own Contents', () => {
    const parts = helpContents(renderHelp(GUIDE).html);
    expect(parts).toEqual([
      {
        id: 'part-a--user-guide',
        title: 'Part A — User Guide',
        sections: [
          { id: 'a1-getting-started', title: 'A1 Getting started' },
          { id: 'a2-a-parents-day', title: "A2 A parent's day" },
        ],
      },
      {
        id: 'part-b--user-manual',
        title: 'Part B — User Manual',
        sections: [
          { id: 'b1-the-admin-app-page-by-page', title: 'B1 The admin app, page by page' },
        ],
      },
    ]);
    // Help leaves out what is only for the people building FamilyWise; each link lands on its heading.
    const html = renderHelp(GUIDE).html;
    for (const s of parts.flatMap((p) => p.sections)) expect(html).toContain(`id="${s.id}"`);
    expect(contentsLine(parts)).toBe('Part A, 2 tasks · Part B, 1 reference');
    expect(helpContents('<p>No contents</p>')).toEqual([]);
  });
});
