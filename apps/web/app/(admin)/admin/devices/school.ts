import type { SupabaseClient } from '@supabase/supabase-js';
import type { Household } from '@/lib/auth/session';
import { addDays, readSchoolDays, type SchoolDays } from '@/lib/board-sleep';
import { isoDay } from '@/lib/format';

/**
 * [DEV-07] Which nights are school nights from yesterday to a week ahead, for whether each board is
 * asleep now and when that changes (WP-34); null when they can't be read (every weekday then).
 */
export async function schoolNights(
  db: SupabaseClient,
  household: Household,
): Promise<SchoolDays | null> {
  const today = isoDay(household.timezone);
  const from = addDays(today, -1);
  const to = addDays(today, 7);
  const school = await db.rpc('school_days', {
    p_household_id: household.id,
    p_from: from,
    p_to: to,
  });
  return school.error ? null : readSchoolDays({ from, to, days: school.data ?? [] });
}
