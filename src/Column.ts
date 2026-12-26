import type { ColumnProps } from './types';

/** Describes a column. Renders nothing itself: `Table` reads its props. */
export function Column<T = any>(_props: ColumnProps<T>): null {
  return null;
}
