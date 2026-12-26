import { clsx } from 'clsx';
import { useRef, useState, type MouseEvent, type PointerEvent, type ReactElement } from 'react';

const stopPropagation = (event: MouseEvent): void => event.stopPropagation();

export function ColumnResizer({ onResize }: { onResize: (diff: number) => void }): ReactElement {
  const startX = useRef<number | null>(null);
  const [offset, setOffset] = useState<number | null>(null);

  const finish = (): void => {
    startX.current = null;
    setOffset(null);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0 || !event.isPrimary) return;
    // Do not start selecting text.
    event.preventDefault();
    // Events, including the final click, go to the resizer even when the pointer leaves it.
    event.currentTarget.setPointerCapture(event.pointerId);
    startX.current = event.clientX;
    setOffset(0);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    if (startX.current !== null) setOffset(event.clientX - startX.current);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>): void => {
    if (startX.current === null) return;
    const diff = event.clientX - startX.current;
    finish();
    if (diff !== 0) onResize(diff);
  };

  return (
    <div
      className={clsx('VTColumnResizer', offset !== null && 'VTColumnResizerActive')}
      style={offset === null ? undefined : { transform: `translateX(${offset}px)` }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={finish}
      onClick={stopPropagation}
      onDoubleClick={stopPropagation}
    />
  );
}
