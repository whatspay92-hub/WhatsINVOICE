import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { createDb } from './client.js';
import * as schema from './schema/index.js';
import { createPublicToken } from '@whatsinvoice/shared';

async function seed() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is required for seeding');
  }

  const db = createDb(url);
  console.log('Seeding database...');

  // Roles
  const roleDefs = [
    { name: 'SUPER_ADMIN', description: 'Full system access' },
    { name: 'ADMIN', description: 'Almost everything except critical ops' },
    { name: 'SUPPORT', description: 'Conversations and clients' },
    { name: 'ANALYST', description: 'Analytics and read access' },
    { name: 'READ_ONLY', description: 'Read only' },
  ] as const;

  const insertedRoles: Record<string, string> = {};
  for (const role of roleDefs) {
    const existing = await db.query.roles.findFirst({ where: eq(schema.roles.name, role.name) });
    if (existing) {
      insertedRoles[role.name] = existing.id;
    } else {
      const [row] = await db.insert(schema.roles).values(role).returning();
      insertedRoles[role.name] = row!.id;
    }
  }

  // Permissions
  const permissionNames = [
    'admin:all',
    'conversations:read',
    'conversations:write',
    'conversations:delete',
    'clients:read',
    'clients:write',
    'clients:export',
    'organizations:read',
    'organizations:write',
    'invoices:read',
    'invoices:write',
    'payments:read',
    'payments:write',
    'subscriptions:read',
    'subscriptions:write',
    'logs:read',
    'monitoring:read',
    'webhooks:read',
    'webhooks:retry',
    'audit:read',
    'impersonate',
    'settings:write',
    'hard_delete',
  ];

  const permIds: Record<string, string> = {};
  for (const name of permissionNames) {
    const existing = await db.query.permissions.findFirst({
      where: eq(schema.permissions.name, name),
    });
    if (existing) {
      permIds[name] = existing.id;
    } else {
      const [row] = await db.insert(schema.permissions).values({ name }).returning();
      permIds[name] = row!.id;
    }
  }

  const rolePermMap: Record<string, string[]> = {
    SUPER_ADMIN: permissionNames,
    ADMIN: permissionNames.filter((p) => p !== 'hard_delete'),
    SUPPORT: [
      'conversations:read',
      'conversations:write',
      'clients:read',
      'clients:write',
      'organizations:read',
      'invoices:read',
      'payments:read',
      'impersonate',
    ],
    ANALYST: [
      'conversations:read',
      'clients:read',
      'organizations:read',
      'invoices:read',
      'payments:read',
      'subscriptions:read',
      'logs:read',
      'monitoring:read',
      'audit:read',
    ],
    READ_ONLY: [
      'conversations:read',
      'clients:read',
      'organizations:read',
      'invoices:read',
      'payments:read',
      'subscriptions:read',
    ],
  };

  for (const [roleName, perms] of Object.entries(rolePermMap)) {
    const roleId = insertedRoles[roleName]!;
    for (const perm of perms) {
      await db
        .insert(schema.rolePermissions)
        .values({ roleId, permissionId: permIds[perm]! })
        .onConflictDoNothing();
    }
  }

  // Admin user
  const adminEmail = 'admin@whatsinvoice.com';
  let admin = await db.query.adminUsers.findFirst({
    where: eq(schema.adminUsers.email, adminEmail),
  });
  if (!admin) {
    const passwordHash = await bcrypt.hash('ChangeMeNow!123', 12);
    const [created] = await db
      .insert(schema.adminUsers)
      .values({
        email: adminEmail,
        name: 'Super Admin',
        passwordHash,
      })
      .returning();
    admin = created!;
    await db.insert(schema.userRoles).values({
      adminUserId: admin.id,
      roleId: insertedRoles.SUPER_ADMIN!,
    });
  }

  // Invoice templates
  const templates = [
    { code: 'MODERN' as const, name: 'Modèle Moderne', description: 'Épuré, SaaS premium' },
    { code: 'CLASSIC' as const, name: 'Modèle Classique', description: 'Corporate traditionnel' },
    { code: 'PREMIUM' as const, name: 'Modèle Premium', description: 'Branding fort' },
    { code: 'MINIMAL' as const, name: 'Modèle Minimal', description: 'Simple et lisible' },
  ];
  for (const t of templates) {
    await db.insert(schema.invoiceTemplates).values(t).onConflictDoNothing();
  }

  // Feature flags
  const flags = [
    { key: 'ENABLE_GOWA', enabled: false, description: 'Use real GOWA provider' },
    { key: 'ENABLE_SIMPLYPAYE', enabled: false, description: 'Use real SimplyPaye provider' },
    { key: 'ENABLE_MOBILE_MONEY', enabled: true, description: 'Mobile Money payments' },
    { key: 'ENABLE_GLOBE', enabled: true, description: 'Admin globe page' },
    { key: 'ENABLE_BASE64_EXPORT', enabled: true, description: 'Base64 export option' },
    { key: 'ENABLE_IMPERSONATION', enabled: true, description: 'Support impersonation' },
  ];
  for (const f of flags) {
    await db.insert(schema.featureFlags).values(f).onConflictDoNothing();
  }

  // Organizations
  const orgData = [
    {
      legalName: 'AFRIK Solutions SARL',
      tradeName: 'AFRIK Solutions',
      rccm: 'CD/KIN/RCCM/23-B-12345',
      nationalId: 'ID-CD-001122',
      taxId: 'NIF-A001122334',
      address: '12 Avenue de la Liberation',
      city: 'Kinshasa',
      country: 'CD',
      phone: '+243810000001',
      email: 'contact@afriksolutions.example',
      template: 'MODERN' as const,
    },
    {
      legalName: 'Lagos Digital Ltd',
      tradeName: 'Lagos Digital',
      rccm: 'RC-LAG-998877',
      nationalId: 'BN-NG-445566',
      taxId: 'TIN-NG-778899',
      address: '45 Adeola Odeku Street',
      city: 'Lagos',
      country: 'NG',
      phone: '+2348010000002',
      email: 'hello@lagosdigital.example',
      template: 'PREMIUM' as const,
    },
    {
      legalName: 'Nairobi Craft Co',
      tradeName: 'Nairobi Craft',
      rccm: 'PVT-KE-112233',
      nationalId: 'KRA-PIN-001',
      taxId: 'KRA-VAT-002',
      address: '7 Kimathi Street',
      city: 'Nairobi',
      country: 'KE',
      phone: '+254710000003',
      email: 'info@nairobicraft.example',
      template: 'CLASSIC' as const,
    },
  ];

  const orgs: Array<{ id: string; country: string; phone: string }> = [];

  for (const o of orgData) {
    const [user] = await db
      .insert(schema.users)
      .values({ phone: o.phone, displayName: o.tradeName, email: o.email })
      .onConflictDoNothing()
      .returning();

    const existingUser =
      user ??
      (await db.query.users.findFirst({ where: eq(schema.users.phone, o.phone) }))!;

    const [org] = await db
      .insert(schema.organizations)
      .values({
        ownerUserId: existingUser.id,
        legalName: o.legalName,
        tradeName: o.tradeName,
        rccm: o.rccm,
        nationalId: o.nationalId,
        taxId: o.taxId,
        address: o.address,
        city: o.city,
        country: o.country,
        phone: o.phone,
        email: o.email,
        onboardingStatus: 'READY',
        isActive: true,
      })
      .returning();

    await db.insert(schema.organizationSettings).values({
      organizationId: org!.id,
      invoiceTemplateId: o.template,
      defaultCurrency: 'USD',
    });

    await db.insert(schema.organizationBranding).values({
      organizationId: org!.id,
      primaryColor: '#0B1F3A',
      secondaryColor: '#10B981',
      accentColor: '#059669',
    });

    await db.insert(schema.subscriptions).values({
      organizationId: org!.id,
      amountCents: 100,
      currency: 'USD',
      status: 'ACTIVE',
      startedAt: new Date(),
      nextBillingAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    await db.insert(schema.locations).values({
      organizationId: org!.id,
      userId: existingUser.id,
      country: o.country === 'CD' ? 'Congo (DRC)' : o.country === 'NG' ? 'Nigeria' : 'Kenya',
      countryCode: o.country,
      source: 'phone_country',
      consent: false,
      accuracy: 'country',
    });

    orgs.push({ id: org!.id, country: o.country, phone: o.phone });
  }

  // Customers, invoices, payments, messages
  const customerNames = [
    'Boutique Soleil',
    'Maison Verte',
    'TechHub Africa',
    'Kivu Logistics',
    'Sahel Trading',
    'Coastal Foods',
    'Savanna Media',
    'Atlas Consulting',
    'River Bank Cafe',
    'Horizon Pharma',
  ];

  let invoiceCount = 0;
  let paymentCount = 0;
  let messageCount = 0;

  for (let i = 0; i < orgs.length; i++) {
    const org = orgs[i]!;
    const [contactInserted] = await db
      .insert(schema.whatsappContacts)
      .values({
        phone: org.phone,
        displayName: orgData[i]!.tradeName,
        organizationId: org.id,
      })
      .onConflictDoNothing()
      .returning();

    const contact =
      contactInserted ??
      (await db.query.whatsappContacts.findFirst({
        where: eq(schema.whatsappContacts.phone, org.phone),
      }))!;

    const [conversation] = await db
      .insert(schema.conversations)
      .values({
        organizationId: org.id,
        contactId: contact.id,
        phone: org.phone,
        state: 'READY',
        status: 'active',
        lastMessageAt: new Date(),
        context: {},
      })
      .returning();

    for (let m = 0; m < 35; m++) {
      await db.insert(schema.conversationMessages).values({
        conversationId: conversation!.id,
        organizationId: org.id,
        direction: m % 2 === 0 ? 'inbound' : 'outbound',
        messageType: 'text',
        body:
          m % 2 === 0
            ? ['bonjour', 'menu', '1', 'Créer une facture', 'aide'][m % 5]
            : 'Bienvenue sur WhatsInvoice. Comment puis-je vous aider ?',
        externalMessageId: `seed-msg-${org.id}-${m}`,
        status: 'delivered',
      });
      messageCount++;
    }

    for (let c = 0; c < 4; c++) {
      const name = customerNames[(i * 4 + c) % customerNames.length]!;
      const phone = `+24381${String(1000000 + i * 10 + c).slice(0, 7)}`;
      const [customer] = await db
        .insert(schema.customers)
        .values({
          organizationId: org.id,
          name,
          phone,
          country: org.country,
          city: orgData[i]!.city,
        })
        .returning();

      for (let inv = 0; inv < 2; inv++) {
        invoiceCount++;
        const total = 50000 + invoiceCount * 1000;
        const status = invoiceCount % 3 === 0 ? 'PAID' : invoiceCount % 3 === 1 ? 'SENT' : 'PENDING';
        const token = createPublicToken();
        const [invoice] = await db
          .insert(schema.invoices)
          .values({
            organizationId: org.id,
            customerId: customer!.id,
            invoiceNumber: `INV-2026-${String(invoiceCount).padStart(6, '0')}`,
            status,
            currency: 'USD',
            subtotalCents: total,
            taxAmountCents: 0,
            discountAmountCents: 0,
            totalAmountCents: total,
            templateId: orgData[i]!.template,
            issuedAt: new Date(),
            paidAt: status === 'PAID' ? new Date() : null,
            publicToken: token,
            notes: 'Seed invoice',
          })
          .returning();

        await db.insert(schema.invoiceItems).values({
          invoiceId: invoice!.id,
          organizationId: org.id,
          description: 'Prestation de service',
          quantity: 1,
          unitPriceCents: total,
          lineTotalCents: total,
          position: 0,
        });

        const [link] = await db
          .insert(schema.paymentLinks)
          .values({
            organizationId: org.id,
            invoiceId: invoice!.id,
            publicToken: createPublicToken(),
            amountCents: total,
            currency: 'USD',
          })
          .returning();

        if (status === 'PAID' || paymentCount < 10) {
          paymentCount++;
          await db.insert(schema.payments).values({
            organizationId: org.id,
            invoiceId: invoice!.id,
            paymentLinkId: link!.id,
            provider: 'mock',
            idempotencyKey: `seed-pay-${invoice!.id}`,
            amountCents: total,
            currency: 'USD',
            status: status === 'PAID' ? 'SUCCESS' : 'PENDING',
            method: 'mobile_money',
            paidAt: status === 'PAID' ? new Date() : null,
          });
        }
      }
    }
  }

  // System logs
  const levels = ['INFO', 'WARN', 'ERROR', 'DEBUG'] as const;
  for (let i = 0; i < 40; i++) {
    await db.insert(schema.systemLogs).values({
      level: levels[i % levels.length]!,
      service: ['API', 'BOT', 'PAYMENT', 'WHATSAPP', 'WEBHOOK'][i % 5]!,
      event: ['request.completed', 'bot.transition', 'payment.created', 'webhook.received'][i % 4],
      message: `Seed log entry #${i + 1}`,
      requestId: `req_seed_${i}`,
      metadata: { seed: true, index: i },
    });
  }

  console.log('Seed complete.');
  console.log(`  Admin: ${adminEmail} / ChangeMeNow!123`);
  console.log(`  Organizations: ${orgs.length}`);
  console.log(`  Invoices: ${invoiceCount}`);
  console.log(`  Payments: ~${paymentCount}`);
  console.log(`  Messages: ${messageCount}`);
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
