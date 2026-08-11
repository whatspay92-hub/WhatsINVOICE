import { createId, WhatsAppError } from '@whatsinvoice/shared';

export interface WhatsAppContact {
  phone: string;
  displayName?: string;
  profilePictureUrl?: string;
}

export interface SendTextInput {
  to: string;
  body: string;
  replyToMessageId?: string;
}

export interface SendDocumentInput {
  to: string;
  documentUrl: string;
  filename: string;
  caption?: string;
  mimeType?: string;
}

export interface SendImageInput {
  to: string;
  imageUrl: string;
  caption?: string;
}

export interface InteractiveButton {
  id: string;
  title: string;
}

export interface SendInteractiveInput {
  to: string;
  body: string;
  buttons: InteractiveButton[];
  header?: string;
  footer?: string;
}

export interface SendResult {
  externalMessageId: string;
  status: 'queued' | 'sent' | 'failed';
}

export interface WhatsAppProvider {
  sendText(input: SendTextInput): Promise<SendResult>;
  sendDocument(input: SendDocumentInput): Promise<SendResult>;
  sendImage(input: SendImageInput): Promise<SendResult>;
  sendInteractive(input: SendInteractiveInput): Promise<SendResult>;
  markAsRead(externalMessageId: string): Promise<void>;
  getContact(phone: string): Promise<WhatsAppContact | null>;
}

/** In-memory mock for development and tests. Explicitly not a real WhatsApp gateway. */
export class MockWhatsAppProvider implements WhatsAppProvider {
  readonly sent: Array<Record<string, unknown>> = [];

  async sendText(input: SendTextInput): Promise<SendResult> {
    const id = `mock_wa_${createId()}`;
    this.sent.push({ type: 'text', ...input, id });
    return { externalMessageId: id, status: 'sent' };
  }

  async sendDocument(input: SendDocumentInput): Promise<SendResult> {
    const id = `mock_wa_${createId()}`;
    this.sent.push({ type: 'document', ...input, id });
    return { externalMessageId: id, status: 'sent' };
  }

  async sendImage(input: SendImageInput): Promise<SendResult> {
    const id = `mock_wa_${createId()}`;
    this.sent.push({ type: 'image', ...input, id });
    return { externalMessageId: id, status: 'sent' };
  }

  async sendInteractive(input: SendInteractiveInput): Promise<SendResult> {
    const id = `mock_wa_${createId()}`;
    this.sent.push({ type: 'interactive', ...input, id });
    return { externalMessageId: id, status: 'sent' };
  }

  async markAsRead(_externalMessageId: string): Promise<void> {
    // no-op
  }

  async getContact(phone: string): Promise<WhatsAppContact | null> {
    return { phone, displayName: `Contact ${phone.slice(-4)}` };
  }
}

/**
 * GOWA adapter.
 * Do not invent GOWA endpoints — wire only from official docs.
 */
export class GowaWhatsAppProvider implements WhatsAppProvider {
  constructor(
    private readonly config: {
      baseUrl: string;
      apiKey: string;
    },
  ) {}

  private async request(_path: string, _init?: RequestInit): Promise<never> {
    throw new WhatsAppError(
      'GOWA integration is not wired: real API endpoints are not documented in this repository. Use MockWhatsAppProvider or provide official GOWA docs and map endpoints in GowaWhatsAppProvider.',
      {
        todo: 'Map official GOWA send/message endpoints',
        baseUrl: this.config.baseUrl,
      },
    );
  }

  sendText(_input: SendTextInput) {
    return this.request('/messages/text');
  }
  sendDocument(_input: SendDocumentInput) {
    return this.request('/messages/document');
  }
  sendImage(_input: SendImageInput) {
    return this.request('/messages/image');
  }
  sendInteractive(_input: SendInteractiveInput) {
    return this.request('/messages/interactive');
  }
  async markAsRead(_externalMessageId: string): Promise<void> {
    await this.request('/messages/read');
  }
  async getContact(_phone: string): Promise<WhatsAppContact | null> {
    await this.request('/contacts');
    return null;
  }
}

export class MetaCloudWhatsAppProvider implements WhatsAppProvider {
  constructor(
    private readonly config: {
      baseUrl: string;
      accessToken: string;
      phoneNumberId: string;
    },
  ) {}

  private fail(): never {
    throw new WhatsAppError(
      'Meta Cloud WhatsApp provider not configured. Provide META_* credentials and documented Graph API paths.',
      { phoneNumberId: this.config.phoneNumberId },
    );
  }

  sendText(): Promise<SendResult> {
    return Promise.reject(this.fail());
  }
  sendDocument(): Promise<SendResult> {
    return Promise.reject(this.fail());
  }
  sendImage(): Promise<SendResult> {
    return Promise.reject(this.fail());
  }
  sendInteractive(): Promise<SendResult> {
    return Promise.reject(this.fail());
  }
  markAsRead(): Promise<void> {
    return Promise.reject(this.fail());
  }
  getContact(): Promise<WhatsAppContact | null> {
    return Promise.reject(this.fail());
  }
}

export function createWhatsAppProvider(options: {
  enableGowa: boolean;
  enableMock: boolean;
  gowaBaseUrl?: string;
  gowaApiKey?: string;
}): WhatsAppProvider {
  if (options.enableGowa && options.gowaBaseUrl && options.gowaApiKey) {
    return new GowaWhatsAppProvider({
      baseUrl: options.gowaBaseUrl,
      apiKey: options.gowaApiKey,
    });
  }
  if (options.enableMock !== false) {
    return new MockWhatsAppProvider();
  }
  throw new WhatsAppError('No WhatsApp provider configured');
}
