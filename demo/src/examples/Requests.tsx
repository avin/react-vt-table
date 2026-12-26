import { useMemo, useRef, useState, type MouseEvent, type ReactElement } from 'react';
import {
  Column,
  Table,
  type HeaderCellParams,
  type RowParams,
  type TableRef,
} from 'react-vt-table';
import { renderDuration, renderStatus, renderTime } from '../cells';
import { createRequests, type Request } from '../requests';
import { useWidth } from '../useWidth';

const requests = createRequests(100_000);

type Sorting = { key: keyof Request; isDescending: boolean }[];

const sortRequests = (list: Request[], sorting: Sorting) =>
  list.toSorted((a, b) => {
    for (const { key, isDescending } of sorting) {
      if (a[key] !== b[key]) return a[key] > b[key] === isDescending ? -1 : 1;
    }
    return 0;
  });

export function Requests(): ReactElement {
  const [ref, width] = useWidth();
  const table = useRef<TableRef>(null);
  const [filter, setFilter] = useState('');
  const [sorting, setSorting] = useState<Sorting>([]);
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [anchor, setAnchor] = useState(0);
  const [rendered, setRendered] = useState(0);

  const data = useMemo(() => {
    const words = filter.toLowerCase().split(/\s+/);
    const found = requests.filter(({ method, path, status }) => {
      const text = `${method} ${path} ${status}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
    return sorting.length > 0 ? sortRequests(found, sorting) : found;
  }, [filter, sorting]);

  const handleHeaderClick = (event: MouseEvent, { dataKey }: HeaderCellParams) => {
    const key = dataKey as keyof Request;
    const current = sorting.find((item) => item.key === key);
    const next = { key, isDescending: current ? !current.isDescending : false };
    if (!event.ctrlKey && !event.metaKey) setSorting([next]);
    else if (current) setSorting(sorting.map((item) => (item === current ? next : item)));
    else setSorting([...sorting, next]);
  };

  const handleRowClick = (event: MouseEvent, { rowIndex, rowData }: RowParams<Request>) => {
    if (event.shiftKey) {
      const range = data.slice(Math.min(anchor, rowIndex), Math.max(anchor, rowIndex) + 1);
      setSelected(new Set(range.map(({ id }) => id)));
      return;
    }
    const next = new Set(event.ctrlKey || event.metaKey ? selected : []);
    if (selected.has(rowData.id)) next.delete(rowData.id);
    else next.add(rowData.id);
    setSelected(next);
    setAnchor(rowIndex);
  };

  const renderSortIndicator = ({ dataKey }: HeaderCellParams) => {
    const index = sorting.findIndex(({ key }) => key === dataKey);
    return (
      index >= 0 && (
        <span className="sort">
          {sorting[index]!.isDescending ? '▼' : '▲'}
          {sorting.length > 1 && index + 1}
        </span>
      )
    );
  };

  return (
    <>
      <div className="toolbar">
        <input
          type="search"
          aria-label="Filter requests"
          placeholder="Filter, for example: post 503"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
        <button type="button" onClick={() => table.current?.scrollToItem(0)}>
          First row
        </button>
        <button
          type="button"
          onClick={() => table.current?.scrollToItem(Math.floor(data.length / 2), 'center')}
        >
          Middle
        </button>
        <button type="button" onClick={() => table.current?.scrollToItem(data.length - 1)}>
          Last row
        </button>
      </div>
      <div className="frame" ref={ref}>
        <Table
          ref={table}
          width={width}
          height={480}
          data={data}
          onHeaderClick={handleHeaderClick}
          sortIndicatorRenderer={renderSortIndicator}
          onRowMouseDown={(event) => {
            // Shift-click selects rows, not text.
            if (event.shiftKey) event.preventDefault();
          }}
          onRowClick={handleRowClick}
          rowClassName={(index) => selected.has(data[index]!.id) && 'selected'}
          noItemsLabel={`Nothing matches “${filter}”`}
          listProps={{
            onRowsRendered: (_visible, all) => setRendered(all.stopIndex - all.startIndex + 1),
          }}
        >
          <Column label="#" dataKey="id" width={80} />
          <Column label="Time" dataKey="time" width={100} cellRenderer={renderTime} />
          <Column label="Method" dataKey="method" width={90} />
          <Column label="Path" dataKey="path" width={Math.max(width - 577, 220)} />
          <Column label="Status" dataKey="status" width={90} cellRenderer={renderStatus} />
          <Column label="Duration" dataKey="duration" width={200} cellRenderer={renderDuration} />
        </Table>
      </div>
      <p className="readout">
        <b>{data.length.toLocaleString('en')}</b> rows, <b>{data.length ? rendered : 0}</b> in the
        DOM, <b>{selected.size.toLocaleString('en')}</b> selected
      </p>
    </>
  );
}
