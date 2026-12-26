import { expect, test } from 'vitest';
import { calculateColumnWidths, collectColumns } from '../src/columns';
import { Column } from '../src';

const widths = (
  children: React.ReactNode,
  options: Partial<Parameters<typeof calculateColumnWidths>[0]> = {},
) =>
  calculateColumnWidths({
    columns: collectColumns(children),
    resized: new Map(),
    available: 600,
    minColumnWidth: 30,
    dynamicColumnWidth: false,
    ...options,
  });

test('flexible columns share the space left by fixed ones', () => {
  expect(widths([<Column key="a" width={100} />, <Column key="b" />, <Column key="c" />])).toEqual([
    100, 250, 250,
  ]);
});

test('columns are never narrower than minColumnWidth', () => {
  expect(
    widths([<Column key="a" width={5} />, <Column key="b" width={590} />, <Column key="c" />]),
  ).toEqual([30, 590, 30]);
});

test('fractional widths are respected', () => {
  expect(widths([<Column key="a" width={100.5} />, <Column key="b" />])).toEqual([100.5, 499.5]);
});

test('no columns', () => {
  expect(widths(null)).toEqual([]);
});

test('resizing affects flexible columns only in the dynamic mode', () => {
  const children = [<Column key="a" />, <Column key="b" />, <Column key="c" />];
  const { key } = collectColumns(children)[0]!;
  const resized = new Map([[key, 300]]);
  expect(widths(children, { resized })).toEqual([300, 200, 200]);
  expect(widths(children, { resized, dynamicColumnWidth: true })).toEqual([300, 150, 150]);
});

test('falsy children are skipped, fragments are unwrapped, keys are unique and stable', () => {
  const collect = (condition: boolean) =>
    collectColumns(
      <>
        <Column dataKey="a" />
        {condition && <Column dataKey="b" />}
        <>
          <Column dataKey="c" />
        </>
        {null}
        <Column dataKey="c" />
      </>,
    );
  const full = collect(true);
  const partial = collect(false);
  expect(full.map(({ props }) => props.dataKey)).toEqual(['a', 'b', 'c', 'c']);
  expect(new Set(full.map(({ key }) => key)).size).toBe(4);
  expect(partial.map(({ key }) => key)).toEqual([full[0]!.key, full[2]!.key, full[3]!.key]);
});
