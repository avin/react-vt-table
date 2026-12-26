import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import 'react-vt-table/style.css';
import { Columns } from './examples/Columns';
import columnsSource from './examples/Columns.tsx?raw';
import { CustomRows } from './examples/CustomRows';
import customRowsSource from './examples/CustomRows.tsx?raw';
import { LiveTail } from './examples/LiveTail';
import liveTailSource from './examples/LiveTail.tsx?raw';
import { Requests } from './examples/Requests';
import requestsSource from './examples/Requests.tsx?raw';
import './style.css';

const Source = ({ code }: { code: string }) => (
  <details>
    <summary>Source</summary>
    <pre>{code}</pre>
  </details>
);

const Example = (props: { title: string; code: string; text: ReactNode; children: ReactNode }) => (
  <section>
    <div className="about">
      <h2>{props.title}</h2>
      <p>{props.text}</p>
    </div>
    <div className="example">
      {props.children}
      <Source code={props.code} />
    </div>
  </section>
);

function App() {
  return (
    <main>
      <header>
        <h1>react-vt-table</h1>
        <p>
          A React table that renders only the rows you see. Below is a server log with 100,000
          requests: scroll it, sort it, drag its columns.
        </p>
        <nav>
          <code>npm install react-vt-table</code>
          <a href="https://github.com/avin/react-vt-table#readme">Documentation</a>
          <a href="https://www.npmjs.com/package/react-vt-table">npm</a>
        </nav>
      </header>

      <div className="wide">
        <Requests />
        <p className="hint">
          Click a header to sort, <kbd>Ctrl</kbd>-click another one to sort by both. Rows are
          selected with a click, <kbd>Ctrl</kbd> and <kbd>Shift</kbd>.
        </p>
        <Source code={requestsSource} />
      </div>

      <Example
        title="Live tail"
        code={liveTailSource}
        text={
          <>
            <code>autoScroll</code> keeps the newest row in view. Scroll up to read, and the table
            stays put. Return to the bottom, and it follows again.
          </>
        }
      >
        <LiveTail />
      </Example>

      <Example
        title="Custom rows"
        code={customRowsSource}
        text={
          <>
            <code>rowRenderer</code> draws the hour headings and stack traces,{' '}
            <code>rowHeight</code> gives each row its own height. Click an error to open it.
          </>
        }
      >
        <CustomRows />
      </Example>

      <Example
        title="Columns"
        code={columnsSource}
        text={
          <>
            Columns can come and go, and resized ones keep their width. With{' '}
            <code>dynamicColumnWidth</code> the rest share the remaining space. Without it the table
            scrolls sideways.
          </>
        }
      >
        <Columns />
      </Example>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
