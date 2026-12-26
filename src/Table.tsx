import { clsx } from 'clsx';
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ForwardedRef,
  type MouseEvent,
  type ReactElement,
  type Ref,
  type UIEvent,
} from 'react';
import { List, type ListImperativeAPI } from 'react-window';
import { calculateColumnWidths, collectColumns } from './columns';
import { getCellValue, getRow, getSize } from './data';
import { Header } from './Header';
import { Row } from './Row';
import type {
  RowMouseHandler,
  RowParams,
  RowProps,
  ScrollAlign,
  TableProps,
  TableRef,
  TableRowProps,
} from './types';

// React 18 warns about useLayoutEffect during server rendering.
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

type ScrollAuthor = 'method' | 'autoScroll';

interface ScrollRequest {
  index: number;
  align: ScrollAlign;
  author: ScrollAuthor;
}

interface ListRowProps {
  data: RowProps['data'];
  rowRenderer: TableProps['rowRenderer'];
}

/** Stays the same component when an inline `rowRenderer` changes, so rows are not remounted. */
function ListRow({
  index,
  style,
  data,
  rowRenderer,
}: ListRowProps & { index: number; style: CSSProperties }): ReactElement {
  const props = { index, style, data };
  return rowRenderer ? <>{rowRenderer(props)}</> : <Row {...props} />;
}

type RowHandlerName =
  | 'onRowClick'
  | 'onRowDoubleClick'
  | 'onRowMouseOver'
  | 'onRowMouseOut'
  | 'onRowMouseDown'
  | 'onRowMouseUp'
  | 'onRowRightClick';

function TableComponent<T>(props: TableProps<T>, ref: ForwardedRef<TableRef>): ReactElement {
  const {
    children,
    width,
    height,
    data,
    headerHeight = 30,
    rowHeight = 30,
    rowClassName,
    rowRenderer,
    sortIndicatorRenderer,
    onScroll,
    onResizeColumn,
    overflowWidth = 17,
    minColumnWidth = 30,
    maxColumnWidth = Infinity,
    dynamicColumnWidth = false,
    listProps,
    noItemsLabel = 'No items',
    disableHeader = false,
    autoScroll = false,
    className,
    id,
  } = props;

  const listRef = useRef<ListImperativeAPI>(null);
  // `List` learns its element after the first commit and cannot scroll before that.
  const [isListReady, setIsListReady] = useState(false);
  const handleListRef = useCallback((list: ListImperativeAPI | null) => {
    listRef.current = list;
    setIsListReady(Boolean(list?.element));
  }, []);
  const headerRef = useRef<HTMLDivElement>(null);
  const lastOffset = useRef(0);
  /** Who caused the scroll event that has not been handled yet, if not the user. */
  const requestedBy = useRef<ScrollAuthor | null>(null);
  /** Whether the list is at its bottom, so `autoScroll` has to follow new rows. */
  const isPinned = useRef(true);

  const rowCount = getSize(data);
  const isEmpty = rowCount === 0;
  const actualHeaderHeight = disableHeader
    ? 0
    : typeof headerHeight === 'function'
      ? headerHeight()
      : headerHeight;

  const [resized, setResized] = useState<ReadonlyMap<string, number>>(() => new Map());
  const columns = useMemo(() => collectColumns(children), [children]);
  const widths = useMemo(
    () =>
      calculateColumnWidths({
        columns,
        resized,
        available: width - overflowWidth,
        minColumnWidth,
        dynamicColumnWidth,
      }),
    [columns, resized, width, overflowWidth, minColumnWidth, dynamicColumnWidth],
  );

  const handleResizeColumn = (columnIndex: number, resizeDiff: number): void => {
    const column = columns[columnIndex];
    const currentWidth = widths[columnIndex];
    if (!column || currentWidth === undefined) return;
    const newWidth = Math.max(Math.min(currentWidth + resizeDiff, maxColumnWidth), minColumnWidth);
    setResized((current) => new Map(current).set(column.key, newWidth));
    onResizeColumn?.({ dataKey: column.props.dataKey, columnIndex, resizeDiff, newWidth });
  };

  // Row handlers keep their identity and always see the latest props.
  const latestProps = useRef(props);
  useIsomorphicLayoutEffect(() => {
    latestProps.current = props;
  });
  const handlers = useMemo(() => {
    const createHandler =
      (name: RowHandlerName): RowMouseHandler =>
      (event: MouseEvent<HTMLDivElement>) => {
        const current = latestProps.current;
        const rowIndex = Number(event.currentTarget.dataset['rowIndex']);
        const params: RowParams<T> = { rowIndex, rowData: getRow(current.data, rowIndex) };
        current[name]?.(event, params);
      };
    return {
      onClick: createHandler('onRowClick'),
      onDoubleClick: createHandler('onRowDoubleClick'),
      onMouseOver: createHandler('onRowMouseOver'),
      onMouseOut: createHandler('onRowMouseOut'),
      onMouseDown: createHandler('onRowMouseDown'),
      onMouseUp: createHandler('onRowMouseUp'),
      onRightClick: createHandler('onRowRightClick'),
    };
  }, []);

  const itemData = useMemo(() => {
    const rowWidth = widths.reduce((sum, columnWidth) => sum + columnWidth, 0);
    const rowProps: TableRowProps<T> = {
      ...handlers,
      columns: columns.map((column) => column.props),
      rowClassName,
      getRowData: (rowIndex) => getRow(data, rowIndex),
      getCellValue,
      getRowWidth: () => rowWidth,
      getColumnWidth: (columnIndex) => widths[columnIndex] ?? 0,
    };
    return { dataList: data, rowProps };
  }, [data, columns, widths, rowClassName, handlers]);

  /** Runs a scroll and remembers its author if there will be a scroll event. */
  const requestScroll = useCallback((author: ScrollAuthor, scroll: () => void) => {
    const element = listRef.current?.element;
    if (!element) return;
    const before = element.scrollTop;
    scroll();
    if (element.scrollTop !== before) requestedBy.current = author;
  }, []);

  const scrollToRow = useCallback(
    (request: ScrollRequest) => {
      requestScroll(request.author, () => {
        const { index, align } = request;
        listRef.current?.scrollToRow({ index, align, behavior: 'instant' });
      });
    },
    [requestScroll],
  );
  // `List` measures rows on the way to the target, but its own height is an estimate until it
  // renders again. The first scroll may stop short, so it is repeated after that render.
  const [repeatedScroll, setRepeatedScroll] = useState<ScrollRequest | null>(null);
  const scrollToRowExactly = useCallback(
    (request: ScrollRequest) => {
      scrollToRow(request);
      if (typeof latestProps.current.rowHeight === 'function') setRepeatedScroll(request);
    },
    [scrollToRow],
  );
  useIsomorphicLayoutEffect(() => {
    if (repeatedScroll) scrollToRow(repeatedScroll);
  }, [repeatedScroll, scrollToRow]);

  useImperativeHandle(
    ref,
    () => ({
      scrollTo(scrollOffset) {
        requestScroll('method', () => {
          listRef.current?.element?.scrollTo({ top: scrollOffset, behavior: 'instant' });
        });
      },
      scrollToItem(index, align = 'auto') {
        const lastIndex = getSize(latestProps.current.data) - 1;
        if (lastIndex < 0) return;
        scrollToRowExactly({
          index: Math.max(0, Math.min(index, lastIndex)),
          align,
          author: 'method',
        });
      },
      get listOuter() {
        return listRef.current?.element ?? null;
      },
    }),
    [requestScroll, scrollToRowExactly],
  );

  const handleScroll = (event: UIEvent<HTMLDivElement>): void => {
    const element = event.currentTarget;
    if (headerRef.current) headerRef.current.scrollLeft = element.scrollLeft;

    const scrollOffset = element.scrollTop;
    const author = requestedBy.current;
    requestedBy.current = null;
    if (scrollOffset === lastOffset.current) return;

    const scrollDirection = scrollOffset > lastOffset.current ? 'forward' : 'backward';
    lastOffset.current = scrollOffset;
    if (author !== 'autoScroll') {
      // Offsets are fractional when the page is zoomed.
      isPinned.current = element.scrollHeight - element.clientHeight - scrollOffset <= 1;
    }
    onScroll?.({ scrollDirection, scrollOffset, scrollUpdateWasRequested: author !== null });
  };

  // The list is mounted anew when rows appear, and the header when it is enabled.
  useIsomorphicLayoutEffect(() => {
    const element = listRef.current?.element;
    lastOffset.current = element?.scrollTop ?? 0;
    if (headerRef.current) headerRef.current.scrollLeft = element?.scrollLeft ?? 0;
  }, [isListReady, disableHeader]);

  useIsomorphicLayoutEffect(() => {
    if (autoScroll) isPinned.current = true;
  }, [autoScroll]);

  useIsomorphicLayoutEffect(() => {
    if (!autoScroll || !isPinned.current || rowCount === 0) return;
    scrollToRowExactly({ index: rowCount - 1, align: 'end', author: 'autoScroll' });
  }, [autoScroll, data, rowCount, height, isListReady, scrollToRowExactly]);

  const listHeight = height - actualHeaderHeight;

  return (
    <div
      id={id}
      className={clsx('VTContainer', className)}
      style={{
        // Page-wide `box-sizing: border-box` must not cut the list.
        boxSizing: 'content-box',
        paddingTop: actualHeaderHeight,
        width,
        height: listHeight,
      }}
      role="table"
      aria-rowcount={rowCount + 1}
      aria-colcount={columns.length}
    >
      {!disableHeader && (
        <Header
          headerRef={headerRef}
          columns={columns}
          widths={widths}
          height={actualHeaderHeight}
          overflowWidth={overflowWidth}
          sortIndicatorRenderer={sortIndicatorRenderer}
          onResizeColumn={handleResizeColumn}
          onClick={props.onHeaderClick}
          onDoubleClick={props.onHeaderDoubleClick}
          onMouseOver={props.onHeaderMouseOver}
          onMouseOut={props.onHeaderMouseOut}
          onRightClick={props.onHeaderRightClick}
        />
      )}

      {isEmpty ? (
        <div className="VTNoItemsLabel" style={{ top: actualHeaderHeight }}>
          {noItemsLabel}
        </div>
      ) : (
        <List<ListRowProps>
          role="rowgroup"
          {...listProps}
          className={clsx('VTList', listProps?.className)}
          style={{ ...listProps?.style, width, height: listHeight }}
          listRef={handleListRef}
          rowComponent={ListRow}
          rowCount={rowCount}
          rowHeight={rowHeight}
          rowProps={{ data: itemData, rowRenderer }}
          onScroll={handleScroll}
        />
      )}
    </div>
  );
}

export const Table = forwardRef(TableComponent) as <T = any>(
  props: TableProps<T> & { ref?: Ref<TableRef> },
) => ReactElement;
