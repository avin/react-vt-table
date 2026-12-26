import { useEffect, useState, type ReactElement } from 'react';
import { Column, Table } from 'react-vt-table';
import { renderDuration, renderStatus, renderTime } from '../cells';
import { createLog } from '../requests';
import { useWidth } from '../useWidth';

const nextRequest = createLog(7);
const initial = Array.from({ length: 40 }, nextRequest);

export function LiveTail(): ReactElement {
  const [ref, width] = useWidth();
  const [data, setData] = useState(initial);
  const [isRunning, setIsRunning] = useState(true);

  useEffect(() => {
    if (!isRunning) return undefined;
    const timer = setInterval(() => {
      const request = nextRequest();
      setData((current) => [...current, request]);
    }, 400);
    return () => clearInterval(timer);
  }, [isRunning]);

  return (
    <>
      <div className="toolbar">
        <button type="button" onClick={() => setIsRunning(!isRunning)}>
          {isRunning ? 'Pause' : 'Resume'}
        </button>
        <button type="button" onClick={() => setData([])}>
          Clear
        </button>
      </div>
      <div className="frame" ref={ref}>
        <Table
          width={width}
          height={300}
          data={data}
          autoScroll
          noItemsLabel="Waiting for requests"
        >
          <Column label="Time" dataKey="time" width={90} cellRenderer={renderTime} />
          <Column label="Method" dataKey="method" width={80} />
          <Column label="Path" dataKey="path" width={Math.max(width - 423, 200)} />
          <Column label="Status" dataKey="status" width={86} cellRenderer={renderStatus} />
          <Column label="Duration" dataKey="duration" width={150} cellRenderer={renderDuration} />
        </Table>
      </div>
    </>
  );
}
