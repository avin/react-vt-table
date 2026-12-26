export interface Request {
  id: number;
  time: number;
  method: string;
  path: string;
  status: number;
  /** Milliseconds. */
  duration: number;
}

/** Small seeded generator: the demo shows the same log on every visit. */
const createRandom = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
  return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
};

const routes: [method: string, path: string, duration: number][] = [
  ['GET', '/api/products?page={n}', 40],
  ['GET', '/api/products/{n}', 18],
  ['GET', '/api/products/{n}/reviews', 65],
  ['GET', '/api/search?q=lamp&offset={n}', 210],
  ['POST', '/api/cart/items', 35],
  ['DELETE', '/api/cart/items/{n}', 24],
  ['POST', '/api/orders', 340],
  ['GET', '/api/orders/{n}', 30],
  ['PATCH', '/api/users/{n}', 55],
  ['POST', '/api/session', 120],
  ['GET', '/static/app.{n}.js', 6],
  ['GET', '/healthz', 2],
];

export const createLog = (seed = 1) => {
  const random = createRandom(seed);
  let id = 0;
  let time = Date.UTC(2026, 11, 1);

  return (): Request => {
    const [method, path, usual] = routes[Math.floor(random() * routes.length)]!;
    const luck = random();
    const status =
      luck > 0.992 ? 503 : luck > 0.985 ? 500 : luck > 0.96 ? 404 : luck > 0.945 ? 401 : 200;
    id += 1;
    time += Math.floor(random() * 1700);
    return {
      id,
      time,
      method,
      path: path.replace('{n}', String(Math.floor(random() * 9000) + 100)),
      status: status === 200 && method === 'POST' ? 201 : status,
      // Long tail, as in real services.
      duration: Math.ceil(usual * (0.5 + random()) * (random() > 0.97 ? 8 : 1)),
    };
  };
};

export const createRequests = (count: number, seed?: number): Request[] =>
  Array.from({ length: count }, createLog(seed));

const timeFormat = new Intl.DateTimeFormat('en-GB', { timeStyle: 'medium', timeZone: 'UTC' });
export const formatTime = (time: number): string => timeFormat.format(time);
