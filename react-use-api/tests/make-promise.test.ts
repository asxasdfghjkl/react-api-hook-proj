import { describe, expect, test } from 'bun:test';
import { makePromise } from '../src/internal/makePromise';

describe('makePromise', () => {
	test('resolves once', async () => {
		const deferred = makePromise<number>();

		deferred.resolve(1);
		deferred.resolve(2);

		expect(await deferred.promise).toBe(1);
		expect(deferred.settled).toBe(true);
	});

	test('ignores settle calls after a rejection', async () => {
		const deferred = makePromise<number>();

		deferred.reject(new Error('failed'));
		deferred.resolve(1);

		await expect(deferred.promise).rejects.toThrow('failed');
		expect(deferred.settled).toBe(true);
	});

	test('reports unsettled state', () => {
		const deferred = makePromise<void>();
		expect(deferred.settled).toBe(false);
		deferred.resolve();
		expect(deferred.settled).toBe(true);
	});
});
