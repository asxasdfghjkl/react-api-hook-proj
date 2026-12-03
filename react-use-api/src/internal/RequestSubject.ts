type Subscriber<TData> = {
	onNext: (data: TData) => void;
	onError?: (reason?: any) => void;
};

export class RequestSubject<TData> {
	#subscriptions: Subscriber<TData>[] = [];

	constructor(private abortController: AbortController) {}

	get subscriptions() {
		return this.#subscriptions.length;
	}

	subscribe(
		onNext: Subscriber<TData>['onNext'],
		onError?: Subscriber<TData>['onError'],
	) {
		const subscriber: Subscriber<TData> = { onNext, onError };
		this.#subscriptions.push(subscriber);
		let active = true;

		return () => {
			if (!active) return;
			active = false;

			const index = this.#subscriptions.indexOf(subscriber);
			if (index === -1) return;
			this.#subscriptions.splice(index, 1);

			if (this.#subscriptions.length === 0) {
				this.abortController.abort();
			}
		};
	}

	next(data: TData) {
		for (const sub of [...this.#subscriptions]) {
			try {
				sub.onNext(data);
			} catch (ex) {
				this.#notifyError(sub, ex);
			}
		}
	}

	error(reason?: any) {
		for (const sub of [...this.#subscriptions]) {
			this.#notifyError(sub, reason);
		}
	}

	#notifyError(sub: Subscriber<TData>, reason?: any) {
		if (!sub.onError) return;
		try {
			sub.onError(reason);
		} catch {
			// A failing subscriber must not break delivery to the others.
		}
	}
}
