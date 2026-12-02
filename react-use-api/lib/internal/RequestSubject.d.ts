type Subscriber<TData> = {
    onNext: (data: TData) => void;
    onError?: (reason?: any) => void;
};
export declare class RequestSubject<TData> {
    #private;
    private abortController;
    constructor(abortController: AbortController);
    get subscriptions(): number;
    subscribe(onNext: Subscriber<TData>['onNext'], onError?: Subscriber<TData>['onError']): () => void;
    next(data: TData): void;
    error(reason?: any): void;
}
export {};
