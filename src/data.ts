import type { IndexedCollection, TableData } from './types';

const isArray = <T>(data: TableData<T>): data is readonly T[] => Array.isArray(data);

export const getSize = <T>(data: TableData<T>): number => (isArray(data) ? data.length : data.size);

export const getRow = <T>(data: TableData<T>, index: number): T =>
  (isArray(data) ? data[index] : (data as IndexedCollection<T>).get(index)) as T;

/** Reads a field of a plain object or of an Immutable `Map` or `Record`. */
export const getCellValue = ({
  rowData,
  dataKey,
}: {
  rowData: any;
  dataKey: string | undefined;
}): any => {
  if (rowData == null || dataKey === undefined) return undefined;
  return typeof rowData.toJS === 'function' ? rowData.get(dataKey) : rowData[dataKey];
};
