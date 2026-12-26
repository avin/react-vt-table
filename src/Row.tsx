import { clsx } from 'clsx';
import { memo, type NamedExoticComponent, type ReactElement } from 'react';
import type { RowProps } from './types';

const getTitle = (value: unknown): string | undefined =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : undefined;

function RowComponent({ index, style, data: { rowProps } }: RowProps): ReactElement {
  const { columns, rowClassName, getRowData, getCellValue, getRowWidth, getColumnWidth } = rowProps;
  const rowData = getRowData(index);

  return (
    <div
      className={clsx('VTRow', index % 2 === 0 ? 'VTRowOdd' : 'VTRowEven', rowClassName?.(index))}
      style={{ ...style, width: getRowWidth() }}
      role="row"
      // The header is the first row.
      aria-rowindex={index + 2}
      data-row-index={index}
      onClick={rowProps.onClick}
      onDoubleClick={rowProps.onDoubleClick}
      onMouseOver={rowProps.onMouseOver}
      onMouseOut={rowProps.onMouseOut}
      onMouseDown={rowProps.onMouseDown}
      onMouseUp={rowProps.onMouseUp}
      onContextMenu={rowProps.onRightClick}
    >
      {columns.map(({ cellRenderer, dataKey }, columnIndex) => {
        const width = getColumnWidth(columnIndex);
        const value = cellRenderer ? undefined : getCellValue({ rowData, dataKey });
        return (
          <div
            // oxlint-disable-next-line react/no-array-index-key -- cells have no own state
            key={columnIndex}
            className="VTCell"
            style={{ minWidth: width, maxWidth: width }}
            role="cell"
            aria-colindex={columnIndex + 1}
          >
            {cellRenderer ? (
              cellRenderer({ dataKey, rowData, columnIndex })
            ) : (
              <div className="VTCellContent" title={getTitle(value)}>
                {value}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Default table row. Use it inside `rowRenderer`. */
export const Row: NamedExoticComponent<RowProps> = memo(RowComponent);
