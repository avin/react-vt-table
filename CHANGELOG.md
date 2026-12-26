# Changelog

## 1.0.0

### Breaking changes

- React 18 or newer is required.
- `react-window` is updated to version 2. `listProps` takes the props of its [`List`](https://react-window.vercel.app/list/props).
- `rowRenderer` is called as a function, not rendered as a component. In `props.data.rowProps` the columns are in `columns`, an array of `<Column />` props, instead of `children`.
- `Header` and `ColumnResizer` are no longer exported. They were not documented.
- A table ref gives only `scrollTo`, `scrollToItem` and `listOuter`.
- The JS files in `dist` are renamed. `react-vt-table/dist/style.css` still works, and there is a shorter `react-vt-table/style.css`.

### Added

- TypeScript declarations.
- CSS variables for colors.
- Table roles and row and column indexes for assistive technologies.
- Fragments as table children.
- Column resizing on touch screens.
- The package can be imported from React Server Components.

### Fixed

- `console.log` and `debugger` ran for every row of Immutable data.
- Warnings about deprecated lifecycle methods and `findDOMNode`, and a crash in React 19.
- `maxColumnWidth` blocked resizing instead of limiting it.
- Resized widths were lost when a column was added or removed.
- Column widths did not follow the table width, the `width` of a column, or a replaced column.
- Row positions were wrong after `rowHeight` changed.
- `rowHeight` was called for every row on each render.
- `autoScroll` could not be turned on after mount, and could stop at a fractional page zoom.
- The header did not follow horizontal scroll if the table was empty at first.
- Double-clicking a column edge triggered `onHeaderDoubleClick`.
- The "No items" label covered the header and blocked its clicks.
- `id` was ignored.
- A global `box-sizing: border-box` cut the bottom of the table.
- `scrollToItem` stopped short when rows had different heights.

### Removed

- The `classnames`, `memoize-one`, `react-draggable` and `@babel/runtime` dependencies.
