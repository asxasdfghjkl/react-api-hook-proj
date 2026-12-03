import { ApiHandlingError } from '../ApiError';

/**
 * Runs user supplied handling code and tags any throw as a `handling` failure.
 */
export function callHandler<T>(handler: () => T): T {
	try {
		return handler();
	} catch (error) {
		throw new ApiHandlingError(error);
	}
}
