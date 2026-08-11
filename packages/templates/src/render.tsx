import type { InvoiceTemplateId } from '@whatsinvoice/shared';
import type { InvoiceTemplateProps } from './index.js';
import { InvoiceTemplateModern } from './modern.js';
import { InvoiceTemplateClassic } from './classic.js';
import { InvoiceTemplatePremium } from './premium.js';
import { InvoiceTemplateMinimal } from './minimal.js';

const TEMPLATES = {
  MODERN: InvoiceTemplateModern,
  CLASSIC: InvoiceTemplateClassic,
  PREMIUM: InvoiceTemplatePremium,
  MINIMAL: InvoiceTemplateMinimal,
} as const;

export function renderInvoiceTemplate(props: InvoiceTemplateProps) {
  const Component = TEMPLATES[props.templateId] ?? InvoiceTemplateModern;
  return <Component {...props} />;
}

export function getTemplateComponent(id: InvoiceTemplateId) {
  return TEMPLATES[id] ?? InvoiceTemplateModern;
}
