import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import type { ListProps } from 'react-window';

/** An `Immutable.List` or anything else that is read by index. */
export interface IndexedCollection<T> {
  readonly size: number;
  get(index: number): T | undefined;
}

export type TableData<T> = readonly T[] | IndexedCollection<T>;

export type ScrollAlign = 'auto' | 'smart' | 'center' | 'start' | 'end';

export interface CellRendererParams<T> {
  dataKey: string | undefined;
  rowData: T;
  columnIndex: number;
}

export interface HeaderCellRendererParams {
  label: ReactNode;
  dataKey: string | undefined;
  columnIndex: number;
}

export interface HeaderCellParams {
  dataKey: string | undefined;
  columnIndex: number;
}

export interface RowParams<T> {
  rowIndex: number;
  rowData: T;
}

export interface ResizeColumnParams extends HeaderCellParams {
  /** How far the column edge was dragged, in pixels. */
  resizeDiff: number;
  /** Column width after the limits are applied. */
  newWidth: number;
}

export interface ScrollParams {
  scrollDirection: 'forward' | 'backward';
  scrollOffset: number;
  /** `true` if the scroll was caused by `scrollTo`, `scrollToItem` or `autoScroll`. */
  scrollUpdateWasRequested: boolean;
}

export interface ColumnProps<T = any> {
  /** Header text. */
  label?: ReactNode;
  /** Field of the row to show. */
  dataKey?: string;
  /** Initial width in pixels. Columns without it share the remaining space. */
  width?: number;
  cellRenderer?: (params: CellRendererParams<T>) => ReactNode;
  columnHeaderCellRenderer?: (params: HeaderCellRendererParams) => ReactNode;
}

export type RowMouseHandler = (event: MouseEvent<HTMLDivElement>) => void;

/** Everything a row needs from the table. */
export interface TableRowProps<T = any> {
  columns: readonly ColumnProps<T>[];
  rowClassName: ((rowIndex: number) => string | null | undefined | false) | undefined;
  getRowData: (rowIndex: number) => T;
  getCellValue: (params: { rowData: T; dataKey: string | undefined }) => any;
  getRowWidth: () => number;
  getColumnWidth: (columnIndex: number) => number;
  onClick: RowMouseHandler;
  onDoubleClick: RowMouseHandler;
  onMouseOver: RowMouseHandler;
  onMouseOut: RowMouseHandler;
  onMouseDown: RowMouseHandler;
  onMouseUp: RowMouseHandler;
  onRightClick: RowMouseHandler;
}

export interface RowProps<T = any> {
  index: number;
  style: CSSProperties;
  data: { dataList: TableData<T>; rowProps: TableRowProps<T> };
}

type HeaderHandler = (event: MouseEvent<HTMLDivElement>, params: HeaderCellParams) => void;
type RowHandler<T> = (event: MouseEvent<HTMLDivElement>, params: RowParams<T>) => void;

export interface TableProps<T = any> {
  /** `<Column />` elements. Falsy values and fragments are allowed. */
  children?: ReactNode;
  width: number;
  /** Full height, header included. */
  height: number;
  data: TableData<T>;
  /** @default 30 */
  headerHeight?: number | (() => number);
  /** @default 30 */
  rowHeight?: number | ((rowIndex: number) => number);
  rowClassName?: (rowIndex: number) => string | null | undefined | false;
  /** Renders the whole row. Return `<Row {...props} />` to keep the default one. */
  rowRenderer?: (props: RowProps<T>) => ReactNode;
  sortIndicatorRenderer?: (params: HeaderCellParams) => ReactNode;
  onHeaderClick?: HeaderHandler;
  onHeaderDoubleClick?: HeaderHandler;
  onHeaderMouseOver?: HeaderHandler;
  onHeaderMouseOut?: HeaderHandler;
  onHeaderRightClick?: HeaderHandler;
  onRowClick?: RowHandler<T>;
  onRowDoubleClick?: RowHandler<T>;
  onRowMouseOver?: RowHandler<T>;
  onRowMouseOut?: RowHandler<T>;
  onRowMouseDown?: RowHandler<T>;
  onRowMouseUp?: RowHandler<T>;
  onRowRightClick?: RowHandler<T>;
  /** Called on vertical scroll. */
  onScroll?: (params: ScrollParams) => void;
  /** Called once when the user releases the column edge. */
  onResizeColumn?: (params: ResizeColumnParams) => void;
  /**
   * Space reserved for the vertical scrollbar.
   * @default 17
   */
  overflowWidth?: number;
  /** @default 30 */
  minColumnWidth?: number;
  /** Limits resizing. Does not affect the `width` of a column. */
  maxColumnWidth?: number;
  /**
   * Columns without `width` keep filling the table while other columns are resized.
   * @default false
   */
  dynamicColumnWidth?: boolean;
  /** Props for the inner `List` of `react-window`. */
  listProps?: Partial<
    Omit<
      ListProps<object>,
      'children' | 'listRef' | 'onScroll' | 'rowComponent' | 'rowCount' | 'rowHeight' | 'rowProps'
    >
  >;
  /** @default 'No items' */
  noItemsLabel?: ReactNode;
  disableHeader?: boolean;
  /** Keep the last row visible when rows are added, until the user scrolls up. */
  autoScroll?: boolean;
  className?: string;
  id?: string;
}

export interface TableRef {
  /** Scroll to an offset in pixels. */
  scrollTo(scrollOffset: number): void;
  /** Scroll to a row. An index out of range is clamped. */
  scrollToItem(index: number, align?: ScrollAlign): void;
  /** The scrolling element, `null` while there are no rows. */
  readonly listOuter: HTMLDivElement | null;
}
