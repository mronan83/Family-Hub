// [ACC-08][ACC-03][BRD-04] Family options' words and the sheet its address opens (WP-137, D-170 (8)).

/**
 * [D-170 (2)] A sheet the address opens (a search's results, or a dev page's ?open=): the week's days,
 * the weather's place, Stop showing the weather, Invite an admin, or an invite's ⋯ (and its Cancel).
 */
export type FamilySheet = 'week' | 'place' | 'stop' | 'invite' | 'invite-more' | 'invite-cancel';

const SHEETS: FamilySheet[] = ['week', 'place', 'stop', 'invite', 'invite-more', 'invite-cancel'];

/** The sheet the address opens: ?open= one of them, or the place's after a search. */
export function familyOpen(params: { open?: string; place?: string }): FamilySheet | null {
  if (params.place) return 'place';
  return SHEETS.find((s) => s === params.open) ?? null;
}

/** "Invited by Alex on Sat, Oct 10. Runs out Sat, Oct 17." */
export function inviteLine(i: { expires: string; sent?: string; by?: string | null }): string {
  const sent = i.sent ? `Invited${i.by ? ` by ${i.by}` : ''} on ${i.sent}. ` : '';
  return `${sent}Runs out ${i.expires}.`;
}

/** A place without its country on its row ("Springfield, Illinois"); the whole of it in its name. */
export function shortPlace(place: string): string {
  const parts = place.split(', ');
  return parts.length > 2 ? parts.slice(0, -1).join(', ') : place;
}
