import { Avatar, type AvatarKey, Icon, type MemberColor } from '@familywise/ui';
import Link from 'next/link';
import { linkMe } from './link-actions';

export interface LinkCandidate {
  id: string;
  displayName: string;
  avatarKey: AvatarKey | null;
  color: MemberColor;
}

/**
 * [CHR-14][CHR-15][ACC-04] "Which one is you?" (D-61): a parent whose sign-in isn't linked to anyone in
 * the family chooses themselves among the adults with no sign-in, in one tap, on the page they need it
 * for. A parent whose own record says Child is told how to change it, and one not in the family yet
 * how to add themselves. [CHR-15-a][D-170 (9)] A group with a row per adult (WP-137).
 */
export function LinkMe({
  candidates,
  back,
  purpose,
}: {
  candidates: LinkCandidate[];
  /** The page to come back to once linked. */
  back: '/admin/reminders' | '/admin/my';
  /** What linking is for here: "your reminders", "your tasks". */
  purpose: string;
}) {
  return (
    <section className="fw-group fw-linkme" aria-labelledby="link-me-heading">
      <h2 className="fw-group__title" id="link-me-heading">
        <span>Which one is you?</span>
      </h2>
      {/* [CHR-15-a][D-170 (9)] A row per adult, each its face (WP-137); the words are today's. */}
      <ul className="fw-group__list" role="list" aria-label="Adults without a sign-in">
        {candidates.length > 0 ? (
          candidates.map((m) => (
            <li key={m.id} className="fw-cell fw-cell--icon">
              <form action={linkMe}>
                <input type="hidden" name="member" value={m.id} />
                <input type="hidden" name="back" value={back} />
                <button type="submit" className="fw-cell__hit fw-press">
                  <Avatar
                    name={m.displayName}
                    avatarKey={m.avatarKey}
                    color={m.color}
                    size={36}
                    decorative
                  />
                  <span className="fw-cell__text">
                    <span className="fw-cell__title">I’m {m.displayName}</span>
                  </span>
                  <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
                </button>
              </form>
            </li>
          ))
        ) : (
          <li className="fw-cell">
            <div className="fw-cell__hit">
              <span className="fw-cell__text">
                <span className="fw-cell__sub">
                  Every adult in the family already has a sign-in.
                </span>
              </span>
            </div>
          </li>
        )}
      </ul>
      <p className="fw-group__foot">
        Your sign-in isn’t linked to anyone in the family yet. Choose yourself, and {purpose} will
        find you. Not listed? Only an adult can have a sign-in: if your record says Child, open it
        on <Link href="/admin/members">Members</Link> and choose Adult. Not in the family yet?{' '}
        <Link href="/admin/members/new">Add yourself</Link> as an adult.
      </p>
    </section>
  );
}
