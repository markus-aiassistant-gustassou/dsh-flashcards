export interface PushErrorInfo {
  status: number;
  tooLarge: boolean;
  message: string;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

/** Traduz a falha do envio. O 413 nao e falha passageira. */
export function pushErrorInfo(response: unknown, body: unknown): PushErrorInfo {
  const resp = asRecord(response);
  const responseBody = asRecord(body);
  const error = responseBody ? asRecord(responseBody.error) : null;
  const status = resp && typeof resp.status === 'number' ? resp.status : 0;
  const codigo = error && typeof error.code === 'string' ? error.code : '';
  const mensagem = error && typeof error.message === 'string' ? error.message : '';
  return {
    status,
    tooLarge: status === 413 || codigo === 'body-too-large',
    message: mensagem || ('http ' + status),
  };
}
