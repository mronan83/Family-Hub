import { Button, Icon, type IconName } from '@familywise/ui';
import { brandOf, type GroceryBrand, withBrand } from '@/lib/grocery-brands';
import type { GroceryCategory, GroceryStore, SuggestContext } from '@/lib/groceries';
import { suggest } from '@/lib/groceries';
import {
  learningWords,
  notNowUntil,
  rhythmWords,
  runningLowWords,
  type StaplesView,
  statusWords,
} from '@/lib/grocery-staples';
import { addStaple, setStapleChoice } from './actions';

/** A thing's category's icon in a tile, as the mockup draws it. */
function Tile({
  categoryId,
  categories,
}: {
  categoryId: string;
  categories: readonly GroceryCategory[];
}) {
  const icon = (categories.find((c) => c.id === categoryId)?.icon ?? 'shopping-cart') as IconName;
  return (
    <span className="fw-cell__icon" data-tone="primary" aria-hidden="true">
      <Icon name={icon} size={20} />
    </span>
  );
}

/**
 * [MEAL-21][US-716] Groceries' Running low? (WP-106, D-138 (7), D-150): the staples due and not on
 * the list, most overdue first, each with its usual gap, when it was last got and where, **Add**
 * (the one way in, last time's category, store and brand) and **Not now** (hidden one more gap).
 * Open while anything is due; with nothing due it folds to "Nothing due". Nothing is added by itself.
 */
export function RunningLow({
  view,
  ctx,
  stores,
  brands,
  today,
  inline = false,
}: {
  view: StaplesView;
  ctx: SuggestContext;
  stores: readonly GroceryStore[];
  brands: readonly GroceryBrand[];
  today: string;
  /** [NFR-13-p] The laptop's column: with its heading. On a phone it is a sheet's body. */
  inline?: boolean;
}) {
  const due = view.runningLow;
  return (
    <section className="fw-group" aria-labelledby={inline ? 'low-heading' : undefined}>
      {inline ? (
        <h2 className="fw-group__title" id="low-heading">
          <span>Running low?</span>
          {due.length > 0 ? <span className="fw-group__aside">{due.length}</span> : null}
        </h2>
      ) : null}
      {due.length === 0 ? (
        <p className="fw-groc__none">Nothing is due. Staples shows what’s learned.</p>
      ) : (
        <ul className="fw-group__list" role="list" aria-label="Running low">
          {due.map((s) => {
            const at = suggest(s.name, ctx);
            const brand = brandOf(at?.brandId ?? null, brands);
            const store = stores.find((x) => x.id === at?.storeId)?.name ?? null;
            return (
              <li key={s.key} className="fw-cell fw-cell--icon fw-groc__act fw-groc__act--under">
                <div className="fw-cell__hit">
                  <Tile categoryId={at?.categoryId ?? ''} categories={ctx.categories} />
                  <span className="fw-cell__text">
                    <span className="fw-cell__title">{withBrand(s.name, brand)}</span>
                    <span className="fw-cell__sub">{runningLowWords(s, store)}</span>
                  </span>
                  <span className="fw-groc__acts">
                    <form action={addStaple}>
                      <input type="hidden" name="name" value={s.name} />
                      <input type="hidden" name="key" value={s.key} />
                      <input type="hidden" name="categoryId" value={at?.categoryId ?? ''} />
                      <input type="hidden" name="storeId" value={at?.storeId ?? ''} />
                      <input type="hidden" name="brandId" value={at?.brandId ?? ''} />
                      <Button
                        type="submit"
                        variant="secondary"
                        icon="plus"
                        aria-label={`Add ${s.name} to the list`}
                      >
                        Add
                      </Button>
                    </form>
                    <form action={setStapleChoice}>
                      <input type="hidden" name="name" value={s.name} />
                      <input type="hidden" name="key" value={s.key} />
                      <input type="hidden" name="choice" value="not_now" />
                      <input type="hidden" name="until" value={notNowUntil(today, s.gap)} />
                      <Button type="submit" variant="ghost" aria-label={`Not now: ${s.name}`}>
                        Not now
                      </Button>
                    </form>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="fw-group__foot fw-groc__lowhelp">
        From how often each is bought. Nothing is added by itself.{' '}
        <a href="?open=staples">Staples</a>
      </p>
    </section>
  );
}

/**
 * [MEAL-21] Groceries' Staples (WP-106): what FamilyWise has learned from what's ticked as got, here
 * and at the board, each with its gap and state and **Don't suggest**; what it's still learning;
 * and what the household chose not to have suggested, each with **Suggest again**.
 */
export function Staples({
  view,
  ctx,
  timezone,
}: {
  view: StaplesView;
  ctx: SuggestContext;
  timezone: string;
}) {
  const cat = (name: string) => suggest(name, ctx)?.categoryId ?? '';
  const choice = (key: string, name: string, value: 'off' | 'on', label: string) => (
    <form action={setStapleChoice}>
      <input type="hidden" name="name" value={name} />
      <input type="hidden" name="key" value={key} />
      <input type="hidden" name="choice" value={value} />
      <Button
        type="submit"
        variant={value === 'on' ? 'secondary' : 'ghost'}
        aria-label={`${label}: ${name}`}
      >
        {label}
      </Button>
    </form>
  );
  const learning = view.learning;
  const firstFew = learning.slice(0, 3).map((l) => `${l.name} (${learningWords(l)})`);
  return (
    <>
      <section className="fw-group" aria-labelledby="staples-learned">
        <h2 className="fw-group__title" id="staples-learned">
          <span>Learned</span>
          <span className="fw-group__aside">{view.learned.length}</span>
        </h2>
        {view.learned.length === 0 ? (
          <p className="fw-groc__none">Nothing yet.</p>
        ) : (
          <ul className="fw-group__list" role="list" aria-label="Learned">
            {view.learned.map((s) => (
              <li key={s.key} className="fw-cell fw-cell--icon fw-groc__act">
                <div className="fw-cell__hit">
                  <Tile categoryId={cat(s.name)} categories={ctx.categories} />
                  <span className="fw-cell__text">
                    <span className="fw-cell__title">{s.name}</span>
                    <span className="fw-cell__sub">
                      {rhythmWords(s)} ·{' '}
                      {s.status.kind === 'running-low' ? (
                        <b className="fw-groc__low">Running low</b>
                      ) : (
                        statusWords(s)
                      )}
                    </span>
                  </span>
                  <span className="fw-groc__acts">
                    {choice(s.key, s.name, 'off', 'Don’t suggest')}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="fw-group__foot">
          Learned from what’s ticked as got, here and at the board. A staple has{' '}
          <b>3 buys in 90 days</b> at a steady rhythm, seen at least twice, with up to{' '}
          <b>2 skipped</b> rhythms.
        </p>
      </section>
      <section className="fw-group" aria-labelledby="staples-learning">
        <h2 className="fw-group__title" id="staples-learning">
          <span>Still learning</span>
          <span className="fw-group__aside">{learning.length}</span>
        </h2>
        <p className="fw-groc__none">
          {learning.length === 0
            ? 'Nothing.'
            : `${firstFew.join(' · ')}${learning.length > 3 ? ` · and ${learning.length - 3} more` : ''}`}
        </p>
      </section>
      {view.off.length > 0 ? (
        <section className="fw-group" aria-labelledby="staples-off">
          <h2 className="fw-group__title" id="staples-off">
            <span>Not suggested</span>
            <span className="fw-group__aside">{view.off.length}</span>
          </h2>
          <ul className="fw-group__list" role="list" aria-label="Not suggested">
            {view.off.map((s) => (
              <li key={s.key} className="fw-cell fw-cell--icon fw-groc__act">
                <div className="fw-cell__hit">
                  <Tile categoryId={cat(s.name)} categories={ctx.categories} />
                  <span className="fw-cell__text">
                    <span className="fw-cell__title">{s.name}</span>
                    <span className="fw-cell__sub">
                      You chose Don’t suggest on{' '}
                      {new Intl.DateTimeFormat('en-US', {
                        month: 'short',
                        day: 'numeric',
                        timeZone: timezone,
                      }).format(new Date(s.offAt))}
                    </span>
                  </span>
                  <span className="fw-groc__acts">
                    {choice(s.key, s.name, 'on', 'Suggest again')}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
