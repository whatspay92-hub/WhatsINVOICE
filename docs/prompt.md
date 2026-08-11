Oui. Je te conseille de donner à Cursor **un seul master prompt très structuré**, puis de le laisser travailler par phases. Il faut surtout lui interdire d'inventer les API GOWA/SimplyPaye et lui demander de créer des adapters remplaçables.

Voici le prompt que tu peux coller directement dans **Cursor Agent**.

```text
# MASTER PROMPT — WHATSINVOICE

Tu es un Staff/Principal Software Engineer spécialisé en SaaS, fintech, WhatsApp automation, TypeScript, Next.js, PostgreSQL, Drizzle ORM, Neon, React et architecture distribuée.

Ta mission est de construire une application SaaS fintech complète appelée :

# WhatsInvoice

WhatsInvoice est un service africain de facturation qui permet à une entreprise de créer, personnaliser et envoyer des factures entièrement depuis WhatsApp, puis de recevoir les paiements de ses clients.

IMPORTANT :
- Ne construis pas un simple prototype visuel.
- Construis une architecture production-ready.
- Le code doit être réellement exécutable.
- Ne simule pas silencieusement les APIs externes.
- Ne mets jamais de secrets en dur.
- Ne stocke jamais de PIN Mobile Money.
- Ne fais jamais confiance aux données provenant de WhatsApp ou des webhooks.
- Tout doit être validé côté serveur.
- Toute opération sensible doit être auditable.
- Toutes les opérations financières doivent être idempotentes.
- Toute donnée multi-tenant doit être isolée par organization_id.
- Le système doit pouvoir remplacer GOWA et SimplyPaye plus tard sans réécrire le cœur de l'application.

==================================================
1. STACK TECHNIQUE
==================================================

Utiliser :

- TypeScript
- Next.js App Router
- React
- Tailwind CSS
- shadcn/ui
- Lucide React
- PostgreSQL via Neon
- Drizzle ORM
- Zod
- React Hook Form
- pnpm
- Docker
- Vitest
- Playwright
- ESLint
- Prettier

Architecture recommandée :

Monorepo pnpm :

apps/
  web/
  api/
  worker/

packages/
  db/
  auth/
  whatsapp/
  payments/
  storage/
  invoices/
  templates/
  logger/
  shared/
  config/

Si une architecture plus simple est techniquement préférable au début, garder néanmoins les modules séparés afin de pouvoir extraire les workers plus tard.

==================================================
2. PRINCIPES D'ARCHITECTURE
==================================================

Construire une architecture modulaire.

Le cœur métier NE DOIT PAS dépendre directement de GOWA.

Créer :

interface WhatsAppProvider {
  sendText(...)
  sendDocument(...)
  sendImage(...)
  sendInteractive(...)
  markAsRead(...)
  getContact(...)
}

Implémentations :

GowaWhatsAppProvider
MetaCloudWhatsAppProvider

Même principe pour les paiements :

interface PaymentProvider {
  createPayment(...)
  getPaymentStatus(...)
  verifyWebhook(...)
  refundPayment(...)
}

Implémentation :

SimplyPayeProvider

Prévoir plus tard :

MtnProvider
AirtelProvider
OrangeProvider
MpesaProvider

Même principe pour le stockage :

interface StorageProvider {
  upload(...)
  download(...)
  delete(...)
  getSignedUrl(...)
}

Implémentation initiale :

NeonStorageProvider

Mais ne suppose PAS une API Neon Storage non documentée.
Si les APIs exactes de Neon Storage ne sont pas disponibles dans le projet/documentation fournie, créer une abstraction S3-compatible et isoler l'implémentation.

==================================================
3. PRODUIT
==================================================

Le parcours principal est :

ENTREPRENEUR
    ↓
WhatsApp
    ↓
WhatsInvoice Bot
    ↓
Onboarding entreprise
    ↓
Abonnement mensuel 1 USD
    ↓
SimplyPaye Mobile Money Push
    ↓
Choix d'un modèle de facture
    ↓
Création de facture
    ↓
PDF personnalisé
    ↓
Envoi au client WhatsApp
    ↓
Lien de paiement
    ↓
Paiement client
    ↓
Webhook
    ↓
Facture PAYÉE
    ↓
Notification WhatsApp à l'entreprise

Tout le parcours de l'entrepreneur doit fonctionner depuis WhatsApp.

==================================================
4. ONBOARDING INITIAL
==================================================

Lorsqu'un nouveau numéro WhatsApp contacte WhatsInvoice :

Vérifier s'il existe déjà.

Si non :

Créer un utilisateur/contact provisoire.

Lancer une machine d'état d'onboarding.

Étapes :

1. Nom légal de l'entreprise
2. Nom commercial
3. RCCM
4. ID National
5. NIF
6. Adresse
7. Ville
8. Pays
9. Téléphone
10. Email
11. Site web optionnel
12. Logo
13. Cachet PNG
14. Signature PNG

Ne jamais demander toutes les informations dans un seul message.

Chaque étape doit avoir :
- état
- validation
- retry
- possibilité de revenir en arrière
- possibilité d'annuler
- persistance en DB

Exemple :

COLLECT_COMPANY_NAME
COLLECT_TRADE_NAME
COLLECT_RCCM
COLLECT_NATIONAL_ID
COLLECT_TAX_ID
COLLECT_ADDRESS
COLLECT_CITY
COLLECT_COUNTRY
COLLECT_PHONE
COLLECT_EMAIL
COLLECT_LOGO
COLLECT_STAMP
COLLECT_SIGNATURE
WAITING_SUBSCRIPTION
SELECT_TEMPLATE
READY

==================================================
5. FICHIERS
==================================================

Les utilisateurs peuvent envoyer :

- logo PNG/JPG/WebP
- cachet PNG
- signature PNG

Valider :
- MIME réel
- extension
- taille
- dimensions
- fichier réellement image

Ne jamais faire confiance uniquement au Content-Type envoyé.

Créer :

assets
storage_objects

Un asset doit contenir :

id
organization_id
type
storage_key
mime_type
size
checksum
metadata
created_at
deleted_at

Types :

LOGO
STAMP
SIGNATURE
INVOICE_PDF
OTHER

Les fichiers doivent être privés.

Utiliser des URLs signées et temporaires.

==================================================
6. CHARTE GRAPHIQUE AUTOMATIQUE
==================================================

Après réception du logo :

Analyser automatiquement les couleurs dominantes.

Créer :

organization_branding

avec :

primary_color
secondary_color
accent_color
text_color
background_color
logo_asset_id
stamp_asset_id
signature_asset_id

Toujours prévoir des fallbacks accessibles.

Vérifier le contraste.

Le logo de l'entreprise doit personnaliser les modèles de factures.

==================================================
7. ABONNEMENT À 1 USD
==================================================

Après l'onboarding :

Le bot affiche :

"Votre entreprise est prête.
Activez votre abonnement WhatsInvoice à 1 USD/mois."

Bouton :

ACTIVER MON ABONNEMENT

Déclencher SimplyPaye via PaymentProvider.

Le paiement doit utiliser Mobile Money Push si l'API SimplyPaye le permet.

IMPORTANT :

- ne jamais demander le PIN Mobile Money au bot
- ne jamais stocker le PIN
- ne jamais loguer le PIN
- ne jamais mettre les credentials SimplyPaye côté frontend
- vérifier la signature des webhooks
- utiliser idempotency keys
- empêcher les doubles activations

Créer :

subscriptions
subscription_events
payment_transactions
payment_events

Statuts abonnement :

PENDING
ACTIVE
PAST_DUE
EXPIRED
CANCELLED
SUSPENDED

Statuts paiement :

PENDING
PROCESSING
SUCCESS
FAILED
CANCELLED
EXPIRED
REFUNDED

Le montant doit être configurable.

DEFAULT :

1 USD / mois

Ne jamais hardcoder définitivement le montant dans le code métier.

==================================================
8. SIMPLYPAYE
==================================================

IMPORTANT :

Tu ne dois PAS inventer les endpoints SimplyPaye.

Créer un adapter :

SimplyPayeProvider

Toutes les URLs, credentials, headers et comportements spécifiques doivent venir de variables d'environnement ou de documentation réellement disponible.

Créer :

.env.example

avec par exemple :

SIMPLYPAYE_BASE_URL=
SIMPLYPAYE_API_KEY=
SIMPLYPAYE_SECRET=
SIMPLYPAYE_WEBHOOK_SECRET=
SIMPLYPAYE_MERCHANT_ID=

Si les credentials ou la documentation ne sont pas disponibles :

- créer l'interface
- créer un mock provider explicitement nommé MockPaymentProvider
- ne jamais prétendre que le paiement réel fonctionne
- documenter précisément ce qui manque
- permettre de remplacer MockPaymentProvider par SimplyPayeProvider sans modifier le domaine

==================================================
9. LES 4 MODÈLES DE FACTURE
==================================================

Créer quatre templates professionnels :

1. MODERN
2. CLASSIC
3. PREMIUM
4. MINIMAL

Chaque template doit être un composant React indépendant.

Exemple :

InvoiceTemplateModern
InvoiceTemplateClassic
InvoiceTemplatePremium
InvoiceTemplateMinimal

Chaque template reçoit :

Invoice
Organization
Customer
Branding
InvoiceItems

Le modèle sélectionné est stocké dans :

organization_settings.invoice_template_id

Lors de l'onboarding :

générer une preview personnalisée pour les quatre modèles avec :
- logo de l'entreprise
- couleurs de l'entreprise
- nom de l'entreprise
- données fictives

Le bot présente :

1️⃣ MODÈLE MODERNE
2️⃣ MODÈLE CLASSIQUE
3️⃣ MODÈLE PREMIUM
4️⃣ MODÈLE MINIMAL

L'entreprise répond par exemple :

2

Enregistrer le modèle.

==================================================
10. CRÉATION DE FACTURE VIA WHATSAPP
==================================================

Une fois READY :

Menu :

1. Créer une facture
2. Mes factures
3. Mes paiements
4. Mon entreprise
5. Aide

Créer une facture :

ASK_CUSTOMER
ASK_DESCRIPTION
ASK_AMOUNT
ASK_CURRENCY
PREVIEW_INVOICE
CONFIRM_INVOICE
GENERATE_INVOICE
SEND_INVOICE

Exemple :

Bot :
"Quel est le nom du client ?"

User :
"AFRIK Solutions"

Bot :
"Que facturez-vous ?"

User :
"Développement site web"

Bot :
"Quel est le montant ?"

User :
"850 USD"

Bot :

FACTURE

AFRIK Solutions
Développement site web

850 USD

[CONFIRMER]
[MODIFIER]
[ANNULER]

==================================================
11. FACTURES
==================================================

Tables :

invoices
invoice_items
invoice_documents

Invoice :

id
organization_id
customer_id
invoice_number
status
currency
subtotal
tax_amount
discount_amount
total_amount
due_date
notes
template_id
issued_at
paid_at
created_at
updated_at

Statuts :

DRAFT
PENDING
SENT
VIEWED
PARTIALLY_PAID
PAID
OVERDUE
CANCELLED

Les numéros de facture doivent être uniques par organisation.

Créer un système robuste de génération :

INV-2026-000001

Ne jamais générer les numéros uniquement avec un compteur frontend.

==================================================
12. PDF
==================================================

Créer un service :

InvoicePdfService

Pipeline :

Invoice
↓
Template
↓
Branding
↓
PDF
↓
Storage

Le PDF doit contenir selon le modèle :

- logo
- entreprise
- RCCM
- ID National
- NIF
- adresse
- téléphone
- email
- client
- numéro facture
- date
- lignes
- quantités
- prix
- taxes si présentes
- total
- conditions
- signature
- cachet

Prévoir une vraie génération PDF côté serveur.

Le PDF final doit être stocké dans Storage.

==================================================
13. CLIENTS
==================================================

Créer :

customers

Champs :

id
organization_id
name
phone
email
address
city
country
notes
created_at
updated_at
deleted_at

Normaliser les téléphones au format E.164.

Un client ne doit pas être dupliqué inutilement.

Prévoir un mécanisme de matching par téléphone.

==================================================
14. ENVOI AU CLIENT
==================================================

Après confirmation :

Générer :

payment_link

Exemple conceptuel :

https://pay.whatsinvoice.com/i/<public-token>

Le token public ne doit jamais exposer l'ID interne de la facture si cela présente un risque.

Le client reçoit sur WhatsApp :

"Vous avez reçu une facture de AFRIK Solutions."

Puis :

Facture #INV-2026-000001
850 USD

[PAYER 850 USD]

Envoyer le PDF en document si le provider le permet.

==================================================
15. PAGE DE PAIEMENT
==================================================

Créer une page publique :

/pay/[token]

Design premium fintech.

Afficher :

logo entreprise
nom entreprise
numéro facture
description
montant
devise

Méthodes :

Mobile Money
Carte si disponible

Le paiement doit passer par PaymentProvider.

Ne jamais gérer directement le PIN Mobile Money.

==================================================
16. WEBHOOKS PAIEMENTS
==================================================

Créer :

POST /api/webhooks/payments/simplypaye

Pipeline :

receive
↓
verify signature
↓
validate payload
↓
check event id
↓
idempotency
↓
persist event
↓
update payment
↓
update invoice
↓
update subscription si nécessaire
↓
send WhatsApp notification
↓
audit log

Une même notification ne doit jamais être traitée deux fois.

==================================================
17. NOTIFICATION APRÈS PAIEMENT
==================================================

Quand facture PAYÉE :

WhatsApp :

"✅ Paiement reçu

Facture #INV-2026-000001

850 USD — PAYÉ

Client :
AFRIK Solutions"

Le statut DB doit être cohérent avec le paiement.

==================================================
18. DASHBOARD ADMIN
==================================================

Créer un dashboard premium avec :

- sidebar
- topbar
- recherche globale
- notifications
- dark/light mode
- responsive
- desktop-first
- mobile responsive

Navigation :

Dashboard
Conversations
Clients
Entreprises
Factures
Paiements
Abonnements
WhatsApp
Templates
Globe
Logs
Monitoring
Webhooks
Storage
Audit
Settings

==================================================
19. DASHBOARD OVERVIEW
==================================================

Afficher :

Entreprises totales
Entreprises actives
Clients
Factures
Factures payées
Factures impayées
Volume facturé
Volume payé
MRR
Abonnements actifs
Abonnements expirés
Paiements échoués

Graphiques :

Revenue
Invoices
Subscriptions
Payments
New organizations

Périodes :

24h
7 jours
30 jours
90 jours
12 mois

==================================================
20. CONVERSATIONS
==================================================

Créer un inbox admin.

Liste :

phone
contact
organization
last message
timestamp
status

Vue conversation :

messages
images
documents
events
invoice references
payment references

Filtres :

active
closed
error
onboarding
invoice
payment

Recherche par :

phone
company
invoice
customer

==================================================
21. SUPPRESSION CONVERSATION
==================================================

Implémenter :

soft delete

deleted_at
deleted_by

Puis une suppression définitive réservée au Super Admin.

Toute suppression doit produire un audit log.

Ne jamais supprimer silencieusement.

==================================================
22. PROFILS CLIENTS
==================================================

Page :

/admin/clients

Afficher :

phone
country
first_seen
last_seen
company
invoices
payments
status

Permettre export :

JSON
CSV
Base64

IMPORTANT :

Base64 est un encodage, PAS un chiffrement.

Ne jamais présenter Base64 comme une méthode de sécurité.

Protéger les exports sensibles par permissions.

==================================================
23. LOCALISATION / GLOBE
==================================================

Créer une page :

/admin/globe

Utiliser React + une librairie de globe 3D appropriée, par exemple react-globe.gl / Three.js si compatible avec le projet.

Objectif :

Globe terrestre 3D premium.

- rotation automatique
- continents/pays en pointillés
- points lumineux
- nombre de clients par pays
- hover
- click
- zoom
- statistiques

Afficher uniquement les données de localisation réellement disponibles.

DISTINGUER :

phone_country
country_inferred
user_shared_location
GPS

Ne jamais prétendre connaître une position GPS précise simplement à partir d'un numéro WhatsApp.

Prévoir :

locations
location_events

avec :

country
country_code
latitude
longitude
source
accuracy
consent
created_at

==================================================
24. LOGS LIVE
==================================================

Créer :

/admin/logs

Utiliser structured logging.

Format :

timestamp
level
service
event
request_id
organization_id
user_id
duration_ms
metadata

Niveaux :

DEBUG
INFO
WARN
ERROR
FATAL

Services :

API
BOT
WHATSAPP
PAYMENT
PDF
DATABASE
STORAGE
WEBHOOK
AUTH
WORKER

Dashboard :

- live stream
- recherche
- filtres
- détail log
- correlation ID
- stack trace pour erreurs

Ne jamais afficher :

passwords
tokens
API keys
PIN
secrets
authorization headers
payment credentials

Créer un sanitizer global.

==================================================
25. MONITORING
==================================================

Créer :

/admin/monitoring

Afficher :

API status
Database status
Storage status
WhatsApp status
Payment provider status
Worker status
Webhook status

Metrics :

request count
latency
error rate
queue size
failed jobs
webhook failures
PDF generation time
WhatsApp delivery rate
payment success rate

==================================================
26. WEBHOOK CENTER
==================================================

Créer :

/admin/webhooks

Afficher :

event_id
provider
event_type
status
attempts
created_at
processed_at
last_error

Permettre :

retry
inspect payload
mark resolved

Les payloads sensibles doivent être masqués.

==================================================
27. ABONNEMENTS
==================================================

Créer :

/admin/subscriptions

Afficher :

organization
plan
amount
currency
status
started_at
next_billing_at
last_payment
failed_attempts

Actions :

view
suspend
reactivate
cancel

Métriques :

MRR
churn
renewal rate
failed payments
active subscriptions

==================================================
28. AUDIT LOG
==================================================

Créer :

audit_logs

Champs :

id
actor_type
actor_id
organization_id
action
resource_type
resource_id
ip
user_agent
metadata
created_at

Actions importantes :

LOGIN
LOGOUT
CREATE_INVOICE
DELETE_CONVERSATION
DELETE_CLIENT
CHANGE_TEMPLATE
ACTIVATE_SUBSCRIPTION
CANCEL_SUBSCRIPTION
MANUAL_PAYMENT_ACTION
ADMIN_IMPERSONATION
EXPORT_DATA
CHANGE_SETTINGS

==================================================
29. RBAC
==================================================

Créer :

roles
permissions
role_permissions
user_roles

Rôles :

SUPER_ADMIN
ADMIN
SUPPORT
ANALYST
READ_ONLY

Exemple :

SUPER_ADMIN :
tout

ADMIN :
presque tout sauf certaines opérations critiques

SUPPORT :
conversations + clients

ANALYST :
analytics + lecture

READ_ONLY :
lecture uniquement

==================================================
30. IMPERSONATION SUPPORT
==================================================

Créer une fonctionnalité :

"Voir le compte"

Permettre au Support/Admin autorisé de visualiser le compte d'une entreprise.

IMPORTANT :

- ne jamais connaître le mot de passe du client
- créer une session d'impersonation temporaire
- bannière visible :
  "SUPPORT MODE"
- journaliser :
  admin
  target organization
  start
  end
  actions

==================================================
31. RETRY / REPLAY
==================================================

Pour les événements échoués :

- webhook retry
- message retry
- PDF retry
- notification retry

Créer un système de jobs.

Prévoir :

attempts
max_attempts
backoff
last_error
next_retry_at

Les jobs doivent être idempotents.

==================================================
32. BASE DE DONNÉES
==================================================

Créer un schéma Drizzle complet.

Tables minimales :

users
admin_users
roles
permissions
role_permissions
user_roles

organizations
organization_settings
organization_branding

whatsapp_accounts
whatsapp_contacts
conversations
conversation_messages
conversation_events

customers

assets
storage_objects

invoice_templates
invoices
invoice_items
invoice_documents

payment_links
payments
payment_events

subscriptions
subscription_events

webhook_events
system_logs
audit_logs

locations
location_events

notifications

api_keys

Ajouter :

created_at
updated_at
deleted_at

quand pertinent.

Toutes les relations doivent être correctement définies dans Drizzle.

Ajouter indexes sur :

organization_id
phone
status
created_at
invoice_number
payment status
subscription status
webhook event id

Ajouter contraintes d'unicité appropriées.

==================================================
33. MULTI-TENANCY
==================================================

C'est obligatoire.

Toutes les données métier doivent être liées à :

organization_id

Aucune requête ne doit pouvoir récupérer accidentellement les données d'une autre organisation.

Créer des helpers :

getOrganizationContext()
requireOrganizationAccess()
requireRole()
requirePermission()

Ne jamais faire confiance à un organization_id envoyé par le frontend.

Le backend doit dériver l'organisation de la session authentifiée.

==================================================
34. AUTHENTIFICATION ADMIN
==================================================

Créer une authentification sécurisée.

Prévoir :

email/password
session management
2FA architecture-ready
password hashing
rate limiting
account lockout
session revocation

Ne jamais stocker les mots de passe en clair.

==================================================
35. API
==================================================

Créer une API propre.

Routes conceptuelles :

/api/auth/*
/api/admin/*
/api/conversations/*
/api/customers/*
/api/organizations/*
/api/invoices/*
/api/payments/*
/api/subscriptions/*
/api/webhooks/gowa
/api/webhooks/simplypaye
/api/templates/*
/api/logs/*
/api/monitoring/*

Valider toutes les entrées avec Zod.

Retourner des erreurs structurées :

{
  code,
  message,
  requestId,
  details
}

Ne jamais retourner les stack traces en production.

==================================================
36. GOWA
==================================================

Créer :

GowaWhatsAppProvider

IMPORTANT :

NE PAS INVENTER les endpoints GOWA.

Lire la documentation fournie dans le projet si elle existe.

Si elle n'existe pas :

- créer l'interface
- créer la configuration
- créer MockWhatsAppProvider
- documenter exactement les endpoints à connecter
- ne pas prétendre avoir une intégration réelle

Créer webhook :

POST /api/webhooks/gowa

Le traitement doit être idempotent.

Stocker :

external_message_id
external_chat_id
phone
message_type
payload sanitized
received_at

==================================================
37. MACHINE D'ÉTAT DU BOT
==================================================

Créer un véritable ConversationStateMachine.

Exemple :

NEW
ONBOARDING
WAITING_COMPANY_NAME
WAITING_RCCM
WAITING_NATIONAL_ID
WAITING_NIF
WAITING_ADDRESS
WAITING_CITY
WAITING_COUNTRY
WAITING_EMAIL
WAITING_LOGO
WAITING_STAMP
WAITING_SIGNATURE
WAITING_SUBSCRIPTION
WAITING_TEMPLATE
READY
CREATING_INVOICE
WAITING_CUSTOMER
WAITING_DESCRIPTION
WAITING_AMOUNT
WAITING_CURRENCY
WAITING_CONFIRMATION
GENERATING_INVOICE
SENDING_INVOICE
WAITING_PAYMENT
PAYMENT_RECEIVED
ERROR

Les transitions doivent être explicites.

Ne pas coder la logique comme un énorme switch incontrôlable.

==================================================
38. UX DU BOT
==================================================

Le bot doit être simple et naturel.

Toujours proposer :

ANNULER
RETOUR
AIDE

Si utilisateur tape :

menu
bonjour
help
aide
annuler

gérer intelligemment.

Si le bot ne comprend pas :

ne jamais planter.

Répondre :

"Je n'ai pas compris. Choisissez une option."

==================================================
39. DESIGN DASHBOARD
==================================================

Style :

premium African fintech SaaS.

Palette :

white
dark navy
emerald green
soft gray

Beaucoup d'espace.

Cards modernes.

Border radius modéré.

Animations subtiles.

Pas de design surchargé.

Utiliser shadcn/ui.

Créer :

Sidebar
Topbar
Breadcrumbs
Command palette
Data tables
Charts
Modals
Drawers
Toasts
Skeletons
Empty states
Error states

==================================================
40. ACCESSIBILITÉ
==================================================

Respecter :

WCAG raisonnable
keyboard navigation
focus states
aria labels
contrast
reduced motion

==================================================
41. PERFORMANCE
==================================================

Ne pas charger inutilement Three.js sur toutes les pages.

Le globe doit être lazy-loaded.

Les graphiques doivent être optimisés.

Les conversations longues doivent être virtualisées si nécessaire.

Les PDFs doivent être générés dans un worker.

Les tâches lourdes ne doivent pas bloquer les requêtes HTTP.

==================================================
42. JOBS / WORKERS
==================================================

Créer un système de jobs pour :

generate_pdf
send_whatsapp
process_payment_webhook
send_payment_notification
cleanup_assets
subscription_renewal
retry_failed_webhook

Utiliser une architecture permettant plus tard d'utiliser Redis/BullMQ si nécessaire.

Ne pas rendre le cœur métier dépendant d'une queue particulière.

==================================================
43. OBSERVABILITÉ
==================================================

Chaque requête doit avoir :

request_id

Chaque workflow important :

correlation_id

Exemple :

invoice.created
invoice.pdf.generated
invoice.sent
payment.created
payment.succeeded

permettant de suivre toute la chaîne.

==================================================
44. ERREURS
==================================================

Créer des erreurs typées :

ValidationError
AuthenticationError
AuthorizationError
NotFoundError
PaymentError
WhatsAppError
StorageError
InvoiceGenerationError
WebhookError

Centraliser la gestion des erreurs.

==================================================
45. TESTS
==================================================

Créer des tests unitaires pour :

invoice calculations
invoice numbering
subscription status
payment status transitions
conversation state transitions
phone normalization
webhook signature verification
idempotency
permissions
tenant isolation

Tests d'intégration :

create invoice
generate PDF
payment webhook
subscription activation
WhatsApp onboarding

Tests E2E Playwright :

admin login
dashboard
conversation
invoice creation
payment page
subscription page

==================================================
46. SEED DATA
==================================================

Créer un seed dev :

3 organisations
10 clients
20 factures
10 paiements
3 abonnements
100 messages
plusieurs logs
plusieurs pays

Créer des données réalistes mais fictives.

Ne jamais utiliser de vraies données personnelles.

==================================================
47. ENVIRONMENT
==================================================

Créer :

.env.example
.env.local.example

Variables conceptuelles :

DATABASE_URL=

NEXTAUTH_SECRET=

GOWA_BASE_URL=
GOWA_API_KEY=
GOWA_WEBHOOK_SECRET=

SIMPLYPAYE_BASE_URL=
SIMPLYPAYE_API_KEY=
SIMPLYPAYE_SECRET=
SIMPLYPAYE_WEBHOOK_SECRET=

STORAGE_ENDPOINT=
STORAGE_BUCKET=
STORAGE_ACCESS_KEY=
STORAGE_SECRET_KEY=

APP_URL=
PAYMENT_URL=

LOG_LEVEL=

==================================================
48. DOCKER
==================================================

Créer Dockerfile production.

Créer docker-compose.dev.yml si nécessaire pour les services locaux.

Le projet doit pouvoir être lancé avec une documentation claire.

==================================================
49. README
==================================================

Créer un README extrêmement clair :

Architecture
Installation
Environment variables
Database
Drizzle
Migrations
Seed
Development
Testing
GOWA setup
SimplyPaye setup
Storage setup
Deployment
Security
Troubleshooting

Créer aussi :

docs/
  architecture.md
  database.md
  whatsapp.md
  payments.md
  security.md
  deployment.md
  bot-state-machine.md

==================================================
50. MIGRATIONS
==================================================

Utiliser Drizzle Kit.

Commandes :

db:generate
db:migrate
db:push
db:studio
db:seed

Ne jamais modifier manuellement une migration déjà appliquée sans procédure claire.

==================================================
51. SÉCURITÉ CRITIQUE
==================================================

NE JAMAIS :

- stocker PIN Mobile Money
- stocker mots de passe en clair
- exposer API keys
- mettre secrets dans frontend
- loguer Authorization headers
- loguer tokens
- exposer les fichiers Storage publiquement
- faire confiance aux webhooks sans vérification
- traiter deux fois un paiement
- utiliser un ID utilisateur envoyé par le frontend pour autoriser une action
- permettre une fuite cross-tenant

Toujours :

- validate
- authorize
- sanitize
- audit
- rate-limit
- idempotency

==================================================
52. RGPD / DONNÉES PERSONNELLES
==================================================

Le système traite des données personnelles.

Prévoir une architecture permettant :

- export utilisateur
- suppression
- anonymisation
- retention policies
- audit
- suppression des fichiers liés
- suppression logique avant suppression définitive

Pour les données sensibles, minimiser ce qui est conservé.

==================================================
53. DESIGN DE LA FACTURE
==================================================

Les quatre modèles doivent être réellement différents.

MODERN :
très épuré, SaaS premium.

CLASSIC :
facture corporate traditionnelle.

PREMIUM :
grande hiérarchie visuelle, branding fort.

MINIMAL :
extrêmement simple et lisible.

Tous doivent être imprimables.

Le PDF doit être professionnel sur :
A4
mobile preview
desktop preview

==================================================
54. ADMIN SUPER POWERS
==================================================

Ajouter au dashboard :

Global search

Rechercher par :

phone
company
invoice
payment
subscription
conversation
event_id

Actions :

view
edit selon permission
suspend
activate
retry
replay
export
soft delete
audit

Ajouter une confirmation pour toute action destructive.

==================================================
55. FEATURE FLAGS
==================================================

Créer un système simple de feature flags.

Exemples :

ENABLE_GOWA
ENABLE_SIMPLYPAYE
ENABLE_MOBILE_MONEY
ENABLE_GLOBE
ENABLE_BASE64_EXPORT
ENABLE_IMPERSONATION

==================================================
56. CONFIGURATION
==================================================

Ne jamais disperser les variables d'environnement.

Créer :

packages/config

avec validation Zod au démarrage.

Si une variable obligatoire manque :

fail fast avec message clair.

==================================================
57. QUALITÉ DU CODE
==================================================

Respecter :

SOLID
DRY
KISS

Mais ne pas sur-engineer.

Préférer :

services
repositories
adapters
domain modules

Éviter les fichiers de 2000 lignes.

Pas de any sauf exception justifiée.

Pas de TODO vague.

Si une intégration externe manque :

TODO explicite avec documentation de ce qui est nécessaire.

==================================================
58. ORDRE D'IMPLÉMENTATION
==================================================

NE PAS ESSAYER DE TOUT CODER EN UNE SEULE FOIS.

Construire par phases.

PHASE 1 :
Scaffold
Monorepo
Next.js
TypeScript
Tailwind
shadcn
ESLint
Prettier
Docker
env

PHASE 2 :
Neon
Drizzle
schema
migrations
seed

PHASE 3 :
Auth
RBAC
admin layout

PHASE 4 :
Organizations
Customers
Assets
Storage

PHASE 5 :
Conversation engine
State machine
Mock WhatsApp provider

PHASE 6 :
Invoice engine
4 templates
branding
PDF

PHASE 7 :
Payment architecture
Mock payment provider
subscription engine

PHASE 8 :
GOWA adapter

PHASE 9 :
SimplyPaye adapter

PHASE 10 :
Webhooks
idempotency
retry

PHASE 11 :
Admin conversations

PHASE 12 :
Admin dashboard

PHASE 13 :
Logs
monitoring
webhooks

PHASE 14 :
Globe

PHASE 15 :
Audit
impersonation
exports

PHASE 16 :
Tests
security
performance

PHASE 17 :
Production hardening

==================================================
59. RÈGLE IMPORTANTE POUR CURSOR
==================================================

Avant chaque phase :

1. Inspecter le repository.
2. Comprendre l'état actuel.
3. Ne pas écraser du code existant sans raison.
4. Décrire brièvement ce qui va être modifié.
5. Implémenter.
6. Lancer typecheck.
7. Lancer lint.
8. Lancer les tests pertinents.
9. Corriger les erreurs.
10. Mettre à jour la documentation.

Ne passe pas à la phase suivante si la phase actuelle est cassée.

==================================================
60. NE PAS INVENTER LES SERVICES EXTERNES
==================================================

Pour GOWA :

Utiliser uniquement les endpoints réellement documentés.

Pour SimplyPaye :

Utiliser uniquement les endpoints réellement documentés.

Si les docs/API credentials ne sont pas disponibles :

Créer un adapter propre et un MockProvider.

Ne jamais écrire :

"l'intégration est terminée"

si elle ne l'est pas réellement.

==================================================
61. CRITÈRE DE RÉUSSITE MVP
==================================================

Le MVP est considéré fonctionnel lorsque :

1. Un nouveau numéro peut commencer une conversation.
2. Le bot peut collecter les informations entreprise.
3. Logo/cachet/signature sont stockés.
4. L'entreprise peut choisir un template.
5. L'entreprise peut créer une facture via WhatsApp.
6. La facture PDF est générée.
7. La facture est stockée.
8. Un lien de paiement est créé.
9. Le paiement peut être simulé via MockPaymentProvider.
10. Le webhook met la facture à PAID.
11. WhatsApp reçoit la confirmation.
12. L'admin peut voir la conversation.
13. L'admin peut voir l'entreprise.
14. L'admin peut voir la facture.
15. L'admin peut voir le paiement.
16. L'admin peut voir les abonnements.
17. Les logs sont visibles.
18. Les webhooks sont visibles.
19. Le globe fonctionne.
20. Les actions sensibles sont auditées.

==================================================
62. LIVRABLE FINAL
==================================================

À la fin :

- application fonctionnelle
- monorepo propre
- migrations
- seed
- tests
- README
- docs
- .env.example
- Docker
- dashboard
- bot state machine
- invoice engine
- 4 templates
- PDF generation
- storage abstraction
- GOWA adapter
- SimplyPaye adapter
- mock providers
- payment engine
- subscription engine
- webhook engine
- audit
- logs
- monitoring
- globe
- RBAC

==================================================
63. COMMENCE MAINTENANT
==================================================

Ne me demande pas de confirmer chaque étape.

Commence par :

1. inspecter le repository ;
2. identifier ce qui existe ;
3. proposer l'arborescence finale ;
4. installer/configurer les dépendances nécessaires ;
5. créer le scaffold ;
6. créer le package DB ;
7. créer le premier schéma Drizzle ;
8. créer les migrations ;
9. créer le seed ;
10. lancer typecheck/lint/tests ;
11. corriger les problèmes ;
12. continuer automatiquement vers la phase suivante.

À chaque étape, garde le code compilable.

Si une information externe manque, crée l'abstraction et un mock plutôt que d'inventer une API.

Priorité absolue :

CORRECTNESS > SECURITY > MAINTAINABILITY > UX > SPEED

Le résultat doit ressembler à un vrai produit SaaS fintech professionnel, pas à une démo générée automatiquement.
```

### Petit conseil important pour Cursor

Je te recommande de **ne pas lui donner immédiatement les clés GOWA ou SimplyPaye**. Mets uniquement les variables dans `.env.local` et demande-lui de construire d'abord les adapters.

Le point le plus important de ce projet est cette séparation :

```text
                    WHATSINVOICE CORE
                           │
            ┌──────────────┼──────────────┐
            │              │              │
            ▼              ▼              ▼
       WhatsApp        Payments        Storage
            │              │              │
       ┌────┴────┐    ┌────┴────┐    ┌────┴────┐
       GOWA     Meta  SimplyPaye Mock   Neon/S3
```

Ainsi, si demain GOWA pose un problème ou si tu passes à **WhatsApp Cloud API**, tu changes le provider sans refaire toute l'application.

Et pour **SimplyPaye**, tant que tu n'as pas fourni à Cursor la documentation exacte de l'API, il doit rester en `MockPaymentProvider`. C'est beaucoup plus sûr que de laisser l'IA inventer des endpoints de paiement.

Enfin, pour le globe, je mettrais **React Three Fiber / react-globe.gl en lazy loading**, afin que le dashboard reste rapide sur les autres pages.
