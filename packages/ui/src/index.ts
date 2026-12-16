// FamilyWise design system (component `UI`, 06 §11). Styles: import '@familywise/ui/ui.css' once at
// the root; it carries the brand tokens. Fonts are served from /brand/fonts.css.
export const BRAND_NAME = 'FamilyWise';

export { ICONS, ICON_NAMES, type IconName } from './generated/icons';
export { ICON_GROUPS, ICON_INDEX } from './generated/icon-index';
export { BRAND_COLORS } from './generated/colors';
export { Icon, iconLabel, type IconProps } from './Icon';
export { IconPicker, iconMatches, type IconPickerProps } from './IconPicker';
export {
  Avatar,
  AVATAR_KEYS,
  MEMBER_COLORS,
  initials,
  type AvatarKey,
  type AvatarProps,
  type MemberColor,
} from './Avatar';
export { ChoreTile, type ChoreTileProps } from './ChoreTile';
export {
  DISPLAY_STATES,
  TILE_STATES,
  tileState,
  type DisplayState,
  type TileState,
  type TileTone,
} from './tile-states';
export { PointsChip, type PointsChipProps } from './PointsChip';
export { GoalMeter, type GoalMeterProps } from './GoalMeter';
export {
  DayMarks,
  type DayMarksProps,
  type DayMarkState,
  PeriodMarks,
  type PeriodMarksProps,
  type PeriodMarkState,
} from './PeriodMarks';
export { Banner, type BannerKind } from './Banner';
export { Fold, type FoldProps } from './Fold';
export { FileField, type FileFieldProps } from './FileField';
export { DatePick, type DatePickProps } from './DatePick';
export { dateWords, timeWords } from './date-words';
export { Button, type ButtonProps, type ButtonVariant } from './Button';
export {
  applyBoardTextSize,
  BOARD_CANVAS,
  boardFitScript,
  boardZoom,
  TEXT_SIZES,
  textSizeOf,
  zoomAt,
  type TextSize,
} from './board-fit';
export { BootSplash } from './BootSplash';
export { Logo, type LogoProps } from './Logo';
export {
  BOARD_THEME_SCHEDULE,
  boardTheme,
  localMinutes,
  themeBootScript,
  type Theme,
  type ThemeOverride,
} from './theme';
export { BoardThemeController, SystemThemeController, ThemeLock } from './ThemeControllers';
// [D-164] The redesign's foundation (WP-132).
export { Cell, Group, type CellProps, type CellTone, type GroupProps } from './Group';
export { Segmented, type SegmentedProps } from './Segmented';
export { Switch, type SwitchProps } from './Switch';
export { Sheet, type SheetProps } from './Sheet';
export { PRESS_SLOP, PressFeedback, pressHandlers } from './PressFeedback';
export {
  FOLD,
  SHEET_CLOSE,
  SHEET_OPEN,
  project,
  rubberBand,
  spring,
  springCurve,
  step,
  type SpringOptions,
  type SpringRun,
  type SpringShape,
} from './spring';
