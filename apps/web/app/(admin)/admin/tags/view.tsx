import { Banner, Button, Icon } from '@familywise/ui';
import Link from 'next/link';
import { SETTINGS_HREF } from '@/lib/admin-nav';
import type { TagRow as TagData } from '../chores/data';
import { FormSheet } from '../calendars/sheets';
import { OpenSheet, SheetRow } from '../groceries/sheets';
import { AdminHeader } from '../header';
import type { NavWho } from '../nav';
import { setTagArchived } from './actions';
import { TagRow } from './rows';
import { tagFormId } from '../calendars/ids';
import { TagForm } from './tag-form';

/**
 * [CHR-10][CHR-10-a][D-170 (10)] The household's tags (D-33) on the redesign (WP-137): ‹ Settings and
 * + in the page bar; Our tags, each a row (its icon in its color, its name, how many items) that
 * opens Edit as a sheet, with ⋯ for Edit, See its items and Archive (asks first); + (in the page bar
 * and on the group's heading) opens Add a tag, the same sheet; Archived a row that opens a sheet
 * with Restore. Items, filters and goals keep a tag's id, so a rename changes nothing they count, and
 * an archived tag keeps working for the goals and history that use it while it is no longer offered
 * for new items. A tag edited comes back with Edit open, and Archived after an archive (NFR-18-i);
 * with no tag yet, Add a tag is open.
 */
export function TagsView({
  tags,
  uses,
  saved,
  open = null,
  waiting,
  who,
  menu = null,
}: {
  tags: TagData[];
  /** How many items use each tag, by its id. */
  uses: Record<string, number>;
  saved: string | null;
  /** "add", "archived", or a tag's id: the sheet saved in. */
  open?: string | null;
  waiting?: number;
  who?: NavWho | null;
  /** The dev page's picture of a tag's ⋯ open: its id. */
  menu?: string | null;
}) {
  const active = tags.filter((t) => !t.archivedAt);
  const archived = tags.filter((t) => t.archivedAt);
  const plus = <OpenSheet name="add-tag" label="Add a tag" icon="plus" />;
  return (
    <main className="fw-page fw-page--wide fw-plist fw-ctpage">
      <AdminHeader current="/admin/tags" waiting={waiting} who={who} crumb={false} />
      <nav className="fw-pagebar" aria-label="Tags">
        <Link href={SETTINGS_HREF} className="fw-pagebar__btn fw-press fw-pagebar__back">
          <Icon name="chevron-left" size={22} />
          Settings
        </Link>
        <span className="fw-pagebar__grow" />
        {plus}
      </nav>
      <header className="fw-groc__head">
        <h1 className="fw-type-large">Tags</h1>
        <p className="fw-type-subhead">
          Tags group chores and tasks, like Morning or Kitchen. Renaming a tag keeps every goal
          working.
        </p>
      </header>
      {saved ? <Banner kind="info">Saved {saved}.</Banner> : null}

      <section className="fw-group" aria-labelledby="our-tags-heading">
        <h2 className="fw-group__title" id="our-tags-heading">
          <span>Our tags</span>
          <span className="fw-group__aside">{plus}</span>
        </h2>
        <ul className="fw-group__list" role="list" aria-label="Tags">
          {active.length === 0 ? (
            <li className="fw-cell">
              <div className="fw-cell__hit">
                <span className="fw-cell__text">
                  <span className="fw-cell__sub">No tags yet. Add one with +.</span>
                </span>
              </div>
            </li>
          ) : (
            active.map((t) => (
              <TagRow
                key={t.id}
                tag={t}
                count={uses[t.id] ?? 0}
                edit={open === t.id}
                menu={menu === t.id}
              />
            ))
          )}
          {archived.length > 0 ? (
            <SheetRow
              icon="archive"
              tone="plain"
              title="Archived"
              sub={archived.map((t) => t.name).join(', ')}
              sheetTitle="Archived"
              open={open === 'archived'}
              keepOpen
            >
              <p className="fw-sheetline fw-menuline">
                Not offered for items any more; goals and history that use them keep working.
              </p>
              <section className="fw-group">
                <ul className="fw-group__list" role="list" aria-label="Archived tags">
                  {archived.map((t) => (
                    <li key={t.id} className="fw-cell fw-cell--icon">
                      <div className="fw-cell__hit">
                        <span
                          className="fw-cell__icon fw-tagrow__icon"
                          style={{ ['--tag-c' as string]: `var(--${t.color}-line)` }}
                          aria-hidden
                        >
                          <Icon name={t.icon ?? 'tag'} size={20} />
                        </span>
                        <span className="fw-cell__text">
                          <span className="fw-cell__title">{t.name}</span>
                        </span>
                        <span className="fw-cell__end">
                          <form action={setTagArchived}>
                            <input type="hidden" name="id" value={t.id} />
                            <input type="hidden" name="archive" value="false" />
                            <Button
                              type="submit"
                              variant="secondary"
                              aria-label={`Restore ${t.name}`}
                            >
                              Restore
                            </Button>
                          </form>
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </SheetRow>
          ) : null}
        </ul>
        <p className="fw-group__foot">Filter Chores by a tag, and set goals that count it.</p>
      </section>

      {/* With no tag yet, adding one is all there is to do here; drawn afresh with each tag added. */}
      <FormSheet
        key={tags.length}
        name="add-tag"
        title="Add a tag"
        open={open === 'add' || tags.length === 0}
        action={{ label: 'Add', form: tagFormId() }}
      >
        <TagForm />
      </FormSheet>
    </main>
  );
}
