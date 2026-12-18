import { Avatar, type AvatarKey, Button, Icon, type MemberColor } from '@familywise/ui';
import { dayAndTime } from '@/lib/format';
import { brandOf, type GroceryBrand, withBrand } from '@/lib/grocery-brands';
import type { Person, WaitingAsk } from '@/lib/groceries';
import { decideGroceryAsks, setGroceryAskOk } from './actions';

/**
 * [MEAL-22][US-717][NFR-13-p] Groceries' Asked for (WP-107, D-149; on the redesign, WP-134,
 * D-166 (2)): the children's asks from the board that wait for a parent, each with who, when and
 * where, Add it and Not this time. On a phone it is the sheet behind "2 asked for"; on a laptop the
 * same rows sit in the column beside the list. Add all is a form of its own (`formId`), so the
 * phone's sheet can send it from its bar.
 */
export function AskList({
  asks,
  people,
  brands,
  timezone,
  formId,
  inline = false,
}: {
  asks: readonly WaitingAsk[];
  people: readonly Person[];
  brands: readonly GroceryBrand[];
  timezone: string;
  /** Add all's form id: one per copy of the list on the page. */
  formId: string;
  /** The laptop's column: its heading and Add all at the heading's end. */
  inline?: boolean;
}) {
  const who = (id: string) => people.find((p) => p.id === id);
  const n = asks.length;
  const children = people.filter((p) => p.role === 'child');
  const waiting = children.filter((c) => c.askOk !== false).map((c) => c.name);
  const addAll =
    n > 1 ? (
      <form id={formId} action={decideGroceryAsks} className="fw-groc__askall">
        {asks.map((a) => (
          <input key={a.id} type="hidden" name="ids" value={a.id} />
        ))}
        <input type="hidden" name="approve" value="true" />
        {inline ? (
          <Button type="submit" variant="ghost" icon="check">
            Add all
          </Button>
        ) : null}
      </form>
    ) : null;
  const headingId = `${formId}-heading`;
  return (
    <section className="fw-group" aria-labelledby={inline ? headingId : undefined}>
      {inline ? (
        <h2 className="fw-group__title" id={headingId}>
          <span>Asked for{n > 0 ? <span className="fw-groc__wait"> {n} waiting</span> : null}</span>
          {addAll ? <span className="fw-group__aside">{addAll}</span> : null}
        </h2>
      ) : (
        addAll
      )}
      {n === 0 ? (
        <p className="fw-groc__none">No asks wait for you.</p>
      ) : (
        <ul className="fw-group__list" role="list" aria-label="Asks waiting">
          {asks.map((a) => {
            const m = who(a.memberId);
            const brand = brandOf(a.brandId, brands);
            return (
              <li key={a.id} className="fw-cell fw-cell--icon fw-groc__act fw-groc__act--under">
                <div className="fw-cell__hit">
                  {m ? (
                    <Avatar
                      name={m.name}
                      avatarKey={m.avatarKey as AvatarKey | null}
                      color={m.color as MemberColor}
                      size={36}
                      decorative
                    />
                  ) : (
                    <Icon name="person" size={36} />
                  )}
                  <span className="fw-cell__text">
                    <span className="fw-cell__title">{withBrand(a.name, brand)}</span>
                    <span className="fw-cell__sub">
                      {m?.name ?? 'A child'} asked
                      {a.board ? ` at the ${a.board} board` : ''} ·{' '}
                      {dayAndTime(a.askedAt, timezone)}
                    </span>
                  </span>
                  <span className="fw-groc__acts">
                    <form action={decideGroceryAsks}>
                      <input type="hidden" name="ids" value={a.id} />
                      <input type="hidden" name="approve" value="true" />
                      <Button type="submit" icon="check" aria-label={`Add ${a.name} to the list`}>
                        Add it
                      </Button>
                    </form>
                    <form action={decideGroceryAsks}>
                      <input type="hidden" name="ids" value={a.id} />
                      <input type="hidden" name="approve" value="false" />
                      <Button
                        type="submit"
                        variant="ghost"
                        aria-label={`Not this time: ${a.name}${m ? `, ${m.name}’s ask` : ''}`}
                      >
                        Not this time
                      </Button>
                    </form>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {children.length > 0 ? (
        <p className="fw-group__foot">
          {waiting.length === 0
            ? 'No child’s asks wait for your OK.'
            : `${andWords(waiting.map((w) => `${w}’s`))} asks wait for your OK.`}{' '}
          Change it in <a href="?open=settings">List settings</a>.
        </p>
      ) : null}
    </section>
  );
}

const andWords = (names: readonly string[]) =>
  names.length <= 1
    ? (names[0] ?? '')
    : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

/**
 * [MEAL-22][NFR-13-s] Each child's "Wait for a grown-up's OK" (D-149 (4)), in List settings
 * (D-166 (3)): a switch per child, the whole row its label. Each switch is its own form, sent as
 * it changes, as before.
 */
export function AskOkSwitches({ people }: { people: readonly Person[] }) {
  const children = people.filter((p) => p.role === 'child');
  if (children.length === 0) return null;
  return (
    <section className="fw-group" aria-labelledby="ask-ok-heading">
      <h2 className="fw-group__title" id="ask-ok-heading">
        <span>Wait for a grown-up’s OK</span>
      </h2>
      <ul className="fw-group__list" role="list">
        {children.map((c) => {
          const on = c.askOk !== false;
          return (
            <li key={c.id} className="fw-cell fw-cell--icon">
              <form action={setGroceryAskOk}>
                <input type="hidden" name="member" value={c.id} />
                <input type="hidden" name="ok" value={on ? 'false' : 'true'} />
                <button
                  type="submit"
                  role="switch"
                  aria-checked={on}
                  aria-label={`${c.name}’s asks wait for a grown-up’s OK`}
                  className="fw-cell__hit fw-press fw-groc__okrow"
                >
                  <Avatar
                    name={c.name}
                    avatarKey={c.avatarKey as AvatarKey | null}
                    color={c.color as MemberColor}
                    size={32}
                    decorative
                  />
                  <span className="fw-cell__text">
                    <span className="fw-cell__title">{c.name}</span>
                  </span>
                  <span className="fw-toggle__track" aria-hidden="true">
                    <span className="fw-toggle__knob" />
                  </span>
                </button>
              </form>
            </li>
          );
        })}
      </ul>
      <p className="fw-group__foot">
        When it’s on, what a child asks for at the board waits in Asked for. When it’s off, it goes
        straight on the list. A grown-up’s ask never waits.
      </p>
    </section>
  );
}
