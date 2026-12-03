import { describe, expect, test } from 'bun:test';
import { RequestSubject } from '../src/internal/RequestSubject';

describe('RequestSubject', () => {
	test('delivers to every subscriber', () => {
		const subject = new RequestSubject<number>(new AbortController());
		const seen: number[] = [];
		subject.subscribe((value) => seen.push(value));
		subject.subscribe((value) => seen.push(value * 10));

		subject.next(2);

		expect(seen).toEqual([2, 20]);
	});

	test('aborts only when the last subscriber leaves', () => {
		const controller = new AbortController();
		const subject = new RequestSubject<number>(controller);

		const first = subject.subscribe(() => {});
		const second = subject.subscribe(() => {});

		first();
		expect(controller.signal.aborted).toBe(false);
		expect(subject.subscriptions).toBe(1);

		second();
		expect(controller.signal.aborted).toBe(true);
	});

	test('double unsubscribe does not remove another subscriber', () => {
		const controller = new AbortController();
		const subject = new RequestSubject<number>(controller);
		const seen: number[] = [];

		const first = subject.subscribe((value) => seen.push(value));
		subject.subscribe((value) => seen.push(value * 10));

		first();
		first();

		subject.next(1);

		expect(seen).toEqual([10]);
		expect(subject.subscriptions).toBe(1);
	});

	test('a throwing subscriber is isolated and reported', () => {
		const subject = new RequestSubject<number>(new AbortController());
		const errors: unknown[] = [];
		let received = 0;

		subject.subscribe(
			() => {
				throw new Error('boom');
			},
			(error) => errors.push(error),
		);
		subject.subscribe(() => {
			received += 1;
		});

		subject.next(1);

		expect(received).toBe(1);
		expect(errors.length).toBe(1);
	});

	test('a throwing error handler does not break the loop', () => {
		const subject = new RequestSubject<number>(new AbortController());
		let received = 0;

		subject.subscribe(
			() => {},
			() => {
				throw new Error('handler boom');
			},
		);
		subject.subscribe(
			() => {},
			() => {
				received += 1;
			},
		);

		subject.error(new Error('request failed'));

		expect(received).toBe(1);
	});
});
