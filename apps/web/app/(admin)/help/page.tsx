import { Icon, Logo } from '@familywise/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { loadHelp } from '@/lib/help';
import { contentsLine, helpContents } from './contents';
import { ContentsRow } from './contents-sheet';
import { HelpDiagrams } from './diagrams';
import { HelpParts } from './parts';

export const metadata: Metadata = {
  title: 'Help',
  description: 'How to set up and use FamilyWise: the user guide and manual.',
};

// Built once, from docs/07-user-guide.md, when the app is built (D-72).
export const dynamic = 'force-static';

/**
 * [D-72] Help: the user guide and manual, in the app. Open to anyone, signed in or not, so a parent
 * setting up a household can read it before they have an account; it holds the made-up demo family
 * only. The admin menu, Settings, sign-in and setup link here.
 * [NFR-15-e][D-170 (12)] A reading page on the redesign (WP-137): ‹ FamilyWise in its bar; Part A and
 * Part B's sections as groups beside the guide on a laptop, a Contents row that opens them as a sheet
 * on a phone. The guide's words don't change.
 */
export default function HelpPage() {
  const { version, html } = loadHelp();
  const parts = helpContents(html);
  return (
    <main className="fw-page fw-help fw-helppage">
      <header className="fw-helppage__bar">
        <Logo width={150} />
        <Link href="/admin" className="fw-pagebar__btn fw-press fw-pagebar__back">
          <Icon name="chevron-left" size={22} />
          FamilyWise
        </Link>
      </header>
      <header className="fw-groc__head">
        <h1 className="fw-type-large">Help</h1>
        <p className="fw-type-subhead">
          The FamilyWise user guide and manual{version ? `, version ${version}` : ''}. Part A walks
          through each task; Part B is the reference for every page and screen.
        </p>
      </header>
      <ContentsRow parts={parts} line={contentsLine(parts)} />
      <div className="fw-helppage__cols">
        <article className="fw-help__body" dangerouslySetInnerHTML={{ __html: html }} />
        <nav className="fw-helppage__side fw-lap-only" aria-label="Contents">
          <HelpParts parts={parts} />
        </nav>
      </div>
      <HelpDiagrams />
    </main>
  );
}
