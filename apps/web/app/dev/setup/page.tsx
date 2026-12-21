import type { Metadata } from 'next';
import { SetupView, timezones } from '../../(admin)/setup/view';

// [ACC-01] Set up your household (WP-137) with no database, for the UI suite: signed in as Riley
// (the form with who will own it); ?state=new for signed out where an account is made here (your
// email and a password too); ?state=out for signed out with no way to make one (sign in first).
// ?theme=evening.
export const metadata: Metadata = { title: 'Set up your household', robots: { index: false } };

export default async function DevSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string; state?: string }>;
}) {
  const p = await searchParams;
  const theme = p.theme === 'evening' ? 'theme-evening' : 'theme-day';
  const signedIn = p.state !== 'new' && p.state !== 'out';
  return (
    <div className={`admin ${theme}`}>
      <SetupView
        email={signedIn ? 'riley@example.com' : null}
        canSetUp={p.state !== 'out'}
        withAccount={!signedIn}
        timezones={timezones()}
      />
    </div>
  );
}
