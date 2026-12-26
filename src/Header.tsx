import type { MouseEvent, ReactElement, Ref } from 'react';
import type { ColumnItem } from './columns';
import { ColumnResizer } from './ColumnResizer';
import type { HeaderCellParams, TableProps } from './types';

interface HeaderProps {
  headerRef: Ref<HTMLDivElement>;
  columns: readonly ColumnItem[];
  widths: readonly number[];
  height: number;
  overflowWidth: number;
  sortIndicatorRenderer: TableProps['sortIndicatorRenderer'];
  onResizeColumn: (columnIndex: number, diff: number) => void;
  onClick: TableProps['onHeaderClick'];
  onDoubleClick: TableProps['onHeaderDoubleClick'];
  onMouseOver: TableProps['onHeaderMouseOver'];
  onMouseOut: TableProps['onHeaderMouseOut'];
  onRightClick: TableProps['onHeaderRightClick'];
}

export function Header({
  headerRef,
  columns,
  widths,
  height,
  overflowWidth,
  sortIndicatorRenderer,
  onResizeColumn,
  onClick,
  onDoubleClick,
  onMouseOver,
  onMouseOut,
  onRightClick,
}: HeaderProps): ReactElement {
  return (
    <div className="VTHeader" style={{ height }} ref={headerRef} role="row" aria-rowindex={1}>
      {columns.map(({ key, props: { label, dataKey, columnHeaderCellRenderer } }, columnIndex) => {
        const width = widths[columnIndex];
        const params: HeaderCellParams = { dataKey, columnIndex };
        const bind = (handler: TableProps['onHeaderClick']) =>
          handler && ((event: MouseEvent<HTMLDivElement>) => handler(event, params));

        return (
          <div
            key={key}
            className="VTHeaderCell"
            style={{ minWidth: width, maxWidth: width }}
            role="columnheader"
            aria-colindex={columnIndex + 1}
            onClick={bind(onClick)}
            onDoubleClick={bind(onDoubleClick)}
            onMouseOver={bind(onMouseOver)}
            onMouseOut={bind(onMouseOut)}
            onContextMenu={bind(onRightClick)}
          >
            {columnHeaderCellRenderer ? (
              columnHeaderCellRenderer({ label, dataKey, columnIndex })
            ) : (
              <div className="VTCellContent" title={typeof label === 'string' ? label : undefined}>
                {label}
              </div>
            )}
            <ColumnResizer onResize={(diff) => onResizeColumn(columnIndex, diff)} />
            {sortIndicatorRenderer?.(params)}
          </div>
        );
      })}
      <div
        className="VTHeaderCell"
        style={{ minWidth: overflowWidth, maxWidth: overflowWidth }}
        role="presentation"
      />
    </div>
  );
}
