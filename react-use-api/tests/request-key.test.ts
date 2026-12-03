import { describe, expect, test } from 'bun:test';
import { resolveKey, stableStringify } from '../src/utilities/cacheKey';
import { joinUrl, resolveUrl } from '../src/utilities/url';

describe('joinUrl', () => {
	test('joins with exactly one slash', () => {
		expect(joinUrl('https://api.test/', '/users')).toBe(
			'https://api.test/users',
		);
	});
});

describe('resolveUrl', () => {
	test('replaces route params', () => {
		expect(resolveUrl('https://api.test', '/users/{id}', { id: 7 })).toBe(
			'https://api.test/users/7',
		);
	});

	test('leaves absolute urls untouched', () => {
		expect(resolveUrl('https://api.test', 'https://other.test/x')).toBe(
			'https://other.test/x',
		);
	});

	test('keeps relative urls when no baseUrl is configured', () => {
		expect(resolveUrl(undefined, '/users')).toBe('/users');
	});
});

describe('stableStringify', () => {
	test('sorts object keys and keeps array order', () => {
		expect(stableStringify({ b: 2, a: [2, 1] })).toBe('{"a":[2,1],"b":2}');
	});

	test('keeps Date timestamps', () => {
		expect(stableStringify(new Date(0))).toBe('"1970-01-01T00:00:00.000Z"');
		expect(stableStringify({ at: new Date(0) })).not.toBe(
			stableStringify({ at: new Date(1000) }),
		);
	});
});

describe('resolveKey', () => {
	test('explicit strings are used verbatim', () => {
		expect(resolveKey('users', '/users', 'get')).toBe('users');
	});

	test('disabled keys resolve to null', () => {
		expect(resolveKey(false, '/users', 'get')).toBeNull();
		expect(resolveKey(undefined, '/users', 'get')).toBeNull();
	});

	test('a query-less GET keeps the plain url', () => {
		expect(resolveKey(true, '/users/1', undefined)).toBe('/users/1');
		expect(resolveKey(true, '/users', 'get', {})).toBe('/users');
	});

	test('query is part of the key in a stable order', () => {
		expect(resolveKey(true, '/users', 'get', { b: 2, a: 1 })).toBe(
			'get /users?{"a":1,"b":2}',
		);
	});

	test('method and body are part of the key', () => {
		expect(resolveKey(true, '/users', 'post', undefined, { a: 1 })).toBe(
			'post /users {"a":1}',
		);
		expect(resolveKey(true, '/users', 'post', undefined, { a: 2 })).not.toBe(
			resolveKey(true, '/users', 'post', undefined, { a: 1 }),
		);
	});

	test('different Dates do not share a key', () => {
		expect(resolveKey(true, '/events', 'get', { from: new Date(0) })).not.toBe(
			resolveKey(true, '/events', 'get', { from: new Date(1000) }),
		);
	});

	test('unserializable payloads disable the derived key', () => {
		const circular: Record<string, any> = {};
		circular.self = circular;

		expect(resolveKey(true, '/x', 'get', circular)).toBeNull();
		expect(
			resolveKey(true, '/x', 'post', undefined, new FormData()),
		).toBeNull();
	});
});
