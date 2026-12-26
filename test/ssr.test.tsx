import { renderToString } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import { Column, Table } from '../src';

test('renders the header and the first screen on the server', () => {
  const error = vi.spyOn(console, 'error');
  const data = Array.from({ length: 1000 }, (_, index) => ({ name: `Name ${index}` }));
  const html = renderToString(
    <Table width={300} height={330} data={data}>
      <Column label="Name" dataKey="name" />
    </Table>,
  );
  expect(html).toContain('VTHeaderCell');
  expect(html).toContain('Name 9<');
  expect(html).not.toContain('Name 100<');
  expect(error).not.toHaveBeenCalled();
});
