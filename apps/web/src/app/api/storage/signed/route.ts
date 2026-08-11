import { createRequestId, toErrorResponse, NotFoundError } from '@whatsinvoice/shared';
import { getLocalStorageProvider } from '@/lib/providers';

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    const url = new URL(request.url);
    const key = url.searchParams.get('key');
    const expires = url.searchParams.get('expires');
    const method = url.searchParams.get('method') ?? 'GET';
    const sig = url.searchParams.get('sig');

    if (!key || !expires || !sig) {
      throw new NotFoundError('Signed URL parameters');
    }

    const storage = getLocalStorageProvider();
    if (!storage) {
      throw new NotFoundError('Local storage provider');
    }

    const valid = storage.verifySignedUrl({ key, expires, method, sig });
    if (!valid) {
      throw new NotFoundError('Invalid or expired signature');
    }

    const buffer = await storage.download(key);
    const mimeType = key.endsWith('.pdf')
      ? 'application/pdf'
      : key.endsWith('.png')
        ? 'image/png'
        : 'application/octet-stream';

    return new Response(new Uint8Array(buffer), {
      headers: {
        'Content-Type': mimeType,
        'Cache-Control': 'private, max-age=300',
        'X-Request-Id': requestId,
      },
    });
  } catch (error) {
    const { statusCode, body } = toErrorResponse(error, requestId);
    return Response.json({ ok: false, ...body }, { status: statusCode });
  }
}
