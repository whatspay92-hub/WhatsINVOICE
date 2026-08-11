import {
  ConversationState,
  InvoiceTemplateId,
  normalizePhone,
  parseAmountInput,
  ValidationError,
} from '@whatsinvoice/shared';

export type BotCommand = 'menu' | 'aide' | 'help' | 'annuler' | 'retour' | 'bonjour' | 'unknown';

export interface BotIncomingMessage {
  phone: string;
  text?: string;
  media?: {
    mimeType: string;
    buffer: Buffer;
    filename?: string;
  };
  buttonId?: string;
}

export interface BotReply {
  type: 'text' | 'interactive' | 'document';
  body: string;
  buttons?: Array<{ id: string; title: string }>;
  documentUrl?: string;
  filename?: string;
}

export interface ConversationContext {
  companyName?: string;
  tradeName?: string;
  rccm?: string;
  nationalId?: string;
  taxId?: string;
  address?: string;
  city?: string;
  country?: string;
  phone?: string;
  email?: string;
  website?: string;
  logoAssetId?: string;
  stampAssetId?: string;
  signatureAssetId?: string;
  templateId?: InvoiceTemplateId;
  draftCustomer?: string;
  draftDescription?: string;
  draftAmountCents?: number;
  draftCurrency?: string;
  [key: string]: unknown;
}

export interface TransitionResult {
  nextState: ConversationState;
  context: ConversationContext;
  replies: BotReply[];
  sideEffects: Array<
    | { type: 'create_organization' }
    | { type: 'save_asset'; assetType: 'LOGO' | 'STAMP' | 'SIGNATURE' }
    | { type: 'activate_subscription' }
    | { type: 'set_template'; templateId: InvoiceTemplateId }
    | { type: 'create_invoice' }
    | { type: 'none' }
  >;
}

const ONBOARDING_FLOW: Array<{ state: ConversationState; field: keyof ConversationContext; prompt: string }> = [
  { state: 'WAITING_COMPANY_NAME', field: 'companyName', prompt: 'Quel est le *nom légal* de votre entreprise ?' },
  { state: 'WAITING_TRADE_NAME', field: 'tradeName', prompt: 'Quel est le *nom commercial* ?' },
  { state: 'WAITING_RCCM', field: 'rccm', prompt: 'Quel est votre *RCCM* ?' },
  { state: 'WAITING_NATIONAL_ID', field: 'nationalId', prompt: 'Quel est votre *ID National* ?' },
  { state: 'WAITING_NIF', field: 'taxId', prompt: 'Quel est votre *NIF* ?' },
  { state: 'WAITING_ADDRESS', field: 'address', prompt: 'Quelle est l’*adresse* de l’entreprise ?' },
  { state: 'WAITING_CITY', field: 'city', prompt: 'Quelle est la *ville* ?' },
  { state: 'WAITING_COUNTRY', field: 'country', prompt: 'Quel est le *pays* (code, ex: CD, NG, KE) ?' },
  { state: 'WAITING_PHONE', field: 'phone', prompt: 'Quel est le *téléphone* professionnel ?' },
  { state: 'WAITING_EMAIL', field: 'email', prompt: 'Quel est l’*email* professionnel ?' },
  { state: 'WAITING_WEBSITE', field: 'website', prompt: 'Quel est le *site web* ? (ou tapez *skip*)' },
];

function detectCommand(text?: string): BotCommand {
  if (!text) return 'unknown';
  const t = text.trim().toLowerCase();
  if (['menu', '0'].includes(t)) return 'menu';
  if (['aide', 'help', '?'].includes(t)) return 'aide';
  if (['annuler', 'cancel'].includes(t)) return 'annuler';
  if (['retour', 'back'].includes(t)) return 'retour';
  if (['bonjour', 'bonsoir', 'salut', 'hello', 'hi'].includes(t)) return 'bonjour';
  return 'unknown';
}

function mainMenu(): BotReply {
  return {
    type: 'interactive',
    body: 'Menu WhatsInvoice\n\n1. Créer une facture\n2. Mes factures\n3. Mes paiements\n4. Mon entreprise\n5. Aide\n\nRépondez avec un numéro.',
    buttons: [
      { id: 'menu_1', title: 'Créer facture' },
      { id: 'menu_5', title: 'Aide' },
      { id: 'menu_cancel', title: 'Annuler' },
    ],
  };
}

function helpReply(): BotReply {
  return {
    type: 'text',
    body: 'Aide WhatsInvoice\n\n• Tapez *menu* pour le menu\n• *retour* pour l’étape précédente\n• *annuler* pour abandonner\n• *aide* pour ce message\n\nJe ne demande jamais votre PIN Mobile Money.',
  };
}

function unclear(): BotReply {
  return {
    type: 'text',
    body: 'Je n’ai pas compris. Choisissez une option.\nTapez *menu* ou *aide*.',
  };
}

export class ConversationStateMachine {
  transition(input: {
    state: ConversationState;
    context: ConversationContext;
    message: BotIncomingMessage;
  }): TransitionResult {
    const { state, message } = input;
    let context = { ...input.context };
    const cmd = detectCommand(message.text);
    const text = message.text?.trim() ?? '';

    // Global commands
    if (cmd === 'aide' || cmd === 'help') {
      return { nextState: state, context, replies: [helpReply()], sideEffects: [{ type: 'none' }] };
    }

    if (cmd === 'annuler') {
      if (state.startsWith('WAITING_') && state !== 'WAITING_SUBSCRIPTION' && state !== 'WAITING_TEMPLATE') {
        // cancel invoice flow back to ready if we were creating
        if (
          [
            'WAITING_CUSTOMER',
            'WAITING_DESCRIPTION',
            'WAITING_AMOUNT',
            'WAITING_CURRENCY',
            'WAITING_CONFIRMATION',
            'CREATING_INVOICE',
          ].includes(state)
        ) {
          return {
            nextState: 'READY',
            context: {},
            replies: [{ type: 'text', body: 'Création de facture annulée.' }, mainMenu()],
            sideEffects: [{ type: 'none' }],
          };
        }
      }
      return {
        nextState: state === 'READY' ? 'READY' : state,
        context,
        replies: [{ type: 'text', body: 'OK. Tapez *menu* pour continuer.' }],
        sideEffects: [{ type: 'none' }],
      };
    }

    if (cmd === 'menu' && (state === 'READY' || state === 'PAYMENT_RECEIVED')) {
      return { nextState: 'READY', context, replies: [mainMenu()], sideEffects: [{ type: 'none' }] };
    }

    if (cmd === 'bonjour' && (state === 'NEW' || state === 'READY')) {
      if (state === 'READY') {
        return {
          nextState: 'READY',
          context,
          replies: [{ type: 'text', body: 'Bonjour 👋' }, mainMenu()],
          sideEffects: [{ type: 'none' }],
        };
      }
    }

    // NEW → start onboarding
    if (state === 'NEW' || state === 'ONBOARDING') {
      return {
        nextState: 'WAITING_COMPANY_NAME',
        context,
        replies: [
          {
            type: 'text',
            body: 'Bienvenue sur WhatsInvoice 👋\nNous allons configurer votre entreprise.\n\nQuel est le *nom légal* de votre entreprise ?\n\n_(retour / annuler / aide)_',
          },
        ],
        sideEffects: [{ type: 'create_organization' }],
      };
    }

    // Onboarding field collection
    const stepIndex = ONBOARDING_FLOW.findIndex((s) => s.state === state);
    if (stepIndex >= 0) {
      if (cmd === 'retour') {
        if (stepIndex === 0) {
          return {
            nextState: 'NEW',
            context: {},
            replies: [{ type: 'text', body: 'Onboarding réinitialisé. Envoyez un message pour recommencer.' }],
            sideEffects: [{ type: 'none' }],
          };
        }
        const prev = ONBOARDING_FLOW[stepIndex - 1]!;
        return {
          nextState: prev.state,
          context,
          replies: [{ type: 'text', body: prev.prompt }],
          sideEffects: [{ type: 'none' }],
        };
      }

      const step = ONBOARDING_FLOW[stepIndex]!;
      if (!text) {
        return {
          nextState: state,
          context,
          replies: [{ type: 'text', body: `Merci de répondre. ${step.prompt}` }],
          sideEffects: [{ type: 'none' }],
        };
      }

      try {
        if (step.field === 'phone') {
          context.phone = normalizePhone(text);
        } else if (step.field === 'email') {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
            throw new ValidationError('Email invalide');
          }
          context.email = text;
        } else if (step.field === 'website') {
          context.website = text.toLowerCase() === 'skip' ? undefined : text;
        } else if (step.field === 'country') {
          context.country = text.toUpperCase().slice(0, 2);
        } else {
          (context as Record<string, unknown>)[step.field] = text;
        }
      } catch {
        return {
          nextState: state,
          context,
          replies: [{ type: 'text', body: `Valeur invalide. ${step.prompt}` }],
          sideEffects: [{ type: 'none' }],
        };
      }

      if (stepIndex < ONBOARDING_FLOW.length - 1) {
        const next = ONBOARDING_FLOW[stepIndex + 1]!;
        return {
          nextState: next.state,
          context,
          replies: [{ type: 'text', body: next.prompt }],
          sideEffects: [{ type: 'none' }],
        };
      }

      return {
        nextState: 'WAITING_LOGO',
        context,
        replies: [
          {
            type: 'text',
            body: 'Parfait. Envoyez maintenant le *logo* de votre entreprise (PNG/JPG/WebP).',
          },
        ],
        sideEffects: [{ type: 'none' }],
      };
    }

    if (state === 'WAITING_LOGO' || state === 'WAITING_STAMP' || state === 'WAITING_SIGNATURE') {
      if (!message.media) {
        const label =
          state === 'WAITING_LOGO' ? 'logo' : state === 'WAITING_STAMP' ? 'cachet PNG' : 'signature PNG';
        return {
          nextState: state,
          context,
          replies: [{ type: 'text', body: `Veuillez envoyer une image pour le ${label}.` }],
          sideEffects: [{ type: 'none' }],
        };
      }

      const assetType =
        state === 'WAITING_LOGO' ? 'LOGO' : state === 'WAITING_STAMP' ? 'STAMP' : 'SIGNATURE';
      const nextState: ConversationState =
        state === 'WAITING_LOGO'
          ? 'WAITING_STAMP'
          : state === 'WAITING_STAMP'
            ? 'WAITING_SIGNATURE'
            : 'WAITING_SUBSCRIPTION';

      const nextPrompt =
        nextState === 'WAITING_STAMP'
          ? 'Logo reçu ✅\nEnvoyez votre *cachet* au format PNG.'
          : nextState === 'WAITING_SIGNATURE'
            ? 'Cachet reçu ✅\nEnvoyez votre *signature* au format PNG.'
            : 'Signature reçue ✅\n\nVotre entreprise est prête.\nActivez votre abonnement WhatsInvoice à *1 USD/mois*.';

      const replies: BotReply[] =
        nextState === 'WAITING_SUBSCRIPTION'
          ? [
              {
                type: 'interactive',
                body: nextPrompt,
                buttons: [{ id: 'activate_subscription', title: 'ACTIVER MON ABONNEMENT' }],
              },
            ]
          : [{ type: 'text', body: nextPrompt }];

      return {
        nextState,
        context,
        replies,
        sideEffects: [{ type: 'save_asset', assetType }],
      };
    }

    if (state === 'WAITING_SUBSCRIPTION') {
      const activate =
        message.buttonId === 'activate_subscription' ||
        text.toLowerCase().includes('activer') ||
        text === '1';
      if (!activate) {
        return {
          nextState: state,
          context,
          replies: [
            {
              type: 'interactive',
              body: 'Activez votre abonnement pour continuer.',
              buttons: [{ id: 'activate_subscription', title: 'ACTIVER MON ABONNEMENT' }],
            },
          ],
          sideEffects: [{ type: 'none' }],
        };
      }
      return {
        nextState: 'WAITING_TEMPLATE',
        context,
        replies: [
          {
            type: 'text',
            body:
              'Abonnement en cours d’activation…\n\nChoisissez un modèle de facture :\n\n1️⃣ MODÈLE MODERNE\n2️⃣ MODÈLE CLASSIQUE\n3️⃣ MODÈLE PREMIUM\n4️⃣ MODÈLE MINIMAL\n\nRépondez par 1, 2, 3 ou 4.',
          },
        ],
        sideEffects: [{ type: 'activate_subscription' }],
      };
    }

    if (state === 'WAITING_TEMPLATE') {
      const map: Record<string, InvoiceTemplateId> = {
        '1': 'MODERN',
        '2': 'CLASSIC',
        '3': 'PREMIUM',
        '4': 'MINIMAL',
      };
      const templateId = map[text];
      if (!templateId) {
        return {
          nextState: state,
          context,
          replies: [{ type: 'text', body: 'Choisissez 1, 2, 3 ou 4.' }],
          sideEffects: [{ type: 'none' }],
        };
      }
      context.templateId = templateId;
      return {
        nextState: 'READY',
        context,
        replies: [
          {
            type: 'text',
            body: `Modèle *${templateId}* enregistré ✅\nVotre compte est prêt.`,
          },
          mainMenu(),
        ],
        sideEffects: [{ type: 'set_template', templateId }],
      };
    }

    // READY menu
    if (state === 'READY') {
      const choice = message.buttonId?.replace('menu_', '') ?? text;
      if (choice === '1') {
        return {
          nextState: 'WAITING_CUSTOMER',
          context: {},
          replies: [{ type: 'text', body: 'Quel est le nom du client ?' }],
          sideEffects: [{ type: 'none' }],
        };
      }
      if (choice === '2') {
        return {
          nextState: 'READY',
          context,
          replies: [{ type: 'text', body: 'Vos factures sont visibles dans l’espace admin. (Liste envoyée prochainement.)' }, mainMenu()],
          sideEffects: [{ type: 'none' }],
        };
      }
      if (choice === '3') {
        return {
          nextState: 'READY',
          context,
          replies: [{ type: 'text', body: 'Vos paiements récents seront listés ici.' }, mainMenu()],
          sideEffects: [{ type: 'none' }],
        };
      }
      if (choice === '4') {
        return {
          nextState: 'READY',
          context,
          replies: [
            {
              type: 'text',
              body: `Entreprise: ${context.companyName ?? '—'}\nEmail: ${context.email ?? '—'}\nModèle: ${context.templateId ?? '—'}`,
            },
            mainMenu(),
          ],
          sideEffects: [{ type: 'none' }],
        };
      }
      if (choice === '5') {
        return { nextState: 'READY', context, replies: [helpReply(), mainMenu()], sideEffects: [{ type: 'none' }] };
      }
      return { nextState: 'READY', context, replies: [unclear(), mainMenu()], sideEffects: [{ type: 'none' }] };
    }

    // Invoice creation flow
    if (state === 'WAITING_CUSTOMER') {
      if (cmd === 'retour') {
        return { nextState: 'READY', context: {}, replies: [mainMenu()], sideEffects: [{ type: 'none' }] };
      }
      if (!text) {
        return {
          nextState: state,
          context,
          replies: [{ type: 'text', body: 'Quel est le nom du client ?' }],
          sideEffects: [{ type: 'none' }],
        };
      }
      context.draftCustomer = text;
      return {
        nextState: 'WAITING_DESCRIPTION',
        context,
        replies: [{ type: 'text', body: 'Que facturez-vous ?' }],
        sideEffects: [{ type: 'none' }],
      };
    }

    if (state === 'WAITING_DESCRIPTION') {
      if (cmd === 'retour') {
        return {
          nextState: 'WAITING_CUSTOMER',
          context,
          replies: [{ type: 'text', body: 'Quel est le nom du client ?' }],
          sideEffects: [{ type: 'none' }],
        };
      }
      context.draftDescription = text;
      return {
        nextState: 'WAITING_AMOUNT',
        context,
        replies: [{ type: 'text', body: 'Quel est le montant ? (ex: 850 USD)' }],
        sideEffects: [{ type: 'none' }],
      };
    }

    if (state === 'WAITING_AMOUNT') {
      if (cmd === 'retour') {
        return {
          nextState: 'WAITING_DESCRIPTION',
          context,
          replies: [{ type: 'text', body: 'Que facturez-vous ?' }],
          sideEffects: [{ type: 'none' }],
        };
      }
      try {
        const parsed = parseAmountInput(text);
        context.draftAmountCents = parsed.amountCents;
        context.draftCurrency = parsed.currency ?? 'USD';
        return {
          nextState: 'WAITING_CONFIRMATION',
          context,
          replies: [
            {
              type: 'interactive',
              body: `FACTURE\n\n${context.draftCustomer}\n${context.draftDescription}\n\n${(parsed.amountCents / 100).toFixed(2)} ${context.draftCurrency}`,
              buttons: [
                { id: 'confirm_invoice', title: 'CONFIRMER' },
                { id: 'edit_invoice', title: 'MODIFIER' },
                { id: 'cancel_invoice', title: 'ANNULER' },
              ],
            },
          ],
          sideEffects: [{ type: 'none' }],
        };
      } catch {
        return {
          nextState: state,
          context,
          replies: [{ type: 'text', body: 'Montant invalide. Exemple: 850 USD' }],
          sideEffects: [{ type: 'none' }],
        };
      }
    }

    if (state === 'WAITING_CONFIRMATION') {
      if (message.buttonId === 'cancel_invoice' || text.toLowerCase() === 'annuler') {
        return {
          nextState: 'READY',
          context: {},
          replies: [{ type: 'text', body: 'Facture annulée.' }, mainMenu()],
          sideEffects: [{ type: 'none' }],
        };
      }
      if (message.buttonId === 'edit_invoice' || text.toLowerCase() === 'modifier') {
        return {
          nextState: 'WAITING_CUSTOMER',
          context: {},
          replies: [{ type: 'text', body: 'Quel est le nom du client ?' }],
          sideEffects: [{ type: 'none' }],
        };
      }
      if (message.buttonId === 'confirm_invoice' || text.toLowerCase() === 'confirmer') {
        return {
          nextState: 'GENERATING_INVOICE',
          context,
          replies: [{ type: 'text', body: 'Génération de la facture PDF…' }],
          sideEffects: [{ type: 'create_invoice' }],
        };
      }
      return { nextState: state, context, replies: [unclear()], sideEffects: [{ type: 'none' }] };
    }

    if (state === 'GENERATING_INVOICE' || state === 'SENDING_INVOICE') {
      return {
        nextState: 'READY',
        context: {},
        replies: [{ type: 'text', body: 'Facture envoyée ✅' }, mainMenu()],
        sideEffects: [{ type: 'none' }],
      };
    }

    if (state === 'ERROR') {
      return {
        nextState: 'READY',
        context,
        replies: [{ type: 'text', body: 'Une erreur est survenue. Retour au menu.' }, mainMenu()],
        sideEffects: [{ type: 'none' }],
      };
    }

    return {
      nextState: state,
      context,
      replies: [unclear()],
      sideEffects: [{ type: 'none' }],
    };
  }
}
