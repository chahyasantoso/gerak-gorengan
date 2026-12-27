// The pages that can lie over another one, by their address.
export const HOME = "/";
export const BUNGKUS_PAGE = "/bungkus"; // the story's own panel
export const ORDERS_PAGE = "/pesanan";
export const ORDERS_GROUND = "#c9f20a"; // its color, also before the page itself is there
export const orderPage = (id) => `/p/${id}`;
export const orderIn = (path) => /^\/p\/([2-9A-Z]{16})$/.exec(path)?.[1] ?? null;

// Whether the page at this address comes in a sheet (sheets.js).
export const isSheet = (path) => path === ORDERS_PAGE || orderIn(path) !== null;
