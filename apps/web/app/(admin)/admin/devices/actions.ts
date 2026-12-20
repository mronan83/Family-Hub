'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { GENERIC, hintMessage } from '@/lib/auth/messages';
import { adminHousehold, requireSignedIn } from '@/lib/auth/session';
import { TEXT_SIZES } from '@familywise/ui';
import { BOARD_THEMES } from '@/lib/devices';
import {
  type BoardLayout,
  effectiveLayout,
  layoutFromForm,
  moveCard,
  readLayout,
} from '@/lib/board-layout';
import { sleepFromForm, sleepToConfig } from '@/lib/board-sleep';
import { log } from '@/lib/log';
import { serverClient } from '@/lib/supabase/server';

async function context() {
  const db = await serverClient();
  const user = await requireSignedIn(db, '/admin/devices');
  const household = await adminHousehold(db!, user.userId);
  if (!household) redirect('/setup');
  return { db: db!, household };
}

export interface PairingState {
  message?: string;
  code?: string;
  name?: string;
  expiresAt?: string;
}

/** [DEV-01] Names a board and issues its 8-digit code (10 minutes, once). Shown once, here. */
export async function startPairing(_prev: PairingState, form: FormData): Promise<PairingState> {
  const { db, household } = await context();
  const name = String(form.get('name') ?? '').trim();
  const { data, error } = await db.rpc('create_pairing_code', {
    p_household_id: household.id,
    p_device_name: name,
  });
  if (error || typeof data !== 'string') {
    log('warn', 'pairing code not issued', { code: error?.code, hint: error?.hint });
    return { message: error ? hintMessage(error) : GENERIC };
  }
  return { code: data, name, expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString() };
}

/** [DEV-03] Renames a board (RLS and the column grant allow the name and settings only). */
export async function renameDevice(form: FormData): Promise<void> {
  const { db, household } = await context();
  const name = String(form.get('name') ?? '').trim();
  if (name.length >= 1 && name.length <= 60) {
    const { error } = await db
      .from('device')
      .update({ name })
      .eq('id', String(form.get('id') ?? ''))
      .eq('household_id', household.id);
    if (error) log('warn', 'board not renamed', { code: error.code });
  }
  revalidateBoards();
  redirect(backToBoard(String(form.get('id') ?? '')));
}

/** [D-120][D-170] Back to the board's own page after a save on it (WP-137), with what was saved. */
function backToBoard(id: string, more: Record<string, string> = {}): string {
  const q = new URLSearchParams(more).toString();
  return `/admin/devices/${encodeURIComponent(id)}${q ? `?${q}` : ''}`;
}

/** Boards and every board's page, after a change to any of them. */
const revalidateBoards = () => revalidatePath('/admin/devices', 'layout');

/**
 * [DEV-05] Holds a board on Day or Evening, or lets it follow the household's time (06 §4.1). The
 * board hears the change through Realtime and switches at once.
 */
export async function setBoardTheme(form: FormData): Promise<void> {
  const theme = BOARD_THEMES.find((t) => t.value === form.get('theme'))?.value;
  await setBoardConfig(form, theme ? { theme } : null, 'board theme not set');
}

/**
 * [BRD-08] Makes a board's words smaller or larger for where it hangs (D-73), on top of fitting its
 * screen. The board hears the change through Realtime and resizes at once.
 */
export async function setBoardTextSize(form: FormData): Promise<void> {
  const size = TEXT_SIZES.find((t) => t.value === form.get('text_size'))?.value;
  await setBoardConfig(form, size ? { text_size: size } : null, 'board text size not set');
}

/**
 * [DEV-07][US-207] A board's sleep and wake (WP-34, D-116): when it counts as missed, its
 * set times and how long untouched before it sleeps. The board hears it through Realtime; its page
 * says whether it was saved (WP-137).
 */
export async function setBoardSleep(form: FormData): Promise<void> {
  const id = String(form.get('id') ?? '');
  const name = String(form.get('name') ?? '');
  const sleep = sleepFromForm(form);
  const saved = sleep
    ? await saveBoardConfig(form, { sleep: sleepToConfig(sleep) }, 'board sleep not set')
    : false;
  revalidateBoards();
  redirect(backToBoard(id, { [saved ? 'did' : 'error']: 'sleep', name }));
}

/** Puts `change` into the board's settings, keeping the rest, then shows the board's page. */
async function setBoardConfig(
  form: FormData,
  change: Record<string, string> | null,
  failure: string,
): Promise<void> {
  if (change) await saveBoardConfig(form, change, failure);
  revalidateBoards();
  redirect(backToBoard(String(form.get('id') ?? '')));
}

/** Puts `change` into the board's settings, keeping the rest; false when it wasn't saved. */
async function saveBoardConfig(
  form: FormData,
  change: Record<string, unknown>,
  failure: string,
): Promise<boolean> {
  const { db, household } = await context();
  const id = String(form.get('id') ?? '');
  const { data } = await db
    .from('device')
    .select('board_config')
    .eq('id', id)
    .eq('household_id', household.id)
    .maybeSingle();
  if (!data) return false;
  const { error } = await db
    .from('device')
    .update({ board_config: { ...(data.board_config as object), ...change } })
    .eq('id', id)
    .eq('household_id', household.id);
  if (error) log('warn', failure, { code: error.code });
  return !error;
}

/** [DEV-02][DEV-03] Disconnects a board for good: its reads stop now, and it cannot sign in again. */
export async function disconnectDevice(form: FormData): Promise<void> {
  const { db } = await context();
  const { error } = await db.rpc('revoke_device', { p_device_id: String(form.get('id') ?? '') });
  if (error) log('warn', 'board not disconnected', { code: error.code, hint: error.hint });
  revalidateBoards();
  // [D-120] Boards with the list it went to open; or its page again when it didn't go.
  redirect(error ? backToBoard(String(form.get('id') ?? '')) : '/admin/devices?did=disconnected');
}

/**
 * [CAL-05][US-507] Saves which calendars a board shows: those ticked, and none other (a calendar
 * connected later stays off this board until ticked). The board hears it through Realtime.
 */
export async function setBoardCalendars(form: FormData): Promise<void> {
  const { db } = await context();
  const id = String(form.get('id') ?? '');
  const name = String(form.get('name') ?? '');
  const { error } = await db.rpc('set_board_calendars', {
    p_device: id,
    p_calendars: form.getAll('calendars').map(String),
  });
  if (error) log('warn', 'board calendars not saved', { code: error.code });
  revalidateBoards();
  redirect(backToBoard(id, error ? { error: 'calendars' } : { did: 'calendars', name }));
}

/**
 * Back to the layout just saved, its notice beside it: the household's on Boards, a board's own on
 * its page (WP-137). `keep` brings its sheet back open (a card moved, its own layout switched), so
 * the next move needs no new tap on the row.
 */
function layoutDone(where: string, name: string, failed: boolean, keep = false): string {
  const said: Record<string, string> = failed ? { error: 'layout' } : { did: 'layout', name };
  if (keep) said.keep = '1';
  return where === 'household'
    ? `/admin/devices?${new URLSearchParams({ ...said, board: 'household' })}`
    : backToBoard(where, said);
}

/**
 * [BRD-05][US-1004] Saves a home screen layout (WP-35, D-67): the household's (no board), or a
 * board's own. The calendar's span, the cards ticked to show, in their order; a Move button saves
 * with that card a place up or down. The boards hear it through Realtime.
 */
export async function saveBoardLayout(form: FormData): Promise<void> {
  const { db, household } = await context();
  const device = String(form.get('device') ?? '') || null;
  const name = String(form.get('name') ?? '');
  let layout = layoutFromForm(
    form.get('span'),
    form.getAll('order').map(String),
    form.getAll('show').map(String),
    form.get('weather'),
  );
  const [id, dir] = String(form.get('move') ?? '').split(':');
  if (id && (dir === '-1' || dir === '1')) {
    const card = layout.cards.find((c) => c.id === id);
    if (card) layout = moveCard(layout, card.id, dir === '-1' ? -1 : 1);
  }
  const { error } = await db.rpc('set_board_layout', {
    p_household: household.id,
    p_device: device,
    p_layout: layout,
  });
  if (error) log('warn', 'board layout not saved', { code: error.code, hint: error.hint });
  revalidateBoards();
  redirect(layoutDone(device ?? 'household', name, !!error, !!id));
}

/**
 * [BRD-05][D-67] Gives a board its own layout, starting from the household's, or sends it back to
 * the household's. Saving with "its own layout" still ticked keeps the one it has.
 */
export async function setOwnLayout(form: FormData): Promise<void> {
  const { db, household } = await context();
  const device = String(form.get('id') ?? '');
  const name = String(form.get('name') ?? '');
  let layout: BoardLayout | null = null;
  if (form.get('own') === 'on') {
    const { data: board } = await db
      .from('device')
      .select('board_config')
      .eq('household_id', household.id)
      .eq('id', device)
      .maybeSingle();
    if (readLayout((board?.board_config as { layout?: unknown } | null)?.layout)) {
      redirect(layoutDone(device, name, false, true));
    }
    const { data } = await db
      .from('household_settings')
      .select('board_layout')
      .eq('household_id', household.id)
      .maybeSingle();
    layout = effectiveLayout(data?.board_layout, null);
  }
  const { error } = await db.rpc('set_board_layout', {
    p_household: household.id,
    p_device: device,
    p_layout: layout,
  });
  if (error) log('warn', 'board layout not set', { code: error.code, hint: error.hint });
  revalidateBoards();
  redirect(layoutDone(device, name, !!error, true));
}
