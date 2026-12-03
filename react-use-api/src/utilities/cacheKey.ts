function isPlainObject(value: object) {
	const prototype = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null;
}

function isKeyable(value: unknown) {
	if (value === null || typeof value !== 'object') {
		return typeof value !== 'function';
	}
	return value instanceof Date || Array.isArray(value) || isPlainObject(value);
}

function hasValue(value: unknown) {
	if (value === null || value === undefined) return false;
	if (typeof value === 'string') return value.length > 0;
	if (isPlainObject(value)) return Object.keys(value).length > 0;
	if (Array.isArray(value)) return value.length > 0;
	return true;
}

/**
 * Deterministic JSON serialization: object keys are sorted, array order is kept.
 * `Date` values keep their timestamp instead of collapsing to `{}`.
 */
export function stableStringify(value: unknown): string {
	if (value === null || typeof value !== 'object') {
		return JSON.stringify(value) ?? 'undefined';
	}
	if (value instanceof Date) {
		return JSON.stringify(value.toISOString());
	}
	if (Array.isArray(value)) {
		return `[${value.map(stableStringify).join(',')}]`;
	}
	if (!isPlainObject(value)) {
		try {
			const json = JSON.stringify(value);
			if (json !== undefined) return json;
		} catch {
			// Fall through to String() for values JSON cannot serialize.
		}
		return String(value);
	}
	const record = value as Record<string, unknown>;
	const keys = Object.keys(record).sort();
	return `{${keys
		.map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
		.join(',')}}`;
}

export function hasEntries(value?: Record<string, any>) {
	return !!value && Object.keys(value).length > 0;
}

/**
 * Resolve a `cacheKey` / `parallelKey` option into a concrete key.
 *
 * `true` means "derive from the request": the plain URL for a query-less GET
 * (keeps `clearApiCache('/users/1')` working), otherwise method + URL + query +
 * body so that different payloads never share an entry.
 *
 * Returns `null` when the payload cannot be serialized deterministically
 * (circular objects, FormData, Blob, ...). The request then skips caching and
 * deduplication instead of risking a wrong hit.
 */
export function resolveKey(
	key: string | boolean | undefined,
	requestUrl: string,
	method: string | undefined,
	query?: Record<string, any>,
	body?: unknown,
): string | null {
	if (typeof key === 'string') {
		return key;
	}
	if (key !== true) {
		return null;
	}

	const httpMethod = (method ?? 'get').toLowerCase();
	const hasQuery = hasValue(query);
	const hasBody = hasValue(body);

	if (query !== undefined && query !== null && !isKeyable(query)) {
		return null;
	}
	if (body !== undefined && body !== null && !isKeyable(body)) {
		return null;
	}

	if (httpMethod === 'get' && !hasQuery && !hasBody) {
		return requestUrl;
	}

	try {
		let resolved = `${httpMethod} ${requestUrl}`;
		if (hasQuery) {
			resolved += `?${stableStringify(query)}`;
		}
		if (hasBody) {
			resolved += ` ${stableStringify(body)}`;
		}
		return resolved;
	} catch {
		return null;
	}
}
