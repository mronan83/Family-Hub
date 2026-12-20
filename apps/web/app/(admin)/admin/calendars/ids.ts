// [CAL-09-h][CHR-10-a] The ids of the forms on Calendars' and Tags' sheets (WP-137), which Save (or
// Add) on a sheet's bar sends: here, outside the client forms, so the server's views can name them.

/** A calendar's form, or Add a calendar's. */
export const calendarFormId = (id?: string) => `calendar-form-${id ?? 'new'}`;

/** A tag's form, or Add a tag's. */
export const tagFormId = (id?: string) => `tag-form-${id ?? 'new'}`;
