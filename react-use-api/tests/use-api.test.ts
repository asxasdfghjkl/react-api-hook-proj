import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	test,
} from 'bun:test';
import { Window } from 'happy-dom';

// Only install the DOM pieces React needs. Replacing global fetch/Response
// would interfere with the real Bun.serve used by the request tests.
const happyWindow = new Window();
const globals = globalThis as any;
globals.window = happyWindow;
globals.document = happyWindow.document;
globals.navigator = happyWindow.navigator;
globals.HTMLElement = happyWindow.HTMLElement;
globals.Node = happyWindow.Node;
globals.MutationObserver = happyWindow.MutationObserver;
globals.getComputedStyle = happyWindow.getComputedStyle.bind(happyWindow);
globals.requestAnimationFrame =
	happyWindow.requestAnimationFrame.bind(happyWindow);
globals.cancelAnimationFrame =
	happyWindow.cancelAnimationFrame.bind(happyWindow);
globals.IS_REACT_ACT_ENVIRONMENT = true;

import React from 'react';
import { ApiStore } from '../src/ApiStore';
import { LoadingState } from '../src/LoadingState';
import { useApi } from '../src/useApi';
import { useApiCache } from '../src/useApiCache';
import { UseApiProvider } from '../src/UseApiProvider';

const { render, cleanup, act } = await import('@testing-library/react');

let server: ReturnType<typeof Bun.serve>;
let base = '';

beforeAll(() => {
	server = Bun.serve({
		port: 0,
		async fetch(request) {
			const { pathname } = new URL(request.url);
			if (pathname === '/ok') {
				return Response.json({ ok: true });
			}
			if (pathname === '/slow') {
				await new Promise((resolve) => setTimeout(resolve, 150));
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

afterEach(() => {
	cleanup();
});

describe('useApi', () => {
	test('works without a provider using the default store', async () => {
		let api: any;

		function Harness() {
			api = useApi({ url: `${base}/ok`, initialValue: null });
			return React.createElement('span', null, LoadingState[api[1]]);
		}

		render(React.createElement(Harness));

		let promise!: Promise<any>;
		act(() => {
			promise = api[2]();
		});
		await act(async () => {
			await promise;
		});

		expect(api[0]).toEqual({ ok: true });
		expect(api[1]).toBe(LoadingState.Loaded);
	});

	test('writes responses to the provider store', async () => {
		const store = new ApiStore();
		let api: any;

		function Harness() {
			api = useApi({
				url: `${base}/ok`,
				initialValue: null,
				cacheKey: true,
			});
			return null;
		}

		render(
			React.createElement(
				UseApiProvider,
				{ store },
				React.createElement(Harness),
			),
		);

		let promise!: Promise<any>;
		act(() => {
			promise = api[2]();
		});
		await act(async () => {
			await promise;
		});

		expect(store.has(`${base}/ok`)).toBe(true);
	});

	test('useApiCache reads and clears the provider cache', async () => {
		const store = new ApiStore();
		let cache: any;

		function Harness() {
			cache = useApiCache();
			return null;
		}

		render(
			React.createElement(
				UseApiProvider,
				{ store },
				React.createElement(Harness),
			),
		);

		store.write('a', { data: 1 } as any);
		expect(cache.size).toBe(1);
		expect(cache.getData('a')).toBe(1);

		await act(async () => {
			cache.clear();
		});

		expect(cache.size).toBe(0);
	});

	test('unmount rejects an in-flight trigger promise', async () => {
		let api: any;

		function Harness() {
			api = useApi({ url: `${base}/slow`, initialValue: null });
			return null;
		}

		const view = render(React.createElement(Harness));
		let promise: Promise<any> = Promise.resolve();

		await act(async () => {
			promise = api[2]();
		});

		view.unmount();

		await expect(promise).rejects.toMatchObject({ name: 'ApiAbortError' });
	});
});
