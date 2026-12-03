// biome-ignore lint/style/useImportType: classic JSX runtime needs React in scope
import * as React from 'react';
import { UseApiContext } from './UseApiContext';
import type { UseApiConfig } from './types/UseApiConfig';

declare interface UseApiProviderProps {
	config: UseApiConfig;
	children: React.ReactNode;
}

export const UseApiProvider: React.FunctionComponent<UseApiProviderProps> = ({
	config,
	children,
}) => {
	return (
		<UseApiContext.Provider value={config}>{children}</UseApiContext.Provider>
	);
};
