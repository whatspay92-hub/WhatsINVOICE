import { NextResponse } from 'next/server';
import { createRequestId, toErrorResponse } from '@whatsinvoice/shared';

export function jsonOk<T>(data: T, init?: ResponseInit & { requestId?: string }): NextResponse {
  const requestId = init?.requestId ?? createRequestId();
  return NextResponse.json({ ok: true, data, requestId }, { status: 200, ...init });
}

export function jsonError(
  error: unknown,
  requestId?: string,
): NextResponse {
  const id = requestId ?? createRequestId();
  const { statusCode, body } = toErrorResponse(error, id);
  return NextResponse.json({ ok: false, ...body }, { status: statusCode });
}

export function withRequestId(handler: (requestId: string, request: Request) => Promise<NextResponse>): (
  request: Request,
) => Promise<NextResponse> {
  return async (request: Request) => {
    const requestId = request.headers.get('x-request-id') ?? createRequestId();
    try {
      return await handler(requestId, request);
    } catch (error) {
      return jsonError(error, requestId);
    }
  };
}
