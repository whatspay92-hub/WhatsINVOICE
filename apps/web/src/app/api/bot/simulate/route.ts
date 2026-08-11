import { z } from 'zod';
import {
  createRequestId,
  toErrorResponse,
  ValidationError,
} from '@whatsinvoice/shared';
import { jsonOk } from '@/lib/api';
import { processInboundMessage } from '@/lib/bot-engine';

const simulateSchema = z.object({
  phone: z.string().min(8),
  text: z.string().optional(),
  buttonId: z.string().optional(),
  mediaBase64: z.string().optional(),
  mediaMimeType: z.string().optional(),
  mediaFilename: z.string().optional(),
});

export async function POST(request: Request) {
  const requestId = createRequestId();

  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_BOT_SIMULATE !== 'true') {
    return Response.json(
      { ok: false, code: 'FORBIDDEN', message: 'Bot simulate disabled in production', requestId },
      { status: 403 },
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = simulateSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError('Invalid simulate payload', parsed.error.flatten());
    }

    let media: { mimeType: string; buffer: Buffer; filename?: string } | undefined;
    if (parsed.data.mediaBase64 && parsed.data.mediaMimeType) {
      media = {
        mimeType: parsed.data.mediaMimeType,
        buffer: Buffer.from(parsed.data.mediaBase64, 'base64'),
        filename: parsed.data.mediaFilename,
      };
    }

    const result = await processInboundMessage({
      phone: parsed.data.phone,
      text: parsed.data.text,
      buttonId: parsed.data.buttonId,
      media,
      externalMessageId: `sim_${requestId}`,
    });

    return jsonOk(result, { requestId });
  } catch (error) {
    const { statusCode, body } = toErrorResponse(error, requestId);
    return Response.json({ ok: false, ...body }, { status: statusCode });
  }
}
