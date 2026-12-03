import { beforeEach, describe, expect, test } from 'bun:test';
import type { AxiosResponse } from 'axios';
import { ApiStore, clearApiCache, defaultStore } from '../src/ApiStore';

function response(id: number) {
	return { data: id } as AxiosResponse;
}

describe('ApiStore', () => {
	test('keeps at most the limit and evicts the oldest', () => {
		const store = new ApiStore(100);
		for (let index = 0; index <= 100; index += 1) {
			store.write(`key-${index}`, response(index));
		}

		expect(store.size).toBe(100);
		expect(store.has('key-0')).toBe(false);
		expect(store.has('key-100')).toBe(true);
	});

	test('reading refreshes recency', () => {
		const store = new ApiStore(3);
		store.write('a', response(1));
		store.write('b', response(2));
		store.write('c', response(3));

		expect(store.read('a')?.data).toBe(1);
		store.write('d', response(4));

		expect(store.has('a')).toBe(true);
		expect(store.has('b')).toBe(false);
		expect(store.has('d')).toBe(true);
	});

	test('clear removes one key or everything', () => {
		const store = new ApiStore();
		store.write('a', response(1));
		store.write('b', response(2));

		store.clear('a');
		expect(store.has('a')).toBe(false);
		expect(store.has('b')).toBe(true);

		store.clear();
		expect(store.size).toBe(0);
	});

	test('delete reports whether the key existed', () => {
		const store = new ApiStore();
		store.write('a', response(1));

		expect(store.delete('a')).toBe(true);
		expect(store.delete('a')).toBe(false);
	});

	test('keys and size expose the current entries', () => {
		const store = new ApiStore();
		store.write('a', response(1));
		store.write('b', response(2));

		expect(store.keys()).toEqual(['a', 'b']);
		expect(store.size).toBe(2);
	});
});

describe('clearApiCache', () => {
	beforeEach(() => {
		defaultStore.clear();
	});

	test('clears the default store', () => {
		defaultStore.write('a', response(1));

		clearApiCache('a');

		expect(defaultStore.size).toBe(0);
	});
});
