/**
 * [BRD-03][D-82] The board's floors, run in the page: buttons under 56 px inside `buttons` and text
 * under 28 px inside `text` (06 §3). Inside the calendar's grids (WP-52; its month too, WP-140) an event's block may be 30 px tall and its
 * text 20 px, read up close as on a phone (D-82); a sheet opened from them keeps the board's floors.
 * Also the page's width, for no sideways scroll.
 */
export function floors({ buttons, text }: { buttons: string; text: string }) {
  const within = (sel: string) => document.querySelector(sel) ?? document.body;
  const inGrid = (el: Element) =>
    !!el.closest('.fw-hgrid, .fw-tgrid, .fw-bcal__monthbox') &&
    !el.closest('dialog, [role="dialog"]');
  // A button that isn't drawn (in a sheet that is closed, WP-139) has no box to be too small: it is
  // measured when its sheet is open. One that is drawn with no height still counts.
  const small = [...within(buttons).querySelectorAll('button')]
    .filter((b) => b.getClientRects().length > 0)
    .filter((b) => b.getBoundingClientRect().height < (inGrid(b) ? 30 : 56))
    .map((b) => b.getAttribute('aria-label') ?? b.textContent);
  const tiny = [...within(text).querySelectorAll('*')]
    .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim()))
    .filter((el) => parseFloat(getComputedStyle(el).fontSize) < (inGrid(el) ? 20 : 28))
    .map((el) => el.textContent?.trim());
  return { wide: document.documentElement.scrollWidth, small, tiny };
}
