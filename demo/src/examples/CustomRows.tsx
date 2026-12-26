import { useState, type ReactElement } from 'react';
import { Column, Row, Table, type RowProps } from 'react-vt-table';
import { renderStatus, renderTime } from '../cells';
import { createRequests, type Request } from '../requests';
import { useWidth } from '../useWidth';

type Item = Request | { hour: string; count: number };

const errors = createRequests(20_000, 3).filter(({ status }) => status >= 500);

// Put a heading before the errors of each hour.
const items: Item[] = Object.entries(
  Object.groupBy(errors, ({ time }) => new Date(time).toISOString().slice(11, 13)),
)
  .toSorted(([a], [b]) => a.localeCompare(b))
  .flatMap(([hour, list = []]) => [{ hour: `${hour}:00`, count: list.length }, ...list]);

const getTrace = ({ status, path }: Request) =>
  status === 503
    ? `UpstreamTimeout: no response from inventory in 3000 ms\n    at fetchStock (inventory.ts:48)\n    at handle ${path}`
    : `TypeError: Cannot read properties of undefined (reading 'price')\n    at getTotal (order.ts:112)\n    at handle ${path}`;

export function CustomRows(): ReactElement {
  const [ref, width] = useWidth();
  const [openId, setOpenId] = useState<number | null>(() => errors[1]!.id);

  const getRowHeight = (index: number) => {
    const item = items[index]!;
    if ('hour' in item) return 38;
    return item.id === openId ? 108 : 30;
  };

  const renderRow = (props: RowProps<Item>) => {
    const item = items[props.index]!;
    if ('hour' in item) {
      return (
        <div className="hour" style={props.style}>
          {item.hour} <span>{item.count} errors</span>
        </div>
      );
    }
    if (item.id !== openId) return <Row {...props} />;
    return (
      <div style={props.style}>
        <Row {...props} style={{ height: 30 }} />
        <pre className="trace">{getTrace(item)}</pre>
      </div>
    );
  };

  return (
    <div className="frame" ref={ref}>
      <Table<Item>
        width={width}
        height={360}
        data={items}
        rowHeight={getRowHeight}
        rowRenderer={renderRow}
        onRowClick={(_event, { rowData }) => {
          if ('id' in rowData) setOpenId(rowData.id === openId ? null : rowData.id);
        }}
      >
        <Column label="Time" dataKey="time" width={90} cellRenderer={renderTime} />
        <Column label="Status" dataKey="status" width={86} cellRenderer={renderStatus} />
        <Column label="Method" dataKey="method" width={80} />
        <Column label="Path" dataKey="path" />
      </Table>
    </div>
  );
}
