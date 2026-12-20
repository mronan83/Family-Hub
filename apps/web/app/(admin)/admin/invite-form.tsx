'use client';
// [ACC-03][D-170 (4), (8)] Invite an admin (WP-137): + on Admins opens it as a sheet (their email,
// Create link on its bar, then the link with Copy link and Share), and each invite waiting to join has
// a ⋯ with Copy link and Cancel invite, which asks first. No email is sent (01 §9.10).
import { Banner, Icon, Sheet } from '@familywise/ui';
import { type FormEvent, useEffect, useState, useSyncExternalStore } from 'react';
import { useFormAction } from '@/lib/forms';
import { createInvite, type InviteState, revokeInvite } from './actions';

const never = () => () => {};

/** Whether this browser can share a link (the phone's share sheet); never on the server. */
function useCanShare() {
  return useSyncExternalStore(
    never,
    () => typeof navigator.share === 'function',
    () => false,
  );
}

/**
 * [ACC-03] An invite's link, shown once: the link, Copy link and Share (no email is sent, 01 §9.10).
 */
function LinkRows({ link, email }: { link: string; email: string }) {
  // The link last copied: a new link reads Copy link again.
  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const copied = copiedLink === link;
  const canShare = useCanShare();
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopiedLink(link);
    } catch {
      setCopiedLink(null);
    }
  }
  return (
    <section className="fw-group" aria-live="polite" aria-labelledby="invite-link-heading">
      <h2 className="fw-group__title" id="invite-link-heading">
        <span>Invite link for {email}</span>
      </h2>
      <ul className="fw-group__list" role="list">
        <li className="fw-cell">
          <p className="fw-setlink" data-testid="invite-link">
            {link}
          </p>
        </li>
        <li className="fw-cell fw-cell--icon">
          <button type="button" className="fw-cell__hit fw-press" onClick={copy}>
            <span className="fw-cell__icon" data-tone="primary">
              <Icon name={copied ? 'check' : 'copy'} size={20} />
            </span>
            <span className="fw-cell__text">
              <span className="fw-cell__title">{copied ? 'Copied' : 'Copy link'}</span>
            </span>
          </button>
        </li>
        {canShare ? (
          <li className="fw-cell fw-cell--icon">
            <button
              type="button"
              className="fw-cell__hit fw-press"
              onClick={() =>
                navigator
                  .share({ title: 'Join our household on FamilyWise', url: link })
                  .catch(() => {})
              }
            >
              <span className="fw-cell__icon" data-tone="primary">
                <Icon name="link" size={20} />
              </span>
              <span className="fw-cell__text">
                <span className="fw-cell__title">Share</span>
              </span>
            </button>
          </li>
        ) : null}
      </ul>
      <p className="fw-group__foot">
        It works once, for 7 days, and anyone with it can join, so send it only to them.
      </p>
    </section>
  );
}

const INVITE_FORM = 'invite-admin';

/**
 * [ACC-03-a] + on Admins: Invite an admin as a sheet. Their email; Create link on its bar; then the
 * link with Copy link and Share. `shown` is a link already made (a dev page's).
 */
export function InviteAdmin({
  open: openAtFirst = false,
  shown,
}: {
  open?: boolean;
  shown?: InviteState;
}) {
  const [open, setOpen] = useState(false);
  const [state, onSubmit, pending] = useFormAction(createInvite, shown ?? ({} as InviteState));
  useEffect(() => {
    if (!openAtFirst) return;
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, [openAtFirst]);
  return (
    <>
      <button
        type="button"
        className="fw-pagebar__btn fw-pagebar__icon fw-press"
        aria-label="Invite an admin"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Icon name="plus" size={22} />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Invite an admin"
        cancelLabel="Cancel"
        action={{ label: 'Create link', form: INVITE_FORM, disabled: pending }}
      >
        <form id={INVITE_FORM} aria-label="Invite an admin" onSubmit={onSubmit}>
          <section className="fw-group" aria-labelledby="invite-email-heading">
            <h2 className="fw-group__title" id="invite-email-heading">
              <span>Their email</span>
            </h2>
            <ul className="fw-group__list" role="list">
              <li className="fw-cell fw-fcell">
                <input
                  className="fw-input"
                  type="email"
                  name="email"
                  autoComplete="off"
                  placeholder="name@example.com"
                  aria-label="Their email"
                  required
                />
              </li>
            </ul>
            <p className="fw-group__foot">They sign in with this email to join.</p>
          </section>
          {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
        </form>
        {state.link ? <LinkRows link={state.link} email={state.email ?? ''} /> : null}
      </Sheet>
    </>
  );
}

type MenuPage = 'menu' | 'cancel';

/**
 * [ACC-03-a] An invite's ⋯: when it was sent and runs out; Send a new link; Cancel invite in red, which
 * asks first (D-170 (4)). The link is kept only as a hash, so it can't be shown again: Send a new link
 * makes a new one for the same email (the one sent before stops working) and shows it to copy or share
 * (the owner's choice, 20 December).
 */
export function InviteMenu({
  id,
  email,
  line,
  open: openAtFirst = null,
  shown,
}: {
  id: string;
  email: string;
  /** "Invited by Alex on Sat, Oct 10. Runs out Sat, Oct 17." */
  line: string;
  /** Open at first, on that page (a dev page's). */
  open?: MenuPage | null;
  shown?: InviteState;
}) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState<MenuPage>(openAtFirst ?? 'menu');
  const [state, onSubmit, pending] = useFormAction(createInvite, shown ?? ({} as InviteState));
  const formId = `invite-again-${id}`;
  useEffect(() => {
    if (!openAtFirst) return;
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, [openAtFirst]);
  return (
    <>
      <button
        type="button"
        className="fw-rowmore fw-press"
        aria-label={`More for ${email}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setPage('menu');
          setOpen(true);
        }}
      >
        <Icon name="more" size={22} />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={email}
        cancelLabel="Close"
        back={page === 'menu' ? undefined : { label: 'Back', onBack: () => setPage('menu') }}
      >
        {page === 'menu' ? (
          <>
            <p className="fw-sheetline fw-menuline">{line}</p>
            <form
              id={formId}
              onSubmit={(e: FormEvent<HTMLFormElement>) => onSubmit(e)}
              aria-label={`A new link for ${email}`}
            >
              <input type="hidden" name="email" value={email} />
            </form>
            <section className="fw-group">
              <ul className="fw-group__list" role="list">
                <li className="fw-cell fw-cell--icon">
                  <button
                    type="submit"
                    form={formId}
                    className="fw-cell__hit fw-press"
                    disabled={pending}
                  >
                    <span className="fw-cell__icon" data-tone="primary">
                      <Icon name="send" size={20} />
                    </span>
                    <span className="fw-cell__text">
                      <span className="fw-cell__title">Send a new link</span>
                      <span className="fw-cell__sub">A new link; the one sent before stops</span>
                    </span>
                  </button>
                </li>
                <li className="fw-cell fw-cell--icon fw-cell--danger">
                  <button
                    type="button"
                    className="fw-cell__hit fw-press"
                    onClick={() => setPage('cancel')}
                  >
                    <span className="fw-cell__icon" data-tone="missed">
                      <Icon name="x-circle" size={20} />
                    </span>
                    <span className="fw-cell__text">
                      <span className="fw-cell__title">Cancel invite</span>
                    </span>
                  </button>
                </li>
              </ul>
              <p className="fw-group__foot">
                Cancelling stops the link working. You can invite them again.
              </p>
            </section>
            {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
            {state.link ? <LinkRows link={state.link} email={state.email ?? email} /> : null}
          </>
        ) : (
          <div className="fw-sheetpad">
            <p className="fw-setwords">
              Cancel the invite to {email}? Their link stops working. You can invite them again.
            </p>
            <form action={revokeInvite} onSubmit={() => setOpen(false)}>
              <input type="hidden" name="id" value={id} />
              <div className="fw-formend">
                <button type="submit" className="fw-btn fw-btn--danger fw-press">
                  <Icon name="x-circle" className="fw-btn__icon" />
                  <span>Cancel invite</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </Sheet>
    </>
  );
}
