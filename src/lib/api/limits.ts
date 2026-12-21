/** Maximum number of cells accepted per execution request. */
export const MAX_CELLS = 200;
/** Maximum characters in a single cell. */
export const MAX_CELL_CHARS = 100_000;
/** Maximum characters across all cells of one request. */
export const MAX_TOTAL_CHARS = 500_000;
/** Maximum raw request body size in characters. */
export const MAX_BODY_CHARS = 700_000;
/** Header the client must send; it forces a CORS preflight for cross-origin callers. */
export const CLIENT_HEADER = "x-cellrun-request";
