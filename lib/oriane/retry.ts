export class OrianeHttpError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`Oriane request returned HTTP ${status}`);
    this.status = status;
  }
}

export async function retryOriane<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T> {
  try {
    return await operation(AbortSignal.timeout(17_000));
  } catch (error) {
    if (error instanceof OrianeHttpError && error.status < 500 && ![408, 429].includes(error.status)) throw error;
    return operation(AbortSignal.timeout(17_000));
  }
}
