import { Banner, Icon } from '@familywise/ui';
import { time } from '@/lib/format';
import { weatherFacts } from '@/lib/setup-facts';
import { skyFor } from '@/lib/sky';
import type { FoundPlace, TemperatureUnit } from '@/lib/weather';
import { setTemperatureUnit, setWeatherPlace } from './actions';
import { SheetRow } from './groceries/sheets';
import { FieldSheet, UnitSegments } from './settings/family/parts';
import { shortPlace } from './settings/family/words';

/** The household's last read, as Family options shows how it went. */
export interface LastRead {
  temperature: number;
  high: number;
  code: number;
  isDay: boolean;
  unit: TemperatureUnit;
  readAt: string;
  failedAt: string | null;
  error: string | null;
}

export type WeatherNotice = 'saved' | 'cleared' | 'unit' | 'failed';

export const WEATHER_NOTICES: Record<WeatherNotice, string> = {
  saved: 'Saved. The boards show the weather in a moment.',
  cleared: 'The boards no longer show the weather.',
  unit: 'Saved. The boards show temperatures in the new unit in a moment.',
  failed: 'That wasn’t saved. Try again in a moment.',
};

/** [BRD-04] A weather notice, as a banner under the page's title. */
export function WeatherBanner({ notice }: { notice: WeatherNotice | null }) {
  return notice ? (
    <Banner kind={notice === 'failed' ? 'notice' : 'info'}>{WEATHER_NOTICES[notice]}</Banner>
  ) : null;
}

const deg = (t: number, unit: TemperatureUnit) =>
  `${Math.round(t)}°${unit === 'celsius' ? 'C' : 'F'}`;

const CREDIT = (
  <a href="https://open-meteo.com/" className="fw-setcredit">
    Weather data by Open-Meteo.com
  </a>
);

/**
 * [BRD-04][US-1003] Weather on the boards, in Family options (WP-45, D-69; WP-57, D-84): the
 * household's place (found by a town's name or a postal code, then chosen from what matches), °F or
 * °C, and how the last read went. Boards show it beside the clock; a board's layout can turn it off.
 * [ACC-08-a][BRD-04-a][D-170 (8)] As a group (WP-137): Place a row that opens the search as a sheet
 * (Find, then Use this on each place found; open again after a search), °F | °C applied as tapped,
 * Stop showing the weather a red row that asks first, and the last reading, or a failed read in
 * amber, in its foot.
 */
export function WeatherSection({
  place,
  unit,
  last,
  timezone,
  query,
  found,
  now = new Date(),
  open = null,
  searchAction = '/admin/settings/family',
}: {
  place: string | null;
  unit: TemperatureUnit;
  last: LastRead | null;
  timezone: string;
  /** What was searched for, if anything: the place's sheet opens with what matched. */
  query: string | null;
  /** What matched it, or why the search failed. */
  found: { places: FoundPlace[] } | { error: string } | null;
  /** For "Not updated since"; a dev page fixes it. */
  now?: Date;
  /** A sheet open at first (a dev page's): the place's search, or Stop showing the weather. */
  open?: 'place' | 'stop' | null;
  /** Where the search goes: this page (a dev page gives its own). */
  searchAction?: string;
}) {
  const facts = weatherFacts({ place, unit, last }, now, timezone);
  const failed = place && last?.failedAt ? last : null;
  return (
    <section className="fw-group" id="weather" aria-labelledby="weather-heading">
      <h2 className="fw-group__title" id="weather-heading">
        <span>Weather on the boards</span>
      </h2>
      <ul className="fw-group__list" role="list">
        <FieldSheet
          label="Place"
          value={place ? shortPlace(place) : 'Not set'}
          rowLabel={place ? `Place: ${place}` : 'Place: not set'}
          sheetTitle="Weather place"
          open={open === 'place' || query !== null}
        >
          <form
            method="get"
            action={`${searchAction}#weather`}
            className="fw-setsearch"
            aria-label="Find your place"
          >
            <input
              className="fw-input"
              name="place"
              type="search"
              defaultValue={query ?? ''}
              autoComplete="postal-code"
              maxLength={100}
              aria-label="Town or ZIP code"
              placeholder="Town or ZIP code"
              required
            />
            <button type="submit" className="fw-btn fw-btn--secondary fw-press">
              <Icon name="search" className="fw-btn__icon" />
              <span>Find</span>
            </button>
          </form>
          {place ? null : (
            <p className="fw-sheetline">
              Set your town or ZIP code and the boards show the temperature now and today’s high
              beside the clock. FamilyWise keeps your place to about a kilometre.
            </p>
          )}
          {query && found ? (
            'error' in found ? (
              <Banner kind="notice">{found.error}</Banner>
            ) : found.places.length === 0 ? (
              <p className="fw-sheetline">
                No places found for “{query}”. Try the town’s name or another code.
              </p>
            ) : (
              <section className="fw-group" aria-labelledby="found-heading">
                <h2 className="fw-group__title" id="found-heading">
                  <span>Places found</span>
                </h2>
                <ul className="fw-group__list" role="list" aria-label="Places found">
                  {found.places.map((p) => (
                    <li key={p.label} className="fw-cell fw-cell--icon">
                      <div className="fw-cell__hit">
                        <span className="fw-cell__icon" data-tone="plain">
                          <Icon name="map-pin" size={20} />
                        </span>
                        <span className="fw-cell__text">
                          <span className="fw-cell__title">{p.label}</span>
                        </span>
                        <span className="fw-cell__end">
                          <form action={setWeatherPlace}>
                            <input type="hidden" name="name" value={p.label} />
                            <input type="hidden" name="latitude" value={p.latitude} />
                            <input type="hidden" name="longitude" value={p.longitude} />
                            <button
                              type="submit"
                              className="fw-btn fw-btn--secondary fw-press fw-setuse"
                              aria-label={`Use ${p.label}`}
                            >
                              Use this
                            </button>
                          </form>
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )
          ) : null}
          <p className="fw-group__foot">
            The boards show the weather for the place you pick, beside the clock. Places from
            GeoNames through Open-Meteo, and US ZIP codes from Zippopotam.us.
          </p>
        </FieldSheet>
        <li className="fw-cell fw-fcell">
          <UnitSegments unit={unit} action={setTemperatureUnit} />
        </li>
        {place ? (
          <SheetRow
            icon="x-circle"
            danger
            title="Stop showing the weather"
            sheetTitle="Stop showing the weather"
            cancelLabel="Cancel"
            open={open === 'stop'}
          >
            <div className="fw-sheetpad">
              <p className="fw-setwords">
                The boards stop showing the weather, and FamilyWise forgets {place}. You can set a
                place again any time.
              </p>
              <form action={setWeatherPlace}>
                <input type="hidden" name="clear" value="1" />
                <div className="fw-formend">
                  <button type="submit" className="fw-btn fw-btn--danger fw-press">
                    <Icon name="x-circle" className="fw-btn__icon" />
                    <span>Stop showing the weather</span>
                  </button>
                </div>
              </form>
            </div>
          </SheetRow>
        ) : null}
      </ul>
      {failed ? (
        <p className="fw-group__foot fw-setstat" data-warn data-weather-status>
          <Icon name="warning" size={16} />
          <span>
            {facts.warning}. Couldn’t read the weather at{' '}
            {time(new Date(failed.failedAt!), timezone)}: {failed.error} The boards show no weather
            until it can. {CREDIT}.
          </span>
        </p>
      ) : place && last ? (
        <p className="fw-group__foot" data-weather-status>
          Last reading {deg(last.temperature, last.unit)},{' '}
          {skyFor(last.code, last.isDay).word.toLowerCase()}, high {deg(last.high, last.unit)}, at{' '}
          {time(new Date(last.readAt), timezone)}. {CREDIT}.
        </p>
      ) : (
        <p className="fw-group__foot">
          {place
            ? 'Not read yet. '
            : 'Set a place and the boards show the temperature now and today’s high beside the clock. '}
          {CREDIT}.
        </p>
      )}
    </section>
  );
}
