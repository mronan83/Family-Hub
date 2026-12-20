import { Icon, Segmented, Switch } from '@familywise/ui';
import {
  type BoardLayout,
  CALENDAR_SPANS,
  CARD_LABELS,
  isRowCard,
  SPAN_LABELS,
} from '@/lib/board-layout';
import { saveBoardLayout } from './actions';

/** The form's id, for Save on its sheet's bar. */
export const layoutFormId = (device: string | null) => `layout-${device ?? 'household'}`;

/**
 * [BRD-05][US-1004] A home screen layout (WP-35, D-67): what the calendar shows, and the cards under
 * it, shown or not and in order; (WP-45) whether the weather shows; and (WP-28) whether today's
 * meals show above Today's list. Moving a card saves at once; so does Save. [DEV-09][D-170 (5)] In
 * a sheet (WP-137): the calendar's days as segments, the weather and meals as switches, each card
 * with ↑ ↓ and a switch, Save on the sheet's bar. The fields keep their names, so it sends the same.
 */
export function LayoutForm({
  layout,
  device,
  name,
  foot,
}: {
  layout: BoardLayout;
  /** The board with its own layout, or null for the household's. */
  device: string | null;
  /** Who it's for, in the notice after saving: a board's name, or "every board". */
  name: string;
  /** Words under the cards. */
  foot?: string;
}) {
  const key = device ?? 'household';
  const row = layout.cards.filter((c) => isRowCard(c.id));
  const meals = layout.cards.find((c) => c.id === 'meals');
  return (
    <form
      id={layoutFormId(device)}
      action={saveBoardLayout}
      className="fw-form fw-groupform"
      aria-label={device ? `Home screen on ${name}` : 'Home screen for every board'}
    >
      <input type="hidden" name="device" value={device ?? ''} />
      <input type="hidden" name="name" value={name} />
      {layout.cards.map((c) => (
        <input key={c.id} type="hidden" name="order" value={c.id} />
      ))}
      <section className="fw-group">
        <h2 className="fw-group__title">
          <span>The calendar shows</span>
        </h2>
        <ul className="fw-group__list" role="list">
          <li className="fw-cell fw-fcell">
            <Segmented
              label="The calendar shows"
              name="span"
              options={CALENDAR_SPANS.map((s) => ({ value: s, label: SPAN_LABELS[s] }))}
              defaultValue={layout.calendar}
            />
          </li>
        </ul>
      </section>
      <section className="fw-group">
        <ul className="fw-group__list" role="list">
          {/* [BRD-04] The weather beside the clock (WP-45), when the household has a place. */}
          <li className="fw-cell">
            <Switch
              label="Weather beside the clock"
              name="weather"
              defaultChecked={layout.weather}
            />
          </li>
          {/* [MEAL-06][D-80] Today's meals (WP-28), above Today's list: shown or not, with no place
              in the order. */}
          <li className="fw-cell">
            <CardSwitch
              id={`show-${key}-meals`}
              value="meals"
              label={CARD_LABELS.meals.label}
              checked={meals?.show ?? true}
            />
          </li>
        </ul>
      </section>
      <section className="fw-group">
        <h2 className="fw-group__title">
          <span>Under the calendar, in this order</span>
        </h2>
        <ol className="fw-group__list" role="list" aria-label="Under the calendar, in this order">
          {row.map((c, i) => {
            const { label } = CARD_LABELS[c.id];
            return (
              <li key={c.id} className="fw-cell">
                <div className="fw-boards__card">
                  <span className="fw-cell__title" id={`card-${key}-${c.id}`}>
                    {label}
                  </span>
                  <button
                    type="submit"
                    name="move"
                    value={`${c.id}:-1`}
                    className="fw-boards__move fw-press"
                    disabled={i === 0}
                    aria-label={`Move ${label} up`}
                    data-keep=""
                  >
                    <Icon name="chevron-up" size={20} />
                  </button>
                  <button
                    type="submit"
                    name="move"
                    value={`${c.id}:1`}
                    className="fw-boards__move fw-press"
                    disabled={i === row.length - 1}
                    aria-label={`Move ${label} down`}
                    data-keep=""
                  >
                    <Icon name="chevron-down" size={20} />
                  </button>
                  <CardSwitch
                    id={`show-${key}-${c.id}`}
                    value={c.id}
                    labelledBy={`card-${key}-${c.id}`}
                    checked={c.show}
                  />
                </div>
              </li>
            );
          })}
        </ol>
        {foot ? <p className="fw-group__foot">{foot}</p> : null}
      </section>
    </form>
  );
}

/** A card's show switch: a `show` tick box with the card's id, drawn as a switch. */
function CardSwitch({
  id,
  value,
  label,
  labelledBy,
  checked,
}: {
  id: string;
  value: string;
  /** Words beside it; or, with `labelledBy`, the card's title elsewhere on its row names it. */
  label?: string;
  labelledBy?: string;
  checked: boolean;
}) {
  return (
    <label className={`fw-toggle${label ? '' : ' fw-boards__show'}`} htmlFor={id}>
      {label ? (
        <span className="fw-toggle__text">
          <span className="fw-toggle__label">{label}</span>
        </span>
      ) : null}
      <input
        id={id}
        className="fw-toggle__input fw-visually-hidden"
        type="checkbox"
        role="switch"
        name="show"
        value={value}
        defaultChecked={checked}
        aria-labelledby={labelledBy}
      />
      <span className="fw-toggle__track" aria-hidden="true">
        <span className="fw-toggle__knob" />
      </span>
    </label>
  );
}
