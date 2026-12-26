import '../src/style.css';

export interface Person {
  name: string;
  city: string;
  age: number;
}

export const createPeople = (count: number): Person[] =>
  Array.from({ length: count }, (_, index) => ({
    name: `Name ${index}`,
    city: `City ${index}`,
    age: index,
  }));

export const query = <T extends HTMLElement = HTMLElement>(selector: string): T => {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`${selector} is not found`);
  return element;
};

export const queryAll = (selector: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(selector),
];

export const list = (): HTMLElement => query('.VTList');
export const row = (index: number): HTMLElement => query(`[data-row-index="${index}"]`);
export const hasRow = (index: number): boolean =>
  document.querySelector(`[data-row-index="${index}"]`) !== null;
export const renderedRows = (): number[] =>
  queryAll('.VTRow').map((element) => Number(element.dataset['rowIndex']));
export const texts = (selector: string): (string | null)[] =>
  queryAll(selector).map((element) => element.textContent);

/** The last header cell only fills the space above the scrollbar. */
export const headerCells = (): HTMLElement[] => queryAll('.VTHeaderCell').slice(0, -1);
export const headerWidths = (): number[] =>
  headerCells().map((element) => Math.round(element.getBoundingClientRect().width));
export const rowWidths = (index = 0): number[] =>
  [...row(index).children].map((element) => Math.round(element.getBoundingClientRect().width));

/** Whether the row is entirely inside the visible part of the list. */
export const isRowVisible = (index: number): boolean => {
  if (!hasRow(index)) return false;
  const rowRect = row(index).getBoundingClientRect();
  const listRect = list().getBoundingClientRect();
  return rowRect.top >= listRect.top - 1 && rowRect.bottom <= listRect.bottom + 1;
};

/** Scroll events are dispatched before the next frame is painted. */
export const nextFrame = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });

export const scrollList = async (position: { top?: number; left?: number }): Promise<void> => {
  list().scrollTo({ ...position, behavior: 'instant' });
  await nextFrame();
};
