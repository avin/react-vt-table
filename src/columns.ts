import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import type { ColumnProps } from './types';

export interface ColumnItem {
  /** Survives adding and removing neighbours, so a resized width stays with its column. */
  key: string;
  props: ColumnProps;
}

export const collectColumns = (children: ReactNode, prefix = ''): ColumnItem[] =>
  Children.toArray(children).flatMap((child) => {
    if (!isValidElement<ColumnProps & { children?: ReactNode }>(child)) return [];
    const key = `${prefix}${child.key}`;
    return child.type === Fragment
      ? collectColumns(child.props.children, key)
      : [{ key, props: child.props }];
  });

export interface ColumnWidthOptions {
  columns: readonly ColumnItem[];
  /** Widths set by the user, by column key. */
  resized: ReadonlyMap<string, number>;
  /** Space available for all columns. */
  available: number;
  minColumnWidth: number;
  dynamicColumnWidth: boolean;
}

export const calculateColumnWidths = ({
  columns,
  resized,
  available,
  minColumnWidth,
  dynamicColumnWidth,
}: ColumnWidthOptions): number[] => {
  const declared = columns.map(({ props: { width } }) =>
    typeof width === 'number' && Number.isFinite(width)
      ? Math.max(width, minColumnWidth)
      : undefined,
  );
  // In the dynamic mode a resized column takes space from the flexible ones.
  // Otherwise they stay as they were and the table scrolls horizontally.
  const fixed = dynamicColumnWidth
    ? columns.map(({ key }, index) => resized.get(key) ?? declared[index])
    : declared;

  const flexibleCount = fixed.filter((width) => width === undefined).length;
  const fixedSum = fixed.reduce<number>((sum, width) => sum + (width ?? 0), 0);
  const flexibleWidth = Math.max((available - fixedSum) / flexibleCount, minColumnWidth);

  return columns.map(({ key }, index) => resized.get(key) ?? fixed[index] ?? flexibleWidth);
};
