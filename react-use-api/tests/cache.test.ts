import { beforeEach, describe, expect, test } from 'bun:test';
import type { AxiosResponse } from 'axios';
import {
	cacheStore,
	clearApiCache,
	writeCache,
} from '../src/internal/cache';

function response(id: number) {
	return { data: id } as AxiosResponse;
}

beforeEach(() => {
	clearApiCache();
});

describe('cache store', () => {
	test('keeps at most 100 entries and evicts the oldest', () => {
		for (let index = 0; index <= 100; index += 1) {
			writeCache(`key-${index}`, response(index));
		}

		expect(cacheStore.size).toBe(100);
		expect(cacheStore.has('key-0')).toBe(false);
		expect(cacheStore.has('key-100')).toBe(true);
	});

	test('re-inserting a key refreshes its eviction order', () => {
		for (let index = 0; index < 100; index += 1) {
			writeCache(`key-${index}`, response(index));
		}

		writeCache('key-0', response(0));
		writeCache('key-100', response(100));

		expect(cacheStore.has('key-1')).toBe(false);
		expect(cacheStore.has('key-0')).toBe(true);
	});

	test('clearApiCache removes one key or everything', () => {
		writeCache('a', response(1));
		writeCache('b', response(2));

		clearApiCache('a');
		expect(cacheStore.has('a')).toBe(false);
		expect(cacheStore.has('b')).toBe(true);

		clearApiCache();
		expect(cacheStore.size).toBe(0);
	});
});
