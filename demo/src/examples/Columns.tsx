import { useState, type ReactElement } from 'react';
import { Column, Table, type ResizeColumnParams } from 'react-vt-table';
import { renderDuration, renderStatus, renderTime } from '../cells';
import { createRequests } from '../requests';
import { useWidth } from '../useWidth';

const requests = createRequests(500, 5);

const allColumns = [
  { label: 'Time', dataKey: 'time', cellRenderer: renderTime },
  { label: 'Method', dataKey: 'method' },
  { label: 'Path', dataKey: 'path' },
  { label: 'Status', dataKey: 'status', cellRenderer: renderStatus },
  { label: 'Duration', dataKey: 'duration', cellRenderer: renderDuration },
];

export function Columns(): ReactElement {
  const [ref, width] = useWidth();
  const [hidden, setHidden] = useState<readonly string[]>(['method']);
  const [isDynamic, setIsDynamic] = useState(true);
  const [lastResize, setLastResize] = useState<ResizeColumnParams | null>(null);

  const toggle = (key: string) =>
    setHidden(hidden.includes(key) ? hidden.filter((item) => item !== key) : [...hidden, key]);

  return (
    <>
      <div className="toolbar">
        {allColumns.map(({ label, dataKey }) => (
          <label key={dataKey}>
            <input
              type="checkbox"
              checked={!hidden.includes(dataKey)}
              onChange={() => toggle(dataKey)}
            />
            {label}
          </label>
        ))}
        <label className="separated">
          <input
            type="checkbox"
            checked={isDynamic}
            onChange={(event) => setIsDynamic(event.target.checked)}
          />
          <code>dynamicColumnWidth</code>
        </label>
      </div>
      <div className="frame" ref={ref}>
        <Table
          width={width}
          height={270}
          data={requests}
          dynamicColumnWidth={isDynamic}
          minColumnWidth={70}
          maxColumnWidth={480}
          onResizeColumn={setLastResize}
          noItemsLabel="No requests"
        >
          {allColumns
            .filter(({ dataKey }) => !hidden.includes(dataKey))
            .map((column) => (
              <Column key={column.dataKey} {...column} />
            ))}
        </Table>
      </div>
      <p className="readout">
        {lastResize ? (
          <>
            <b>{lastResize.dataKey}</b> is now <b>{Math.round(lastResize.newWidth)}</b> px wide
          </>
        ) : (
          'Drag the edge of a header cell'
        )}
      </p>
    </>
  );
}
