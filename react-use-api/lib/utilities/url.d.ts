import { KeyValueObject } from '../types/KeyValueObject';
export declare function joinUrl(...urlSagments: string[]): string;
export declare function resolveUrl(baseUrl: string | undefined | null, url: string, routeParams?: KeyValueObject): string;
