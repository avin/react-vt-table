import type { ReactElement } from 'react';
import type { CellRendererParams } from 'react-vt-table';
import { formatTime, type Request } from './requests';

type Params = CellRendererParams<Request>;

export const renderTime = ({ rowData }: Params): ReactElement => (
  <div className="VTCellContent dim">{formatTime(rowData.time)}</div>
);

export const renderStatus = ({ rowData: { status } }: Params): ReactElement => (
  <div className={`VTCellContent status-${Math.floor(status / 100)}`}>{status}</div>
);

/** The bar has a square root scale up to 3 s, so that short requests stay visible. */
export const renderDuration = ({ rowData: { duration } }: Params): ReactElement => (
  <div className="duration">
    <span>{duration} ms</span>
    <div className="bar">
      <i style={{ width: `${Math.min(Math.sqrt(duration / 3000), 1) * 100}%` }} />
    </div>
  </div>
);
