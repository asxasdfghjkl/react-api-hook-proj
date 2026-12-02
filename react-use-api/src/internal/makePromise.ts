export type Deferred<T> = {
	promise: Promise<T>;
	readonly settled: boolean;
	resolve: (value: T) => void;
	reject: (reason?: any) => void;
};

export function makePromise<T>(): Deferred<T> {
	let settleResolve!: (value: T) => void;
	let settleReject!: (reason?: any) => void;
	let settled = false;

	const promise = new Promise<T>((resolve, reject) => {
		settleResolve = resolve;
		settleReject = reject;
	});

	return {
		promise,
		get settled() {
			return settled;
		},
		resolve(value) {
			if (settled) return;
			settled = true;
			settleResolve(value);
		},
		reject(reason) {
			if (settled) return;
			settled = true;
			settleReject(reason);
		},
	};
}
