import type { KeyValueObject } from '../types/KeyValueObject';

export function joinUrl(...urlSagments: string[]) {
	const slashRegex = /^\/|\/$/g;
	const sagments = urlSagments.map(sagment => sagment.replace(slashRegex, ''));
	return sagments.join('/');
}

const absoluteUrlRegex = /^([a-zA-Z]+:)?\/\//;

export function resolveUrl(
	baseUrl: string | undefined | null,
	url: string,
	routeParams?: KeyValueObject
) {
	let apiUrl = url;
	if (routeParams) {
		for (const paramKey in routeParams) {
			apiUrl = apiUrl.replaceAll(`{${paramKey}}`, routeParams[paramKey]);
		}
	}
	if (!!baseUrl && !absoluteUrlRegex.test(apiUrl)) {
		apiUrl = joinUrl(baseUrl, apiUrl);
	}
	return apiUrl;
}
