/**
 * Runs user supplied handling code and tags any throw as a `handling` failure.
 */
export declare function callHandler<T>(handler: () => T): T;
