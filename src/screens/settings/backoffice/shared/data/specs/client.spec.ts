import { BackofficeError, errorKind, postWebhook, REQUEST_TIMEOUT_MS } from '../client';

const answer = (status: number, body: string) =>
  ({ ok: status < 400, status, text: async () => body }) as Response;

const failure = async (promise: Promise<unknown>): Promise<BackofficeError> => {
  const error = await promise.catch(caught => caught);
  expect(error).toBeInstanceOf(BackofficeError);
  return error as BackofficeError;
};

describe('postWebhook', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });
  afterEach(() => jest.useRealTimers());

  it('posts with the app token and without undefined fields', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(answer(200, '{"success":true,"items":[]}'));
    await postWebhook('csat-atendimento', 'tok', { action: 'list', status: undefined, note: '' });
    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toMatch(/\/webhook\/csat-atendimento$/);
    expect(init.method).toBe('POST');
    expect(init.headers.api_access_token).toBe('tok');
    expect(JSON.parse(init.body)).toEqual({ action: 'list', note: '' });
  });

  it.each([
    [403, '{"success":false,"error":"module_disabled"}', 'module_disabled', 'module_off'],
    [403, '{"error":{"code":"forbidden_account"}}', 'forbidden_account', 'no_access'],
    [401, '{"error":"invalid_token"}', 'invalid_token', 'session'],
    [500, '<html>', 'http_500', 'generic'],
    [200, '', 'empty_response', 'generic'],
    [200, '{"success":false,"error":"risk_not_found"}', 'risk_not_found', 'generic'],
  ])('status %i with body %s becomes %s', async (status, body, code, kind) => {
    (global.fetch as jest.Mock).mockResolvedValue(answer(status, body));
    const error = await failure(postWebhook('r', 't', {}));
    expect(error).toMatchObject({ status, code });
    expect(errorKind(error)).toBe(kind);
  });

  it('reports a lost connection', async () => {
    (global.fetch as jest.Mock).mockRejectedValue(new TypeError('Network request failed'));
    const error = await failure(postWebhook('r', 't', {}));
    expect(error).toMatchObject({ status: 0, code: 'network' });
    expect(errorKind(error)).toBe('offline');
  });

  it('gives up after 30 seconds, without trying again', async () => {
    jest.useFakeTimers();
    (global.fetch as jest.Mock).mockImplementation(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(new Error('Aborted')));
        }),
    );
    const pending = failure(postWebhook('r', 't', {}));
    jest.advanceTimersByTime(REQUEST_TIMEOUT_MS);
    expect(await pending).toMatchObject({ status: 0, code: 'timeout' });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
});
