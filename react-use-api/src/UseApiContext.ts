import React from 'react';
import { defaultStore } from './ApiStore';
import type { ApiStore } from './ApiStore';
import type { UseApiConfig } from './types/UseApiConfig';

export type UseApiContextValue = {
	config: UseApiConfig;
	store: ApiStore;
};

export const UseApiContext = React.createContext<UseApiContextValue>({
	config: {},
	store: defaultStore,
});
