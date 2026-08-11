Oui. Là, on passe d'un simple bot de facturation à une **vraie plateforme SaaS/fintech administrable**, et je structurerais WhatsInvoice dès le départ comme un produit professionnel.

Ton parcours devient :

**WhatsApp → Onboarding entreprise → Abonnement 1$ → Choix du modèle → Facturation → Paiement client → Confirmation → Dashboard admin**

Et surtout : **l'entrepreneur fait tout depuis WhatsApp**.

---

# 1. Onboarding initial de l'entreprise

La première fois qu'un numéro contacte WhatsInvoice, le bot vérifie :

```text
phone_number
      ↓
Existe dans organizations ?
      │
 ┌────┴────┐
NON       OUI
 │          │
 ▼          ▼
ONBOARDING  MENU
```

Le bot lance alors un parcours guidé.

### Étape 1 — Informations légales

Le bot demande progressivement :

> Bienvenue sur WhatsInvoice 👋
> Nous allons configurer votre entreprise.

Puis :

* Nom de l'entreprise
* Nom commercial
* RCCM
* ID National
* NIF
* Adresse
* Ville
* Pays
* Téléphone
* Email
* Site web éventuellement

On évite absolument de demander 10 questions dans un seul message.

---

### Étape 2 — Identité visuelle

Le bot demande :

> Envoyez le **logo de votre entreprise**.

L'utilisateur envoie un PNG/JPG.

Puis :

> Envoyez votre **cachet** au format PNG.

Puis :

> Envoyez votre **signature** au format PNG.

Ces fichiers vont dans le Storage.

La DB conserve uniquement :

```text
logo_storage_key
stamp_storage_key
signature_storage_key
```

et pas les fichiers binaires directement.

Neon propose aujourd'hui un Object Storage compatible S3 ; la partie storage branchable est toutefois encore indiquée comme Private Beta dans la documentation API, donc je prévoirais une abstraction `StorageProvider` dès le départ pour pouvoir remplacer le stockage sans toucher au reste de l'application. ([Neon][1])

---

# 2. Profil complet de l'émetteur

Je créerais une table `organizations` assez riche :

```text
organizations
├── id
├── legal_name
├── trade_name
├── rccm
├── national_id
├── tax_id
├── country
├── city
├── address
├── phone
├── email
├── website
├── logo_asset_id
├── stamp_asset_id
├── signature_asset_id
├── primary_color
├── secondary_color
├── invoice_model_id
├── onboarding_status
├── subscription_status
├── subscription_expires_at
├── created_at
└── updated_at
```

### Important

Je ne mettrais pas les données de paiement ou les secrets dans cette table.

On sépare :

```text
organizations
subscriptions
payment_transactions
assets
```

---

# 3. Abonnement à 1$ directement dans WhatsApp

Après avoir terminé les informations :

> Votre entreprise est presque prête ✅
>
> Abonnement WhatsInvoice : **1 USD / mois**
>
> [ACTIVER MON ABONNEMENT]

Le bot déclenche ton intégration SimplyPaye.

Le flux idéal :

```text
WhatsApp
   ↓
"ACTIVER"
   ↓
WhatsInvoice
   ↓
SimplyPaye API
   ↓
Mobile Money Push
   ↓
Téléphone du client
   ↓
PIN sur téléphone
   ↓
SimplyPaye
   ↓
Webhook
   ↓
WhatsInvoice
   ↓
subscription = ACTIVE
```

**Très important : WhatsInvoice ne doit jamais recevoir ni stocker le PIN Mobile Money.**

Le PIN est saisi sur l'interface sécurisée du fournisseur Mobile Money, si le mécanisme Push de SimplyPaye fonctionne ainsi.

Je prévoirais une interface :

```typescript
interface PaymentProvider {
  createPayment(...)
  getPaymentStatus(...)
  verifyWebhook(...)
}
```

Puis :

```text
SimplyPayeProvider
```

Cela te permettra plus tard d'ajouter :

```text
MTN
Airtel Money
Orange Money
M-Pesa
Carte
```

sans réécrire ton moteur de facturation.

---

# 4. Activation de l'entreprise

Quand le webhook SimplyPaye confirme :

```text
payment = SUCCESS
```

on fait une transaction DB :

```text
subscription.status = ACTIVE

subscription.plan = MONTHLY

subscription.amount = 1

subscription.currency = USD

subscription.started_at = NOW()

subscription.expires_at = NOW() + 30 days
```

Et WhatsInvoice répond :

> 🎉 Votre abonnement est activé.
>
> Maintenant choisissez votre modèle de facture.

---

# 5. Les 4 modèles de factures

Là, je ferais quelque chose de très premium.

Le bot envoie :

```text
Voici les modèles disponibles :

1️⃣ MODERNE
2️⃣ CLASSIQUE
3️⃣ PREMIUM
4️⃣ MINIMAL
```

Mais **chaque modèle est prévisualisé avec le logo de l'entreprise**.

Donc le client reçoit réellement quatre exemples personnalisés.

```text
┌─────────────────────┐
│     LOGO CLIENT     │
│                     │
│ FACTURE #00001      │
│                     │
│ Client              │
│ Description         │
│                     │
│              850 $  │
└─────────────────────┘

        MODÈLE 1
```

Il répond :

> **2**

Et :

```text
invoice_template_id = 2
```

est enregistré dans `organizations`.

---

# 6. Le logo doit automatiquement influencer la charte

C'est une excellente idée.

On peut faire une petite pipeline :

```text
LOGO
 ↓
Image analysis
 ↓
Extraction couleurs
 ↓
Palette
 ↓
Invoice Theme
```

Par exemple :

```json
{
  "primary": "#0B6B45",
  "secondary": "#102A43",
  "accent": "#D9F5E5"
}
```

Ensuite le template 1, 2, 3 ou 4 utilise cette palette.

Donc deux entreprises utilisant le même modèle auront quand même des factures visuellement différentes.

---

# 7. Ensuite seulement : génération de facture

Une fois l'onboarding terminé :

```text
WhatsApp
   ↓
Créer facture
```

Le bot :

> Nom du client ?

```text
AFRIK Solutions
```

> Description ?

```text
Développement site web
```

> Montant ?

```text
850
```

> Devise ?

```text
USD
```

Puis :

> Vérifiez votre facture :

**AFRIK Solutions**
Développement site web

### **850 USD**

[CONFIRMER]

---

# 8. Génération PDF

Le backend construit :

```text
Invoice JSON
      ↓
Invoice Renderer
      ↓
Template
      ↓
Branding
      ↓
Logo
      ↓
Signature
      ↓
Cachet
      ↓
PDF
      ↓
Storage
```

Et tu conserves :

```text
invoices
invoice_items
invoice_documents
```

Le PDF est stocké dans Storage.

---

# 9. Le lien de paiement

La facture contient :

```text
https://pay.whatsinvoice.com/i/INV_xxxxxxxxx
```

Le client reçoit sur WhatsApp :

> Bonjour,
>
> Vous avez reçu une facture de **850 USD** de AFRIK Solutions.
>
> **Facture #INV-000123**
>
> **[ PAYER 850 USD ]**

Le lien ouvre ton checkout.

---

# 10. Paiement du client

```text
Client
 ↓
Checkout
 ↓
Mobile Money
 ↓
Push
 ↓
PIN
 ↓
Provider
 ↓
Webhook
 ↓
WhatsInvoice
```

Puis :

```text
invoice.status = PAID
payment.status = SUCCESS
```

Et l'entrepreneur reçoit :

> ✅ **PAIEMENT REÇU**
>
> Facture #INV-000123
>
> **850 USD — PAYÉ**

---

# 11. Ton Dashboard Admin

Là, je ferais un **vrai cockpit d'administration**, pas juste une page avec des statistiques.

Navigation :

```text
WHATSINVOICE ADMIN

Overview
├── Dashboard
├── Conversations
├── Clients
├── Entreprises
├── Factures
├── Paiements
├── Abonnements
├── WhatsApp
├── Logs
├── Monitoring
├── Globe
├── Templates
├── Storage
├── Webhooks
├── Audit
└── Settings
```

---

# 12. Dashboard principal

En haut :

```text
┌──────────────┐ ┌──────────────┐
│ 1,284        │ │ $4,820       │
│ ENTREPRISES  │ │ REVENUS      │
└──────────────┘ └──────────────┘

┌──────────────┐ ┌──────────────┐
│ 12,483       │ │ 9,842        │
│ FACTURES     │ │ PAYÉES      │
└──────────────┘ └──────────────┘
```

Puis :

* abonnements actifs
* nouveaux clients
* taux de paiement
* factures impayées
* paiements aujourd'hui
* revenus mensuels
* erreurs GOWA
* webhooks en échec
* conversations actives

---

# 13. Conversations WhatsApp

C'est essentiel.

Écran :

```text
CONVERSATIONS

🔵 +243XXXXXXXXX
   Créer une facture...
   12:42

🟢 +243XXXXXXXXX
   Paiement reçu...
   12:39

🟡 +243XXXXXXXXX
   Choix du modèle...
   12:31
```

Quand tu cliques :

```text
┌─────────────────────────────────────┐
│ +243 81 XXX XX XX                   │
│ AFRIK Solutions                     │
├─────────────────────────────────────┤
│                                     │
│ Bot                                 │
│ Bienvenue sur WhatsInvoice          │
│                                     │
│ Client                              │
│ AFRIK Solutions                     │
│                                     │
│ Bot                                 │
│ Quel est le montant ?               │
│                                     │
│ Client                              │
│ 850 USD                             │
│                                     │
└─────────────────────────────────────┘
```

Tu peux afficher :

* date
* heure
* message
* type
* média
* facture associée
* paiement associé
* statut
* latence
* erreurs

---

# 14. Supprimer une conversation

Oui.

Mais je ferais **deux niveaux** :

### Soft delete

```text
deleted_at
deleted_by
```

La conversation disparaît du dashboard.

### Hard delete

Action réservée au super-admin :

> ⚠️ Supprimer définitivement ?

avec confirmation.

Et on garde un audit :

```text
admin X
deleted conversation Y
2026-08-11 12:45
```

---

# 15. Numéros de téléphone

Tu peux avoir une page :

```text
CLIENTS

+243812345678
+243899876543
+243977654321
```

avec :

* numéro E.164
* pays
* première interaction
* dernière interaction
* entreprise
* nombre de factures
* total facturé
* total payé
* abonnement
* statut WhatsApp

Le numéro doit être normalisé en **E.164** pour éviter d'avoir trois fois le même client sous différentes écritures.

---

# 16. Export Base64

Oui, mais attention à une chose :

**Base64 n'est pas du chiffrement.**

Donc si tu veux proposer :

> Exporter le profil en Base64

aucun problème.

Par exemple :

```json
{
  "phone": "+243...",
  "name": "...",
  "company": "...",
  "country": "CD"
}
```

→ JSON → Base64.

Mais dans le dashboard, je proposerais plutôt :

```text
Export JSON
Export CSV
Export Base64
Export PDF
```

Et les exports sensibles doivent être protégés par permissions + audit.

---

# 17. Le globe terrestre

Oui, ça peut être **très beau**.

Je ferais un écran :

```text
             CLIENTS GLOBAUX

                  🌍

          • RDC
       • Congo
                 • Kenya
    • Nigeria
                         • France

        1,284 CLIENTS
```

Avec :

* globe 3D
* rotation automatique
* pays en pointillés
* points lumineux
* nombre de clients par pays
* hover
* click
* zoom
* statistiques par pays

Pour React, `react-globe.gl` basé sur Three.js est une bonne piste pour ce type de visualisation 3D interactive. Des implémentations React récentes l'utilisent notamment pour des globes interactifs avec pays et interactions. ([Reddit][2])

### Mais attention à la "localisation".

Avec WhatsApp, tu ne dois pas présenter une position GPS précise simplement parce que tu connais le numéro.

Je stockerais :

```text
country
country_code
timezone
phone_country
last_known_location
location_source
```

et distinguerais clairement :

```text
Pays déduit du numéro
≠
Position GPS
```

Si l'utilisateur partage volontairement sa localisation, alors on peut enregistrer cette donnée avec son origine et son consentement.

---

# 18. Terminal dans le dashboard

Oui, et ça peut être excellent pour l'exploitation.

Une page :

```text
LIVE SYSTEM LOGS

12:42:31 INFO   WhatsApp message received
12:42:31 INFO   User +243... identified
12:42:32 INFO   Invoice creation started
12:42:32 INFO   Invoice #INV-00123 created
12:42:33 INFO   PDF generated
12:42:33 INFO   Storage upload successful
12:42:34 INFO   WhatsApp document sent
```

Avec filtres :

```text
[ ALL ]

INFO
WARN
ERROR
DATABASE
WHATSAPP
PAYMENT
WEBHOOK
PDF
STORAGE
AUTH
```

Et recherche :

```text
Search logs...
```

### Très important

Le dashboard ne doit pas simplement afficher le `stdout` brut.

On crée un **structured logger** :

```json
{
  "level": "info",
  "service": "invoice",
  "event": "invoice.created",
  "organizationId": "...",
  "invoiceId": "...",
  "durationMs": 284,
  "timestamp": "..."
}
```

Et on masque automatiquement :

```text
PIN
API keys
tokens
secrets
payment credentials
```

---

# 19. Page Monitoring

Je rajouterais :

```text
SYSTEM HEALTH

WhatsApp Gateway      ● ONLINE
Database              ● ONLINE
Storage               ● ONLINE
Payment Provider      ● ONLINE
PDF Engine            ● ONLINE
Webhook Processor     ● ONLINE
```

Et :

```text
Latency
Error rate
Requests/min
Webhook failures
Queue size
PDF generation time
WhatsApp delivery rate
```

---

# 20. Webhooks

Une page que beaucoup de SaaS oublient.

```text
WEBHOOKS

PAYMENT.SUCCESS       200 ✓
PAYMENT.FAILED        200 ✓
WHATSAPP.MESSAGE      200 ✓
WHATSAPP.DELIVERED    200 ✓
WHATSAPP.READ         200 ✓
```

Avec :

```text
event_id
provider
event_type
payload
status
attempts
last_error
created_at
processed_at
```

Et surtout :

**idempotency**.

Si SimplyPaye envoie trois fois le même webhook :

```text
payment.success
payment.success
payment.success
```

on ne doit jamais créditer trois fois.

---

# 21. Abonnements

Écran :

```text
SUBSCRIPTIONS

ACTIVE       1,182
TRIAL            0
EXPIRED         82
CANCELLED       20
```

Et :

```text
Entreprise
Plan
Montant
Date début
Prochaine échéance
Statut
Dernier paiement
```

Actions :

```text
Voir
Suspendre
Réactiver
Annuler
Historique
```

Je mettrais aussi :

```text
MRR
Churn
Renewal rate
Failed payments
Revenue
```

---

# 22. Architecture technique finale

Je partirais sur :

```text
                    ┌───────────────┐
                    │   WhatsApp    │
                    └───────┬───────┘
                            │
                            ▼
                    ┌───────────────┐
                    │     GOWA      │
                    └───────┬───────┘
                            │
                         Webhook
                            │
                            ▼
┌──────────────────────────────────────────────────┐
│                 WHATSINVOICE CORE                │
│                                                  │
│  Conversation Engine                             │
│  Onboarding Engine                               │
│  Invoice Engine                                  │
│  Template Engine                                 │
│  Payment Engine                                  │
│  Subscription Engine                             │
│  PDF Engine                                      │
│  Notification Engine                             │
│  Webhook Engine                                  │
└───────────────────────┬──────────────────────────┘
                        │
              ┌─────────┼─────────┐
              ▼         ▼         ▼
          Drizzle     Neon      Storage
              │         │         │
              └─────────┼─────────┘
                        │
                        ▼
                  Admin Dashboard
                        │
        ┌───────────────┼────────────────┐
        ▼               ▼                ▼
     Logs            Globe          Analytics
        │               │                │
        └───────────────┼────────────────┘
                        ▼
                   Super Admin
```

Neon + Drizzle est un très bon couple pour cette architecture : Drizzle supporte nativement les connexions Neon via `neon-http` et `neon-websockets`, et la documentation Drizzle prévoit directement le schéma/migrations avec Neon. ([Drizzle ORM][3])

---

# 23. Schéma de données que je prévoirais

Pas seulement 5 tables. Je partirais plutôt sur quelque chose comme :

```text
users
admin_users
roles
permissions

organizations
organization_members

whatsapp_accounts
whatsapp_contacts
conversations
conversation_messages
conversation_events

customers

invoice_templates
organization_templates

invoices
invoice_items
invoice_documents

payment_links
payments
payment_events

subscriptions
subscription_events

assets
storage_objects

webhook_events
system_logs
audit_logs

countries
locations

notifications
api_keys
```

Et chaque objet important possède :

```text
id
created_at
updated_at
deleted_at
```

quand pertinent.

---

# 24. Sécurité "ultra pro"

Ça, je l'ajouterais **dès le MVP**, pas après.

### Admin

* RBAC
* Super Admin
* Admin
* Support
* Analyst
* 2FA
* sessions
* audit logs
* IP/session tracking
* rate limiting

### Données

* chiffrement des secrets
* URLs Storage signées
* aucun secret dans les logs
* validation des fichiers
* antivirus/scanning des uploads
* limitation taille PNG/PDF
* contrôle MIME
* isolation par `organization_id`

### API

```text
rate limit
idempotency
request ID
CSRF
CORS
signature webhook
replay protection
```

---

# 25. Une fonctionnalité que j'ajouterais absolument : "Impersonate"

Pour ton support.

Dans le dashboard :

```text
Entreprise
AFRIK Solutions

[ Voir le compte ]
```

Tu peux ouvrir une **vue de support** du compte sans connaître son mot de passe.

Mais :

```text
⚠ SUPPORT MODE
Action effectuée au nom de Admin X
```

Et **tout est audité**.

Très utile lorsque quelqu'un dit :

> "Mon bot ne crée plus mes factures."

---

# 26. Une autre fonctionnalité très puissante : replay

Dans les conversations, tu peux avoir :

```text
Message #18392

[ Voir ]
[ Rejouer le traitement ]
```

Si un webhook ou un message a échoué, tu peux le rejouer.

Exemple :

```text
❌ PDF generation failed

[ RETRY ]
```

Au lieu de devoir intervenir directement dans la DB.

---

# 27. Et surtout : un moteur d'état pour le bot

Je ne coderais **pas** le bot avec une succession énorme de `if/else`.

Il faut une machine d'état :

```text
NEW_USER

↓

COLLECT_COMPANY_NAME

↓

COLLECT_RCCM

↓

COLLECT_NIF

↓

COLLECT_ID_NATIONAL

↓

COLLECT_ADDRESS

↓

COLLECT_LOGO

↓

COLLECT_STAMP

↓

COLLECT_SIGNATURE

↓

WAITING_SUBSCRIPTION

↓

SUBSCRIPTION_ACTIVE

↓

SELECT_INVOICE_TEMPLATE

↓

READY
```

Puis pour une facture :

```text
READY
 ↓
CREATE_INVOICE
 ↓
ASK_CUSTOMER
 ↓
ASK_DESCRIPTION
 ↓
ASK_AMOUNT
 ↓
ASK_CURRENCY
 ↓
PREVIEW
 ↓
CONFIRM
 ↓
GENERATE_PDF
 ↓
SEND
 ↓
WAIT_PAYMENT
 ↓
PAID
```

C'est **le cœur technique de WhatsInvoice**.

---

# 28. Je ferais même une architecture en modules

```text
apps/
│
├── web/
│   └── Admin Dashboard
│
├── api/
│   └── API + Webhooks
│
├── worker/
│   └── Jobs / PDF / Notifications
│
└── bot/
    └── WhatsApp Conversation Engine

packages/
│
├── db/
│   └── Drizzle + schemas
│
├── invoice/
│   └── Invoice engine
│
├── templates/
│   └── 4 invoice templates
│
├── whatsapp/
│   └── GOWA provider
│
├── payments/
│   └── SimplyPaye provider
│
├── storage/
│   └── Neon/S3 provider
│
├── logger/
│   └── Structured logs
│
└── shared/
    └── Types / validators
```

Ça permet ensuite de remplacer GOWA, SimplyPaye ou Neon Storage sans casser le reste.

---

## Et voici le produit que je construirais

```text
                    WHATSINVOICE

                         ↓

              ┌────────────────────┐
              │   WHATSAPP BOT     │
              └─────────┬──────────┘
                        │
              ① ONBOARDING
                        │
                        ▼
              Entreprise + Logo
              RCCM + NIF + ID Nat
              Cachet + Signature
                        │
                        ▼
              ② ABONNEMENT $1
                        │
                  SimplyPaye
                   Mobile Money
                       Push
                        │
                        ▼
              ③ CHOIX DU MODÈLE
                   1  2  3  4
                        │
                        ▼
              ④ FACTURATION
                        │
                        ▼
                 PDF personnalisé
                        │
                        ▼
                 ⑤ WHATSAPP
                        │
                        ▼
                Client reçoit
                        │
                        ▼
                  ⑥ PAIEMENT
                        │
                        ▼
                 Mobile Money
                        │
                        ▼
                 ⑦ CONFIRMATION
                        │
                        ▼
                       ✓
```

Et parallèlement :

```text
                    ADMIN
                      │
       ┌──────────────┼───────────────┐
       ▼              ▼               ▼
 Conversations     Clients          Globe
       │              │               │
       ▼              ▼               ▼
   Messages       Téléphones       Pays
   Médias         Profils          Activité
   Factures       Exports          Carte
       │
       ├── Paiements
       ├── Abonnements
       ├── Webhooks
       ├── Logs live
       ├── Monitoring
       ├── Audit
       ├── Templates
       └── System Health
```

**Oui, c'est parfaitement réalisable avec Neon + Drizzle.** Et je conserverais Neon/Postgres comme source de vérité : Drizzle pour le schéma et les requêtes, Neon pour la DB, et Storage pour les logos/cachets/signatures/PDF. ([Drizzle ORM][3])

La prochaine étape logique n'est **pas encore de coder les écrans** : c'est de définir précisément le **schéma Drizzle complet + les états du bot + les webhooks GOWA/SimplyPaye + les rôles du dashboard**. C'est ce document qui va servir de blueprint pour construire l'application sans devoir la refaire au fur et à mesure.

[1]: https://api-docs.neon.tech/reference/getprojectbranchstorage?utm_source=chatgpt.com "Get branch storage state"
[2]: https://www.reddit.com/r/reactjs/comments/1tr04qp/i_built_an_interactive_3d_globe_where_you_click/?utm_source=chatgpt.com "I built an interactive 3D globe where you click any country and hear its signature song"
[3]: https://orm.drizzle.team/docs/connect-neon?utm_source=chatgpt.com "Drizzle ORM - Neon"
