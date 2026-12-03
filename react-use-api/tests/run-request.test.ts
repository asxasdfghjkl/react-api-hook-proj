import {
	afterAll,
	beforeAll,
	beforeEach,
	describe,
	expect,
	test,
} from 'bun:test';
import type { AxiosResponse } from 'axios';
import { ApiHandlingError, ApiResponseFilteredError } from '../src/ApiError';
import { ApiStore } from '../src/ApiStore';
import { getErrorReason } from '../src/ErrorReason';
import { LoadingState } from '../src/LoadingState';
import { makePromise } from '../src/internal/makePromise';
import { runRequest } from '../src/internal/runRequest';

let server: ReturnType<typeof Bun.serve>;
let base = '';
let hits = 0;
let flakyAttempts = 0;

beforeAll(() => {
	server = Bun.serve({
		port: 0,
		async fetch(request) {
			const { pathname } = new URL(request.url);
			hits += 1;

			if (pathname === '/ok') {
				return Response.json({ ok: true });
			}
			if (pathname === '/flaky') {
				flakyAttempts += 1;
				return flakyAttempts < 3
					? new Response('fail', { status: 500 })
					: Response.json({ ok: true });
			}
			if (pathname === '/slow') {
				await new Promise((resolve) => setTimeout(resolve, 120));
				return Response.json({ ok: true });
			}
			return new Response('not found', { status: 404 });
		},
	});
	base = `http://127.0.0.1:${server.port}`;
});

afterAll(() => {
	server.stop(true);
});

beforeEach(() => {
	hits = 0;
	flakyAttempts = 0;
});

type ScopeOptions = {
	store?: ApiStore;
	config?: any;
	params?: any;
	apiParams?: any;
};

function createScope(options: ScopeOptions = {}) {
	const deferred = makePromise<any>();
	const data: any[] = [];
	const states: LoadingState[] = [];
	const store = options.store ?? new ApiStore();

	return {
		store,
		deferred,
		data,
		states,
		scope: {
			apiParams: options.apiParams ?? {},
			params: {
				url: `${base}/ok`,
				initialValue: null,
				...options.params,
			},
			config: options.config ?? {},
			store,
			deferred,
			setData: (value: any) => data.push(value),
			setLoadingState: (value: LoadingState) => states.push(value),
		},
	};
}

describe('runRequest', () => {
	test('resolves with the response data', async () => {
		const { scope, deferred, data, states } = createScope();
		runRequest(scope);

		await expect(deferred.promise).resolves.toEqual({ ok: true });
		expect(data).toEqual([{ ok: true }]);
		expect(states).toEqual([LoadingState.Pending, LoadingState.Loaded]);
		expect(hits).toBe(1);
	});

	test('serves a cache hit without touching the network', async () => {
		const store = new ApiStore();
		store.write(`${base}/ok`, {
			data: { cached: true },
			status: 200,
		} as AxiosResponse);

		const { scope, deferred, states } = createScope({
			store,
			params: { cacheKey: true },
		});
		runRequest(scope);

		await expect(deferred.promise).resolves.toEqual({ cached: true });
		expect(states).toEqual([LoadingState.Loaded]);
		expect(hits).toBe(0);
	});

	test('retries retryable failures up to the budget', async () => {
		const { scope, deferred } = createScope({
			params: { url: `${base}/flaky`, retry: 2 },
		});
		runRequest(scope);

		await expect(deferred.promise).resolves.toEqual({ ok: true });
		expect(flakyAttempts).toBe(3);
	});

	test('waits retryDelay between attempts', async () => {
		const { scope, deferred } = createScope({
			params: { url: `${base}/flaky`, retry: 1, retryDelay: 60 },
		});
		const started = Date.now();
		runRequest(scope);

		await expect(deferred.promise).rejects.toBeDefined();
		expect(Date.now() - started).toBeGreaterThanOrEqual(50);
		expect(flakyAttempts).toBe(2);
	});

	test('fails the request when onResponse filters the response', async () => {
		const seen: any[] = [];
		const { scope, deferred, states } = createScope({
			config: { onResponse: () => false },
			params: {
				onError: (_error: any, _setData: any, info: any) => seen.push(info),
			},
		});
		runRequest(scope);

		await expect(deferred.promise).rejects.toBeInstanceOf(
			ApiResponseFilteredError,
		);
		expect(states).toContain(LoadingState.Error);
		expect(seen[0]).toEqual({ reason: 'filtered', statusCode: 200 });
	});

	test('wraps a throwing onSuccess as a handling failure', async () => {
		const { scope, deferred } = createScope({
			params: {
				onSuccess: () => {
					throw new Error('boom');
				},
			},
		});
		runRequest(scope);

		const error = await deferred.promise.catch((reason: unknown) => reason);
		expect(error).toBeInstanceOf(ApiHandlingError);
		expect(getErrorReason(error)).toEqual({ reason: 'handling' });
	});

	test('cleanup aborts the request and rejects the promise', async () => {
		const { scope, deferred } = createScope({
			params: { url: `${base}/slow` },
		});
		const cleanup = runRequest(scope);
		cleanup();

		await expect(deferred.promise).rejects.toMatchObject({
			name: 'ApiAbortError',
		});
	});

	test('deduplicates concurrent requests sharing a store and key', async () => {
		const store = new ApiStore();
		const first = createScope({ store, params: { parallelKey: true } });
		const second = createScope({ store, params: { parallelKey: true } });

		runRequest(first.scope);
		runRequest(second.scope);

		await expect(first.deferred.promise).resolves.toEqual({ ok: true });
		await expect(second.deferred.promise).resolves.toEqual({ ok: true });
		expect(hits).toBe(1);
	});
});
