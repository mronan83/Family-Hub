'use client';
// [CHR-10][CHR-10-a][D-170 (10)] A tag's row on Tags (WP-137): its icon in its color, its name and how
// many items use it. A tap opens Edit as a sheet (Save on its bar); ⋯ opens a sheet with Edit, See its
// items (Chores filtered by it) and Archive in red, which asks first. Edit from ⋯ opens the same Edit
// sheet. The tag edited comes back with Edit open (`edit`, NFR-18).
import { Icon, type IconName, type MemberColor, Sheet } from '@familywise/ui';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { SheetRow } from '../groceries/sheets';
import { ActRow } from '../rewards/rows';
import { setTagArchived } from './actions';
import { tagFormId } from '../calendars/ids';
import { TagForm } from './tag-form';

export interface TagRowTag {
  id: string;
  name: string;
  color: MemberColor;
  icon: IconName | null;
}

const items = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`;

export function TagRow({
  tag,
  count,
  edit: editAtFirst = false,
  menu: menuAtFirst = false,
}: {
  tag: TagRowTag;
  /** How many items use it. */
  count: number;
  /** Edit open at first: the tag just saved in. */
  edit?: boolean;
  /** ⋯ open at first: the dev page's picture of it. */
  menu?: boolean;
}) {
  const [edit, setEdit] = useState(false);
  const [menu, setMenu] = useState(false);
  const [opened, setOpened] = useState(0);
  const openEdit = () => {
    setOpened((n) => n + 1);
    setEdit(true);
  };
  useEffect(() => {
    if (!editAtFirst && !menuAtFirst) return;
    const frame = requestAnimationFrame(() => (editAtFirst ? setEdit(true) : setMenu(true)));
    return () => cancelAnimationFrame(frame);
  }, [editAtFirst, menuAtFirst]);
  return (
    <li className="fw-cell fw-cell--icon fw-tagrow" id={`tag-${tag.id}`}>
      <div className="fw-cell__hit">
        <button
          type="button"
          className="fw-tagrow__hit fw-press"
          aria-haspopup="dialog"
          aria-expanded={edit}
          onClick={openEdit}
        >
          <span
            className="fw-cell__icon fw-tagrow__icon"
            style={{ ['--tag-c' as string]: `var(--${tag.color}-line)` }}
            aria-hidden
          >
            <Icon name={tag.icon ?? 'tag'} size={20} />
          </span>
          <span className="fw-cell__text">
            <span className="fw-cell__title">{tag.name}</span>
            <span className="fw-cell__sub">{items(count)}</span>
          </span>
        </button>
        <button
          type="button"
          className="fw-rowmore fw-press"
          aria-label={`More for ${tag.name}`}
          aria-haspopup="dialog"
          aria-expanded={menu}
          onClick={() => setMenu(true)}
        >
          <Icon name="more" size={22} />
        </button>
      </div>
      <Sheet
        open={edit}
        onClose={() => setEdit(false)}
        title={`Edit ${tag.name}`}
        action={{ label: 'Save', form: tagFormId(tag.id), ariaLabel: `Save ${tag.name}` }}
      >
        {/* Drawn once Edit is first opened: its icon picker holds every icon. */}
        {opened > 0 || editAtFirst ? (
          <div key={opened}>
            <TagForm id={tag.id} initial={{ name: tag.name, color: tag.color, icon: tag.icon }} />
          </div>
        ) : null}
      </Sheet>
      <Sheet open={menu} onClose={() => setMenu(false)} title={tag.name} cancelLabel="Close">
        <section className="fw-group" aria-label={`What to do with ${tag.name}`}>
          <ul className="fw-group__list" role="list">
            <li className="fw-cell fw-cell--icon">
              <button
                type="button"
                className="fw-cell__hit fw-press"
                aria-label={`Edit ${tag.name}`}
                onClick={() => {
                  setMenu(false);
                  openEdit();
                }}
              >
                <span className="fw-cell__icon" data-tone="primary">
                  <Icon name="edit" size={20} />
                </span>
                <span className="fw-cell__text">
                  <span className="fw-cell__title">Edit</span>
                </span>
                <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
              </button>
            </li>
            <li className="fw-cell fw-cell--icon">
              <Link
                className="fw-cell__hit fw-press"
                href={`/admin/chores?tag=${tag.id}`}
                onClick={() => setMenu(false)}
              >
                <span className="fw-cell__icon" data-tone="primary">
                  <Icon name="clipboard-check" size={20} />
                </span>
                <span className="fw-cell__text">
                  <span className="fw-cell__title">
                    {count === 0 ? 'See its items' : `See its ${items(count)}`}
                  </span>
                </span>
                <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
              </Link>
            </li>
            {/* [D-170 (4)] Archiving asks first, in a sheet that says what happens. */}
            <SheetRow
              icon="archive"
              danger
              title={`Archive ${tag.name}`}
              sheetTitle={`Archive ${tag.name}?`}
              cancelLabel="Cancel"
            >
              <p className="fw-sheetline fw-menuline">
                <strong>It’s no longer offered for items.</strong>
                The items, goals and history that use it keep it, and you can restore it from
                Archived.
              </p>
              <form action={setTagArchived} className="fw-group">
                <input type="hidden" name="id" value={tag.id} />
                <input type="hidden" name="archive" value="true" />
                <ul className="fw-group__list" role="list">
                  <ActRow
                    icon={<Icon name="archive" size={20} />}
                    title={`Archive ${tag.name}`}
                    danger
                  />
                </ul>
              </form>
            </SheetRow>
          </ul>
          <p className="fw-group__foot">
            Archived tags stay on their items and goals, and aren’t offered for new ones.
          </p>
        </section>
      </Sheet>
    </li>
  );
}
