import * as Immutable from 'immutable';
import { createRef, StrictMode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { Column, Row, Table, type RowProps, type TableRef } from '../src';
import {
  createPeople,
  hasRow,
  headerCells,
  headerWidths,
  isRowVisible,
  list,
  nextFrame,
  query,
  queryAll,
  renderedRows,
  row,
  rowWidths,
  scrollList,
  texts,
  type Person,
} from './helpers';

const people = createPeople(1000);
const size = { width: 617, height: 330 };

const columns = [
  <Column key="name" label="Name" dataKey="name" />,
  <Column key="city" label="City" dataKey="city" />,
];

let consoleSpies: MockInstance[];
beforeEach(() => {
  consoleSpies = (['error', 'warn', 'log'] as const).map((method) => vi.spyOn(console, method));
});
// React reports deprecated APIs, bad props and missing keys through the console.
afterEach(() => {
  for (const spy of consoleSpies) {
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  }
});

const drag = async (columnIndex: number, diff: number, steps = 4): Promise<void> => {
  const resizer = queryAll('.VTColumnResizer')[columnIndex]!;
  const rect = resizer.getBoundingClientRect();
  const startX = rect.left + 2;
  const fire = (type: string, clientX: number, target: Element = resizer) =>
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX,
        clientY: rect.top + 5,
        pointerId: 1,
        isPrimary: true,
        button: type === 'pointermove' ? -1 : 0,
      }),
    );
  // Synthetic events have no active pointer to capture.
  resizer.setPointerCapture = vi.fn<typeof resizer.setPointerCapture>();
  fire('pointerdown', startX);
  for (let step = 1; step <= steps; step += 1) fire('pointermove', startX + (diff * step) / steps);
  fire('pointerup', startX + diff);
  await nextFrame();
};

describe('data', () => {
  test('renders an array of objects', async () => {
    await render(
      <Table {...size} data={people}>
        {columns}
      </Table>,
    );
    expect(headerCells().map((cell) => cell.textContent)).toEqual(['Name', 'City']);
    expect([...row(3).children].map((cell) => cell.textContent)).toEqual(['Name 3', 'City 3']);
    expect(query('.VTCellContent[title="City 3"]').textContent).toBe('City 3');
  });

  test.each([
    ['List of Maps', Immutable.List(people.map((person) => Immutable.Map({ ...person })))],
    [
      'List of Records',
      Immutable.List(
        people.map((person) => Immutable.Record<Person>({ name: '', city: '', age: 0 })(person)),
      ),
    ],
    ['List of plain objects', Immutable.List(people)],
    ['array of Maps', people.map((person) => Immutable.Map({ ...person }))],
  ])('renders an Immutable %s', async (_title, data) => {
    const onRowClick = vi.fn<(event: unknown, params: unknown) => void>();
    await render(
      <Table {...size} data={data as any} onRowClick={onRowClick}>
        {columns}
      </Table>,
    );
    expect(row(2).textContent).toBe('Name 2City 2');
    await userEvent.click(row(2));
    expect(onRowClick.mock.calls[0]![1]).toEqual({
      rowIndex: 2,
      rowData: Array.isArray(data) ? data[2] : data.get(2),
    });
  });

  test('shows non-string values and missing fields', async () => {
    await render(
      <Table {...size} data={[{ age: 0, tag: <b>bold</b> }]}>
        <Column dataKey="age" />
        <Column dataKey="tag" />
        <Column dataKey="missing" />
        <Column />
      </Table>,
    );
    expect([...row(0).children].map((cell) => cell.textContent)).toEqual(['0', 'bold', '', '']);
  });

  test('updates when data changes', async () => {
    const screen = await render(
      <Table {...size} data={people}>
        {columns}
      </Table>,
    );
    await screen.rerender(
      <Table {...size} data={people.slice(0, 3).toReversed()}>
        {columns}
      </Table>,
    );
    expect(renderedRows()).toEqual([0, 1, 2]);
    expect(row(0).textContent).toBe('Name 2City 2');
  });

  test('keeps working when data shrinks under the scroll position', async () => {
    const screen = await render(
      <Table {...size} data={people}>
        {columns}
      </Table>,
    );
    await scrollList({ top: 20_000 });
    await screen.rerender(
      <Table {...size} data={people.slice(0, 20)}>
        {columns}
      </Table>,
    );
    await nextFrame();
    expect(isRowVisible(19)).toBe(true);
  });
});

describe('empty table', () => {
  test('shows the default and a custom label', async () => {
    const screen = await render(
      <Table {...size} data={[]}>
        {columns}
      </Table>,
    );
    expect(query('.VTNoItemsLabel').textContent).toBe('No items');
    await screen.rerender(
      <Table {...size} data={Immutable.List()} noItemsLabel={<i>Nothing found</i>}>
        {columns}
      </Table>,
    );
    expect(query('.VTNoItemsLabel i').textContent).toBe('Nothing found');
  });

  test('the label does not cover the header', async () => {
    const onHeaderClick = vi.fn<() => void>();
    await render(
      <Table {...size} data={[]} onHeaderClick={onHeaderClick}>
        {columns}
      </Table>,
    );
    await userEvent.click(headerCells()[0]!);
    expect(onHeaderClick).toHaveBeenCalledOnce();
  });

  test('the header follows horizontal scroll when rows appear later', async () => {
    const wide = [
      <Column key="a" label="A" dataKey="name" width={500} />,
      <Column key="b" label="B" dataKey="city" width={500} />,
    ];
    const screen = await render(
      <Table {...size} data={[] as Person[]}>
        {wide}
      </Table>,
    );
    await screen.rerender(
      <Table {...size} data={people}>
        {wide}
      </Table>,
    );
    await scrollList({ left: 120 });
    expect(query('.VTHeader').scrollLeft).toBe(120);

    await screen.rerender(
      <Table {...size} data={[] as Person[]}>
        {wide}
      </Table>,
    );
    await nextFrame();
    expect(query('.VTHeader').scrollLeft).toBe(0);
  });
});

describe('size and virtualization', () => {
  test('renders only visible rows', async () => {
    await render(
      <Table {...size} data={people}>
        {columns}
      </Table>,
    );
    expect(renderedRows().length).toBeLessThan(20);
    await scrollList({ top: 500 * 30 });
    expect(isRowVisible(500)).toBe(true);
    expect(hasRow(0)).toBe(false);
  });

  test('the table takes exactly the given size, even with a global border-box', async () => {
    await render(
      <>
        <style>{'* { box-sizing: border-box; }'}</style>
        <Table {...size} data={people} headerHeight={50}>
          {columns}
        </Table>
      </>,
    );
    const container = query('.VTContainer').getBoundingClientRect();
    expect([container.width, container.height]).toEqual([617, 330]);
    expect(query('.VTHeader').offsetHeight).toBe(50);
    expect(list().offsetHeight).toBe(280);
    expect(list().getBoundingClientRect().bottom).toBe(container.bottom);
  });

  test('reacts to a new height', async () => {
    const screen = await render(
      <Table {...size} data={people}>
        {columns}
      </Table>,
    );
    await screen.rerender(
      <Table {...size} height={630} data={people}>
        {columns}
      </Table>,
    );
    expect(isRowVisible(19)).toBe(true);
  });

  test('headerHeight may be a function', async () => {
    await render(
      <Table {...size} data={people} headerHeight={() => 44}>
        {columns}
      </Table>,
    );
    expect(query('.VTHeader').offsetHeight).toBe(44);
  });

  test('rowHeight may be a function and may change', async () => {
    const screen = await render(
      <Table {...size} data={people} rowHeight={(index) => (index % 2 ? 60 : 20)}>
        {columns}
      </Table>,
    );
    expect([0, 1, 2].map((index) => row(index).offsetHeight)).toEqual([20, 60, 20]);
    await screen.rerender(
      <Table {...size} data={people} rowHeight={(index) => (index === 0 ? 100 : 20)}>
        {columns}
      </Table>,
    );
    expect([0, 1, 2].map((index) => row(index).offsetHeight)).toEqual([100, 20, 20]);
    expect(row(1).getBoundingClientRect().top - row(0).getBoundingClientRect().top).toBe(100);
  });

  test('disableHeader gives the whole height to rows and can be toggled', async () => {
    const screen = await render(
      <Table {...size} data={people} disableHeader>
        <Column label="A" dataKey="name" width={500} />
        <Column label="B" dataKey="city" width={500} />
      </Table>,
    );
    expect(document.querySelector('.VTHeader')).toBeNull();
    expect(list().offsetHeight).toBe(330);
    await scrollList({ left: 90 });
    await screen.rerender(
      <Table {...size} data={people}>
        <Column label="A" dataKey="name" width={500} />
        <Column label="B" dataKey="city" width={500} />
      </Table>,
    );
    expect(query('.VTHeader').scrollLeft).toBe(90);
  });
});

describe('columns', () => {
  test('header and rows have the same widths', async () => {
    await render(
      <Table {...size} data={people}>
        <Column label="A" dataKey="name" width={200} />
        <Column label="B" dataKey="city" />
        <Column label="C" dataKey="age" />
      </Table>,
    );
    expect(headerWidths()).toEqual([200, 200, 200]);
    expect(rowWidths()).toEqual([200, 200, 200]);
  });

  test('widths follow the table width, the column set and the width prop', async () => {
    const screen = await render(
      <Table {...size} data={people}>
        {columns}
      </Table>,
    );
    expect(rowWidths()).toEqual([300, 300]);
    await screen.rerender(
      <Table {...size} width={417} data={people}>
        {columns}
      </Table>,
    );
    expect(rowWidths()).toEqual([200, 200]);
    await screen.rerender(
      <Table {...size} data={people}>
        <Column key="name" label="Name" dataKey="name" width={150} />
        {false}
        <Column key="age" label="Age" dataKey="age" />
      </Table>,
    );
    expect(rowWidths()).toEqual([150, 450]);
    expect(headerCells().map((cell) => cell.textContent)).toEqual(['Name', 'Age']);
  });

  test('overflowWidth changes the space reserved for the scrollbar', async () => {
    await render(
      <Table {...size} data={people} overflowWidth={7}>
        {columns}
      </Table>,
    );
    expect(rowWidths()).toEqual([305, 305]);
  });

  test('cell and header renderers get their params', async () => {
    const cellRenderer = vi.fn<(params: any) => React.ReactNode>(({ rowData }) => (
      <i>{rowData.age * 2}</i>
    ));
    const columnHeaderCellRenderer = vi.fn<(params: any) => React.ReactNode>(({ label }) => (
      <u>{label}!</u>
    ));
    await render(
      <Table {...size} data={people}>
        <Column label="Name" dataKey="name" />
        <Column label="Age" dataKey="age" {...{ cellRenderer, columnHeaderCellRenderer }} />
      </Table>,
    );
    expect(row(4).querySelector('i')!.textContent).toBe('8');
    expect(query('.VTHeader u').textContent).toBe('Age!');
    expect(cellRenderer).toHaveBeenCalledWith({
      dataKey: 'age',
      rowData: people[4],
      columnIndex: 1,
    });
    expect(columnHeaderCellRenderer).toHaveBeenCalledWith({
      label: 'Age',
      dataKey: 'age',
      columnIndex: 1,
    });
  });

  test('sees fresh state from an inline cellRenderer', async () => {
    function Counter() {
      const [count, setCount] = useState(0);
      return (
        <>
          <button type="button" onClick={() => setCount(count + 1)}>
            Add
          </button>
          <Table {...size} data={people}>
            <Column cellRenderer={() => <i>{count}</i>} />
          </Table>
        </>
      );
    }
    await render(<Counter />);
    await userEvent.click(query('button'));
    expect(query('.VTRow i').textContent).toBe('1');
  });
});

describe('resizing', () => {
  test('changes one column and reports it once', async () => {
    const onResizeColumn = vi.fn<(params: unknown) => void>();
    await render(
      <Table {...size} data={people} onResizeColumn={onResizeColumn}>
        {columns}
      </Table>,
    );
    await drag(0, 50);
    expect(headerWidths()).toEqual([350, 300]);
    expect(rowWidths()).toEqual([350, 300]);
    expect(onResizeColumn.mock.calls).toEqual([
      [{ dataKey: 'name', columnIndex: 0, resizeDiff: 50, newWidth: 350 }],
    ]);
  });

  test('works with a real mouse and does not click the header', async () => {
    const onHeaderClick = vi.fn<() => void>();
    await render(
      <Table {...size} data={people} onHeaderClick={onHeaderClick}>
        {columns}
      </Table>,
    );
    await page
      .elementLocator(queryAll('.VTColumnResizer')[0]!)
      .dropTo(page.elementLocator(headerCells()[1]!));
    await nextFrame();
    // Dragged from the edge at 300 to the middle of the next column.
    expect(headerWidths()[0]).toBeGreaterThan(430);
    expect(headerWidths()[0]).toBeLessThan(470);
    expect(onHeaderClick).not.toHaveBeenCalled();
  });

  test('clicks on the edge are not header clicks', async () => {
    const onHeaderClick = vi.fn<() => void>();
    const onHeaderDoubleClick = vi.fn<() => void>();
    const onResizeColumn = vi.fn<() => void>();
    await render(
      <Table {...size} data={people} {...{ onHeaderClick, onHeaderDoubleClick, onResizeColumn }}>
        {columns}
      </Table>,
    );
    await userEvent.dblClick(queryAll('.VTColumnResizer')[0]!);
    expect(onHeaderClick).not.toHaveBeenCalled();
    expect(onHeaderDoubleClick).not.toHaveBeenCalled();
    expect(onResizeColumn).not.toHaveBeenCalled();
  });

  test('respects minColumnWidth and maxColumnWidth', async () => {
    const onResizeColumn = vi.fn<(params: any) => void>();
    await render(
      <Table
        {...size}
        data={people}
        minColumnWidth={100}
        maxColumnWidth={400}
        onResizeColumn={onResizeColumn}
      >
        {columns}
      </Table>,
    );
    await drag(0, 280);
    expect(rowWidths()).toEqual([400, 300]);
    await drag(0, -390);
    expect(rowWidths()).toEqual([100, 300]);
    expect(onResizeColumn.mock.calls.map(([params]) => params.newWidth)).toEqual([400, 100]);
  });

  test('flexible columns give up space with dynamicColumnWidth', async () => {
    await render(
      <Table {...size} data={people} dynamicColumnWidth>
        <Column label="A" dataKey="name" />
        <Column label="B" dataKey="city" />
        <Column label="C" dataKey="age" />
      </Table>,
    );
    await drag(0, 100);
    expect(rowWidths()).toEqual([300, 150, 150]);
  });

  test('resized widths survive rerenders, new columns and a new table width', async () => {
    const renderTable = (isAgeShown: boolean, width = 617) => (
      <Table {...size} width={width} data={people}>
        {isAgeShown && <Column label="Age" dataKey="age" width={80} />}
        <Column label="Name" dataKey="name" width={200} />
        <Column label="City" dataKey="city" />
      </Table>
    );
    const screen = await render(renderTable(false));
    await drag(0, 40);
    expect(rowWidths()).toEqual([240, 400]);
    await screen.rerender(renderTable(true));
    expect(rowWidths()).toEqual([80, 240, 320]);
    await screen.rerender(renderTable(false, 517));
    expect(rowWidths()).toEqual([240, 300]);
  });

  test('shows the drag and cancels it', async () => {
    const onResizeColumn = vi.fn<() => void>();
    await render(
      <Table {...size} data={people} onResizeColumn={onResizeColumn}>
        {columns}
      </Table>,
    );
    const resizer = queryAll('.VTColumnResizer')[0]!;
    resizer.setPointerCapture = vi.fn<typeof resizer.setPointerCapture>();
    const fire = (type: string, clientX: number, button = 0) =>
      resizer.dispatchEvent(
        new PointerEvent(type, { bubbles: true, clientX, button, isPrimary: true }),
      );

    fire('pointerdown', 300, 2);
    await nextFrame();
    expect(resizer.className).toBe('VTColumnResizer');

    fire('pointerdown', 300);
    fire('pointermove', 320);
    await nextFrame();
    expect(resizer.className).toContain('VTColumnResizerActive');
    expect(resizer.style.transform).toBe('translateX(20px)');

    fire('pointercancel', 320);
    fire('pointerup', 320);
    await nextFrame();
    expect(resizer.className).toBe('VTColumnResizer');
    expect(onResizeColumn).not.toHaveBeenCalled();
  });
});

describe('rows', () => {
  test('alternates classes and adds rowClassName', async () => {
    await render(
      <Table {...size} data={people} rowClassName={(index) => index === 1 && 'Selected'}>
        {columns}
      </Table>,
    );
    expect([0, 1, 2].map((index) => row(index).className)).toEqual([
      'VTRow VTRowOdd',
      'VTRow VTRowEven Selected',
      'VTRow VTRowOdd',
    ]);
  });

  test('rowRenderer replaces some rows and keeps others', async () => {
    const rowRenderer = (props: RowProps<Person>) =>
      props.index % 3 === 0 ? (
        <div className="Group" style={{ ...props.style, width: props.data.rowProps.getRowWidth() }}>
          {props.data.rowProps.getRowData(props.index).name}
        </div>
      ) : (
        <Row {...props} />
      );
    await render(
      <Table {...size} data={people} rowRenderer={rowRenderer}>
        {columns}
      </Table>,
    );
    expect(texts('.Group').slice(0, 2)).toEqual(['Name 0', 'Name 3']);
    expect(query('.Group').offsetWidth).toBe(600);
    expect(row(1).textContent).toBe('Name 1City 1');
  });

  test('an inline rowRenderer does not remount rows', async () => {
    const renderTable = () => (
      <Table {...size} data={people} rowRenderer={(props) => <Row {...props} />}>
        {columns}
      </Table>
    );
    const screen = await render(renderTable());
    const before = row(1);
    await screen.rerender(renderTable());
    expect(row(1)).toBe(before);
  });
});

describe('mouse events', () => {
  test('header handlers', async () => {
    const calls: [string, unknown][] = [];
    const log = (name: string) => (_event: unknown, params: unknown) => {
      calls.push([name, params]);
    };
    await render(
      <Table
        {...size}
        data={people}
        onHeaderClick={log('click')}
        onHeaderDoubleClick={log('doubleClick')}
        onHeaderMouseOver={log('over')}
        onHeaderMouseOut={log('out')}
        onHeaderRightClick={log('rightClick')}
      >
        {columns}
      </Table>,
    );
    const cell = headerCells()[1]!;
    // The mouse may already be over the table after the previous test.
    await userEvent.hover(headerCells()[0]!);
    calls.length = 0;
    await userEvent.hover(cell);
    await userEvent.dblClick(cell);
    await userEvent.click(cell, { button: 'right' });
    await userEvent.hover(row(5));
    const names = calls.map(([name]) => name);
    expect(names).toEqual(
      expect.arrayContaining(['over', 'click', 'doubleClick', 'rightClick', 'out']),
    );
    for (const [name, params] of calls.slice(1)) {
      expect([name, params]).toEqual([name, { dataKey: 'city', columnIndex: 1 }]);
    }
  });

  test('row handlers', async () => {
    const calls: [string, unknown][] = [];
    const log = (name: string) => (_event: unknown, params: unknown) => calls.push([name, params]);
    await render(
      <Table
        {...size}
        data={people}
        onRowClick={log('click')}
        onRowDoubleClick={log('doubleClick')}
        onRowMouseOver={log('over')}
        onRowMouseOut={log('out')}
        onRowMouseDown={log('down')}
        onRowMouseUp={log('up')}
        onRowRightClick={log('rightClick')}
      >
        {columns}
      </Table>,
    );
    await userEvent.hover(headerCells()[0]!);
    calls.length = 0;
    await userEvent.hover(row(2));
    await userEvent.dblClick(row(2));
    await userEvent.click(row(2), { button: 'right' });
    await userEvent.hover(headerCells()[0]!);
    expect(new Set(calls.map(([name]) => name))).toEqual(
      new Set(['over', 'down', 'up', 'click', 'doubleClick', 'rightClick', 'out']),
    );
    for (const [, params] of calls) expect(params).toEqual({ rowIndex: 2, rowData: people[2] });
  });

  test('sorting and multiple selection as in the README', async () => {
    function Example() {
      const [isDescending, setIsDescending] = useState(false);
      const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
      const data = isDescending ? people.toReversed() : people;
      return (
        <Table
          {...size}
          data={data}
          onHeaderClick={() => setIsDescending(!isDescending)}
          sortIndicatorRenderer={({ dataKey }) =>
            dataKey === 'name' && <span className="Sort">{isDescending ? '↓' : '↑'}</span>
          }
          rowClassName={(index) => selected.has(data[index]!.age) && 'Selected'}
          onRowClick={(event, { rowData }) =>
            setSelected(event.ctrlKey ? new Set(selected).add(rowData.age) : new Set([rowData.age]))
          }
        >
          {columns}
        </Table>
      );
    }
    await render(<Example />);
    expect(texts('.Sort')).toEqual(['↑']);
    await userEvent.click(row(1));
    await userEvent.click(row(3), { modifiers: ['Control'] });
    expect(texts('.Selected')).toEqual(['Name 1City 1', 'Name 3City 3']);
    await userEvent.click(headerCells()[0]!);
    expect(texts('.Sort')).toEqual(['↓']);
    expect(row(0).textContent).toBe('Name 999City 999');
  });
});

describe('scrolling', () => {
  test('ref methods', async () => {
    const ref = createRef<TableRef>();
    const onScroll = vi.fn<(params: unknown) => void>();
    await render(
      <Table {...size} data={people} ref={ref} onScroll={onScroll}>
        {columns}
      </Table>,
    );
    expect(onScroll).not.toHaveBeenCalled();
    expect(ref.current!.listOuter).toBe(list());

    ref.current!.scrollTo(300);
    await nextFrame();
    expect(list().scrollTop).toBe(300);

    ref.current!.scrollToItem(500);
    await nextFrame();
    expect(isRowVisible(500)).toBe(true);

    ref.current!.scrollToItem(100, 'start');
    await nextFrame();
    expect(list().scrollTop).toBe(3000);

    ref.current!.scrollToItem(100, 'end');
    await nextFrame();
    expect(list().scrollTop).toBe(3030 - 300);

    ref.current!.scrollToItem(100, 'center');
    await nextFrame();
    expect(list().scrollTop).toBe(3015 - 150);

    expect(onScroll.mock.calls.map(([params]) => params).slice(0, 3)).toEqual([
      { scrollDirection: 'forward', scrollOffset: 300, scrollUpdateWasRequested: true },
      { scrollDirection: 'forward', scrollOffset: 14_730, scrollUpdateWasRequested: true },
      { scrollDirection: 'backward', scrollOffset: 3000, scrollUpdateWasRequested: true },
    ]);
  });

  test('scrollToItem clamps the index and ignores an empty table', async () => {
    const ref = createRef<TableRef>();
    const screen = await render(
      <Table {...size} data={people} ref={ref}>
        {columns}
      </Table>,
    );
    ref.current!.scrollToItem(5000);
    await nextFrame();
    expect(isRowVisible(999)).toBe(true);
    ref.current!.scrollToItem(-1);
    await nextFrame();
    expect(isRowVisible(0)).toBe(true);

    await screen.rerender(
      <Table {...size} data={[] as Person[]} ref={ref}>
        {columns}
      </Table>,
    );
    ref.current!.scrollToItem(3);
    ref.current!.scrollTo(100);
    expect(ref.current!.listOuter).toBeNull();
  });

  test('onScroll reports user scrolling, but not horizontal', async () => {
    const onScroll = vi.fn<(params: unknown) => void>();
    const ref = createRef<TableRef>();
    await render(
      <Table {...size} data={people} onScroll={onScroll} ref={ref}>
        <Column label="A" dataKey="name" width={500} />
        <Column label="B" dataKey="city" width={500} />
      </Table>,
    );
    await scrollList({ left: 100 });
    expect(query('.VTHeader').scrollLeft).toBe(100);
    expect(onScroll).not.toHaveBeenCalled();

    // Already there, so there is no event and the next one belongs to the user.
    ref.current!.scrollTo(0);
    await scrollList({ top: 60 });
    await scrollList({ top: 30 });
    expect(onScroll.mock.calls.map(([params]) => params)).toEqual([
      { scrollDirection: 'forward', scrollOffset: 60, scrollUpdateWasRequested: false },
      { scrollDirection: 'backward', scrollOffset: 30, scrollUpdateWasRequested: false },
    ]);
  });
});

test('scrollToItem is exact with different row heights', async () => {
  const ref = createRef<TableRef>();
  await render(
    <Table {...size} data={people} rowHeight={(index) => 20 + index / 10} ref={ref}>
      {columns}
    </Table>,
  );
  ref.current!.scrollToItem(999, 'end');
  await nextFrame();
  expect(isRowVisible(999)).toBe(true);
  ref.current!.scrollToItem(400, 'start');
  await nextFrame();
  expect(row(400).getBoundingClientRect().top).toBeCloseTo(list().getBoundingClientRect().top, 0);
});

describe('autoScroll', () => {
  const renderTable = (count: number, autoScroll = true, rowHeight?: (index: number) => number) => (
    <Table {...size} data={people.slice(0, count)} {...{ autoScroll, rowHeight }}>
      {columns}
    </Table>
  );

  test('starts at the bottom and follows new rows', async () => {
    const screen = await render(renderTable(100));
    await nextFrame();
    expect(isRowVisible(99)).toBe(true);
    await screen.rerender(renderTable(105));
    await nextFrame();
    expect(isRowVisible(104)).toBe(true);
  });

  test('follows rows that were added to an empty table', async () => {
    const screen = await render(renderTable(0));
    for (const count of [1, 10, 11, 12, 50]) {
      await screen.rerender(renderTable(count));
      await nextFrame();
      expect(isRowVisible(count - 1)).toBe(true);
    }
  });

  test('works with different row heights', async () => {
    const rowHeight = (index: number) => 20 + (index % 5) * 15;
    const screen = await render(renderTable(100, true, rowHeight));
    for (const count of [101, 150, 400]) {
      await screen.rerender(renderTable(count, true, rowHeight));
      await nextFrame();
      expect(isRowVisible(count - 1)).toBe(true);
    }
  });

  test('stops when the user scrolls up and resumes at the bottom', async () => {
    const screen = await render(renderTable(100));
    await nextFrame();
    await scrollList({ top: 1000 });
    await screen.rerender(renderTable(110));
    await nextFrame();
    expect(list().scrollTop).toBe(1000);

    await scrollList({ top: list().scrollHeight });
    await screen.rerender(renderTable(120));
    await nextFrame();
    expect(isRowVisible(119)).toBe(true);
  });

  test('can be enabled and disabled later', async () => {
    const screen = await render(renderTable(100, false));
    expect(list().scrollTop).toBe(0);
    await screen.rerender(renderTable(100, true));
    await nextFrame();
    expect(isRowVisible(99)).toBe(true);
    const { scrollTop } = list();
    await screen.rerender(renderTable(130, false));
    await nextFrame();
    expect(list().scrollTop).toBe(scrollTop);
  });
});

test('passes className, id and listProps', async () => {
  const onRowsRendered = vi.fn<() => void>();
  await render(
    <Table
      {...size}
      data={people}
      id="people"
      className="My"
      listProps={{ overscanCount: 0, className: 'MyList', tabIndex: 0, onRowsRendered }}
    >
      {columns}
    </Table>,
  );
  expect(query('#people').className).toBe('VTContainer My');
  expect(list().className).toBe('VTList MyList');
  expect(list().tabIndex).toBe(0);
  expect(renderedRows()).toHaveLength(10);
  expect(onRowsRendered).toHaveBeenCalled();
});

test('is a table for assistive technologies', async () => {
  const screen = await render(
    <Table {...size} data={people}>
      {columns}
    </Table>,
  );
  await expect.element(screen.getByRole('table')).toHaveAttribute('aria-rowcount', '1001');
  await expect.element(screen.getByRole('columnheader', { name: 'City' })).toBeVisible();
  await expect.element(screen.getByRole('cell', { name: 'City 3', exact: true })).toBeVisible();
  expect(row(3).getAttribute('aria-rowindex')).toBe('5');
});

test('several tables on a page do not affect each other in StrictMode', async () => {
  await render(
    <StrictMode>
      <Table {...size} height={200} data={people} id="first">
        {columns}
      </Table>
      <Table {...size} height={200} data={people.toReversed()} id="second">
        <Column label="Age" dataKey="age" />
      </Table>
    </StrictMode>,
  );
  expect(query('#first .VTRow').textContent).toBe('Name 0City 0');
  expect(query('#second .VTRow').textContent).toBe('999');
  await drag(0, 50);
  expect(query('#second .VTCell').offsetWidth).toBe(600);
});
