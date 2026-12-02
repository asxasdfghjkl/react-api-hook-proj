export type Deferred<T> = {
    promise: Promise<T>;
    readonly settled: boolean;
    resolve: (value: T) => void;
    reject: (reason?: any) => void;
};
export declare function makePromise<T>(): Deferred<T>;
