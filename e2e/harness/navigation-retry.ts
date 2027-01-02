const TRANSIENT_NAVIGATION_ERRORS = [
  "Attempted to use detached Frame",
  "Execution context was destroyed",
  "Cannot find context with specified id",
];

export function isTransientNavigationError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return TRANSIENT_NAVIGATION_ERRORS.some((fragment) => message.includes(fragment));
}

export async function retryAfterNavigation<T>(
  operation: () => Promise<T>,
  options: { timeout?: number; interval?: number } = {},
): Promise<T> {
  const timeout = options.timeout ?? 10_000;
  const interval = options.interval ?? 50;
  const deadline = Date.now() + timeout;

  for (;;) {
    try {
      return await operation();
    } catch (error) {
      if (!isTransientNavigationError(error) || Date.now() >= deadline) throw error;
      await new Promise((resolve) => setTimeout(resolve, interval));
    }
  }
}
