import type { KeyValueObject } from '../types/KeyValueObject';

/**
 * Deterministic JSON serialization: object keys are sorted, array order is kept.
 */
export function stableStringify(value: unknown): string {
	if (value === null || typeof value !== 'object') {
		return JSON.stringify(value) ?? 'undefined';
	}
	if (Array.isArray(value)) {
		return `[${value.map(stableStringify).join(',')}]`;
	}
	const record = value as Record<string, unknown>;
	const keys = Object.keys(record).sort();
	return `{${keys
		.map(key => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
		.join(',')}}`;
}

export function hasEntries(value?: KeyValueObject) {
	return !!value && Object.keys(value).length > 0;
}

/**
 * Resolve a `cacheKey` / `parallelKey` option into a concrete key.
 *
 * `true` means "derive from the request": the plain URL for a query-less GET
 * (keeps `clearApiCache('/users/1')` working), otherwise method + URL + query +
 * body so that different payloads never share an entry.
 */
export function resolveKey(
	key: string | boolean | undefined,
	requestUrl: string,
	method: string | undefined,
	query?: KeyValueObject,
	body?: KeyValueObject
): string | null {
	if (typeof key === 'string') {
		return key;
	}
	if (key !== true) {
		return null;
	}

	const httpMethod = (method ?? 'get').toLowerCase();
	const hasQuery = hasEntries(query);
	const hasBody = hasEntries(body);

	if (httpMethod === 'get' && !hasQuery && !hasBody) {
		return requestUrl;
	}

	let resolved = `${httpMethod} ${requestUrl}`;
	if (hasQuery) {
		resolved += `?${stableStringify(query)}`;
	}
	if (hasBody) {
		resolved += ` ${stableStringify(body)}`;
	}
	return resolved;
}
