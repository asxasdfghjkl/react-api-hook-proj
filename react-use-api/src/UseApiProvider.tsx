import * as React from 'react';
import { defaultStore } from './ApiStore';
import type { ApiStore } from './ApiStore';
import { UseApiContext } from './UseApiContext';
import type { UseApiConfig } from './types/UseApiConfig';

const EMPTY_CONFIG: UseApiConfig = {};

declare interface UseApiProviderProps {
	config?: UseApiConfig;
	store?: ApiStore;
	children: React.ReactNode;
}

export const UseApiProvider: React.FunctionComponent<UseApiProviderProps> = ({
	config,
	store,
	children,
}) => {
	const value = React.useMemo(
		() => ({
			config: config ?? EMPTY_CONFIG,
			store: store ?? defaultStore,
		}),
		[config, store],
	);

	return (
		<UseApiContext.Provider value={value}>{children}</UseApiContext.Provider>
	);
};
