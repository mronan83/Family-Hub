import { Logo } from '@familywise/ui';
import { SetupForm } from './form';

/** Every timezone this runtime knows, UTC among them. */
export function timezones(): string[] {
  const zones = Intl.supportedValuesOf('timeZone');
  return zones.includes('UTC') ? zones : [...zones, 'UTC'];
}

/**
 * [ACC-01] Set up your household: signed in, the form with who will own it; signed out where an
 * account can be made here, the form with an email and password too; otherwise, sign in first.
 * [ACC-01-a][D-170 (13)] On the redesign (WP-137): one grouped form, Create household at its end.
 */
export function SetupView({
  email,
  canSetUp,
  withAccount,
  timezones,
}: {
  /** The signed-in person's email, if any. */
  email: string | null;
  /** Whether the form shows: signed in, or an account can be made here. */
  canSetUp: boolean;
  withAccount: boolean;
  timezones: string[];
}) {
  return (
    <main className="fw-page fw-setup">
      <header className="fw-setup__bar">
        <Logo width={150} />
      </header>
      <header className="fw-groc__head">
        <h1 className="fw-type-large">Set up your household</h1>
        {canSetUp ? (
          email ? (
            <p className="fw-type-subhead">
              Signed in as {email}. You’ll be the household’s owner.
            </p>
          ) : (
            <p className="fw-type-subhead">
              You’ll be the household’s owner. Already have an account?{' '}
              <a href="/sign-in?next=%2Fsetup">Sign in first</a>.
            </p>
          )
        ) : (
          <p className="fw-type-subhead">
            <a href="/sign-in?next=%2Fsetup">Sign in</a> first, then come back here with your setup
            code.
          </p>
        )}
      </header>
      {canSetUp ? <SetupForm timezones={timezones} withAccount={withAccount} /> : null}
      <p className="fw-group__foot fw-setup__foot">
        Joining a household someone else runs? Open the invite link they sent you instead.{' '}
        <a href="/help#a1-getting-started">Help: getting started, step by step</a>
      </p>
    </main>
  );
}
