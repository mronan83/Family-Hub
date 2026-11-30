// [NFR-17][US-109] The short lines under Home's quick-action tiles (WP-129, D-162).

/** Today at school, as Home's School today tile says it. */
export type SchoolTodayState =
  { state: 'school' } | { state: 'off'; name: string } | { state: 'weekend' } | { state: 'none' };

/** School today's line: "A school day", "No school: Snow day", "No school: the weekend". */
export function schoolTodayLine(s: SchoolTodayState): string {
  switch (s.state) {
    case 'school':
      return 'A school day';
    case 'off':
      return `No school: ${s.name}`;
    case 'weekend':
      return 'No school: the weekend';
    case 'none':
      return 'No school year today';
  }
}
