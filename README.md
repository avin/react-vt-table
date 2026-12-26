# react-vt-table

[![npm](https://img.shields.io/npm/v/react-vt-table)](https://www.npmjs.com/package/react-vt-table)
[![CI](https://github.com/avin/react-vt-table/actions/workflows/ci.yml/badge.svg)](https://github.com/avin/react-vt-table/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/npm/l/react-vt-table)](LICENSE)

React table that renders only visible rows, so 100,000 of them scroll smoothly. Based on [react-window](https://github.com/bvaughn/react-window).

- Resizable columns
- Custom rows, cells and headers, rows of different height
- Auto-scroll for logs and other growing lists
- Arrays of objects and Immutable.js collections

[Live demo](https://avin.github.io/react-vt-table/) ([source](demo/src/examples))

## Install

```sh
npm install react-vt-table
```

Requires React 18 or newer. TypeScript types are included.

## Usage

```tsx
import { Column, Table } from 'react-vt-table';
import 'react-vt-table/style.css';

const users = [
  { name: 'Ada', city: 'London' },
  { name: 'Linus', city: 'Helsinki' },
];

const Users = () => (
  <Table width={600} height={400} data={users}>
    <Column label="Name" dataKey="name" width={200} />
    <Column label="City" dataKey="city" cellRenderer={({ rowData }) => <b>{rowData.city}</b>} />
  </Table>
);
```

Columns without `width` share the remaining space.

### Sorting

The table does not change your data. Sort it yourself and show the order with `sortIndicatorRenderer`:

```tsx
const [isDescending, setIsDescending] = useState(false);
const sorted = useMemo(
  () => users.toSorted((a, b) => a.name.localeCompare(b.name) * (isDescending ? -1 : 1)),
  [isDescending],
);

<Table
  width={600}
  height={400}
  data={sorted}
  onHeaderClick={() => setIsDescending(!isDescending)}
  sortIndicatorRenderer={({ dataKey }) => dataKey === 'name' && (isDescending ? '▼' : '▲')}
>
  <Column label="Name" dataKey="name" />
</Table>;
```

[The first demo example](demo/src/examples/Requests.tsx) sorts by several columns, filters and selects rows.

### Custom rows

`rowRenderer` draws the whole row. Return `<Row {...props} />` to keep the default one:

```tsx
<Table
  width={600}
  height={400}
  data={items}
  rowHeight={(index) => (items[index].isHeading ? 40 : 30)}
  rowRenderer={(props) =>
    items[props.index].isHeading ? (
      <h3 style={props.style}>{items[props.index].title}</h3>
    ) : (
      <Row {...props} />
    )
  }
>
  …
</Table>
```

Always pass `style` to your element: it positions the row. `props.data.rowProps` has what the default row uses: `columns`, `getRowData(rowIndex)`, `getCellValue({ rowData, dataKey })`, `getRowWidth()`, `getColumnWidth(columnIndex)`, `rowClassName` and mouse handlers. The handlers read the row index from the `data-row-index` attribute.

### Colors

Override the CSS variables:

```css
.my-table {
  --vt-color: #dfe3e6;
  --vt-header-background: #1d2125;
  --vt-header-border-color: #2f353a;
  --vt-header-cell-border-color: #2f353a;
  --vt-row-background: #15181b;
  --vt-row-alt-background: #1a1e21;
  --vt-row-border-color: #22272b;
  --vt-cell-border-color: #22272b;
  --vt-resizer-color: #5cc9b5;
  --vt-no-items-color: #8f9aa3;
}
```

## `<Table />`

| Prop                    | Type                                                                    | Default      | Description                                                                              |
| ----------------------- | ----------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------- |
| `width`                 | `number`                                                                | required     | Table width                                                                              |
| `height`                | `number`                                                                | required     | Table height, header included                                                            |
| `data`                  | array or `Immutable.List`                                               | required     | Rows: plain objects, Immutable `Map` or `Record`                                         |
| `headerHeight`          | `number \| () => number`                                                | `30`         | Header height                                                                            |
| `rowHeight`             | `number \| (rowIndex) => number`                                        | `30`         | Row height                                                                               |
| `rowClassName`          | `(rowIndex) => string`                                                  |              | Additional class of a row                                                                |
| `rowRenderer`           | `(props) => ReactNode`                                                  |              | Draws a row, see [Custom rows](#custom-rows)                                             |
| `sortIndicatorRenderer` | `({ dataKey, columnIndex }) => ReactNode`                               |              | Draws a sort indicator in a header cell                                                  |
| `overflowWidth`         | `number`                                                                | `17`         | Space reserved for the vertical scrollbar                                                |
| `minColumnWidth`        | `number`                                                                | `30`         | Minimum column width                                                                     |
| `maxColumnWidth`        | `number`                                                                |              | Maximum width when resizing                                                              |
| `dynamicColumnWidth`    | `boolean`                                                               | `false`      | Columns without `width` keep filling the table while others are resized                  |
| `autoScroll`            | `boolean`                                                               | `false`      | Keep the last row in view until the user scrolls up                                      |
| `noItemsLabel`          | `ReactNode`                                                             | `'No items'` | Shown when there are no rows                                                             |
| `disableHeader`         | `boolean`                                                               | `false`      | Hide the header                                                                          |
| `listProps`             | `object`                                                                |              | Props for the inner [`List`](https://react-window.vercel.app/list/props) of react-window |
| `className`, `id`       | `string`                                                                |              | Attributes of the container                                                              |
| `onScroll`              | `({ scrollDirection, scrollOffset, scrollUpdateWasRequested }) => void` |              | Vertical scroll. `scrollUpdateWasRequested` is `false` when the user scrolls             |
| `onResizeColumn`        | `({ dataKey, columnIndex, resizeDiff, newWidth }) => void`              |              | The user has resized a column                                                            |

Mouse handlers:

- `onHeaderClick`, `onHeaderDoubleClick`, `onHeaderMouseOver`, `onHeaderMouseOut`, `onHeaderRightClick`: `(event, { dataKey, columnIndex }) => void`
- `onRowClick`, `onRowDoubleClick`, `onRowMouseOver`, `onRowMouseOut`, `onRowMouseDown`, `onRowMouseUp`, `onRowRightClick`: `(event, { rowIndex, rowData }) => void`

### Methods

```tsx
const table = useRef<TableRef>(null);
// <Table ref={table} … />

table.current?.scrollTo(300); // offset in pixels
table.current?.scrollToItem(42, 'center'); // 'auto' (default), 'smart', 'center', 'start' or 'end'
```

`table.current.listOuter` is the scrolling element, or `null` while there are no rows.

## `<Column />`

| Prop                       | Type                                               | Description                                                                           |
| -------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `label`                    | `ReactNode`                                        | Header text                                                                           |
| `dataKey`                  | `string`                                           | Row field to show                                                                     |
| `width`                    | `number`                                           | Initial width in pixels                                                               |
| `cellRenderer`             | `({ dataKey, rowData, columnIndex }) => ReactNode` | Draws a cell. Wrap text in `<div className="VTCellContent">` for padding and ellipsis |
| `columnHeaderCellRenderer` | `({ label, dataKey, columnIndex }) => ReactNode`   | Draws a header cell                                                                   |

If the order of columns changes, give them a `key`: resized widths are stored by it.

## Development

Tests run in a real browser, so Google Chrome has to be installed.

```sh
npm install
npm run dev     # demo with hot reload
npm test
npm run check   # everything CI runs: format, lint, types, tests, build, package
```

## License

[MIT](LICENSE)
