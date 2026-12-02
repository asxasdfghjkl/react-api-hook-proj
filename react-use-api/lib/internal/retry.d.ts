import { ErrorInfo, RetryOn } from '../ErrorReason';
/**
 * @param attempt number of retries already used for the current request
 * @param retry   maximum number of retries configured for the hook
 */
export declare function shouldRetry(attempt: number, retry: number, info: ErrorInfo, error: unknown, retryOn: RetryOn): boolean;
