import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { adminHousehold, signedIn } from '@/lib/auth/session';
import { adminClient } from '@/lib/supabase/admin';
import { serverClient } from '@/lib/supabase/server';
import { SetupView, timezones } from './view';

export const metadata: Metadata = { title: 'Set up your household' };

// [ACC-01] Onboarding: a household with its timezone and week start, and its owner. Reached with a
// setup code; a parent joining an existing household uses an invite link instead.
export default async function SetupPage() {
  const db = await serverClient();
  const user = db ? await signedIn(db) : null;
  if (db && user && (await adminHousehold(db, user.userId))) redirect('/admin');
  // Signed out, the account is created here, which needs the secret key: production only.
  const canCreateAccount = !user && adminClient() !== null;

  return (
    <SetupView
      email={user?.email ?? null}
      canSetUp={!!user || canCreateAccount}
      withAccount={!user}
      timezones={timezones()}
    />
  );
}
