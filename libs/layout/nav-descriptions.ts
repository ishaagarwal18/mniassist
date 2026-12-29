/**
 * One line on what each menu page is for, shown under its name in the mega menu (the command palette).
 * Keyed by route; a spec checks that every page in the menu has one and that none is left over.
 */
export const NAV_DESCRIPTIONS: Readonly<Record<string, string>> = {
  // Work
  '/getting-started': 'Set-up checklist for your workspace',
  '/home': 'Your day at a glance',
  '/tasks': 'Your to-do list',
  '/meetings': 'Calls and visits on your calendar',
  '/notifications': 'Alerts that need your attention',
  '/inbox': 'Conversations from every channel',

  // Customers
  '/contacts/360': 'One customer’s full history in one place',
  '/contacts/accounts': 'Companies you sell to, and who reports to whom',
  '/contacts': 'People and their phone numbers',
  '/account-health': 'Which customers are at risk',
  '/contacts/duplicates': 'Find and merge repeated contacts',

  // Sales
  '/enquiries': 'New leads and where each one stands',
  '/quotations': 'Quotes sent to customers',
  '/projects': 'Larger jobs tracked from start to finish',
  '/forecast': 'Expected sales by month',
  '/pipeline/projection-plan': 'Plan expected orders from machines already installed',
  '/pipeline/ai-negotiator': 'AI that helps close price talks',
  '/sales/orders': 'Confirmed customer orders',
  '/sales/backorders': 'Items still waiting to be delivered',
  '/sales/challans': 'Delivery notes for goods sent out',
  '/sales/invoices': 'Bills raised to customers',
  '/billing/due': 'Project milestones ready to bill',
  '/billing/retention': 'Money held back until a job is complete',
  '/billing/reports': 'Project billing summaries',
  '/reorders': 'Repeat orders from regular buyers',
  '/collections': 'Money owed to you, and the follow-ups',
  '/payment-reminders': 'Automatic reminders for unpaid bills',

  // Purchasing
  '/purchasing/vendor-360': 'One supplier’s full history in one place',
  '/purchasing': 'Orders placed with suppliers',
  '/purchasing/grn': 'Record goods you have received',
  '/purchasing/bills': 'Bills from your suppliers',
  '/purchasing/debit-notes': 'Claims against supplier bills',
  '/purchasing/requisitions': 'Internal requests to buy something',
  '/purchasing/returns': 'Goods sent back to suppliers',

  // Stock
  '/stock': 'What you hold, and where',
  '/stock/parts': 'Part details and specifications',
  '/stock/transfers': 'Move stock between locations',
  '/stock/adjustments': 'Correct stock after a count or a loss',
  '/stock/counts': 'Count stock and record the differences',
  '/stock/fulfilment': 'Pick and assemble orders',
  '/stock/expiring': 'Stock close to its expiry date',
  '/stock/quality': 'Inspections and quality holds',
  '/stock/planning': 'What to reorder, and when',

  // Manufacturing
  '/manufacturing/bom': 'The parts that make up a product',
  '/manufacturing/work-orders': 'Jobs to build products',

  // Service
  '/helpdesk': 'Support tickets from customers',
  '/reminders': 'Follow-ups you have scheduled',
  '/field-service/tickets': 'Jobs for engineers on site',
  '/field': 'The engineer’s mobile view of their jobs',
  '/field-service/amc': 'Annual maintenance contracts',
  '/renewals': 'Contracts coming up for renewal',
  '/installed-base': 'Machines installed at customers',
  '/installed-base/sites': 'Plant sites and machine health',
  '/obsolescence': 'Parts that are being discontinued',
  '/spares': 'Spares customers will need soon',
  '/field-service/remote-maintenance': 'Look after machines remotely',

  // Phone & calls
  '/channels': 'The numbers and accounts you message from',
  '/calls': 'Call history and logs',
  '/calls/whatsapp': 'WhatsApp voice calls',
  '/calls/ai-agents': 'AI that answers and makes calls',
  '/calls/ai-batches': 'Bulk AI calls to a list',
  '/calls/web-widget': 'A call button for your website',
  '/channels/voice-ivr': 'Phone menu and call routing',
  '/calls/ai-impact': 'What the AI calls achieved',

  // Marketing
  '/contacts/segments': 'Saved groups of contacts',
  '/campaigns': 'Message many contacts at once',
  '/templates': 'Approved message templates',
  '/automations': 'Rules that act on their own',
  '/canned-replies': 'Saved replies for quick answers',
  '/auto-replies': 'Automatic replies outside working hours',
  '/flows': 'Guided WhatsApp conversations',
  '/channels/lead-forms': 'Capture leads from forms',
  '/google-ads': 'Leads from Google Ads',
  '/linkedin': 'Leads from LinkedIn',
  '/forms': 'Web forms that create enquiries',
  '/channels/widget': 'Chat links and QR codes',

  // Products & documents
  '/documents/products': 'Your product list',
  '/documents/lifecycle': 'Rules for discontinued items',
  '/documents/fault-codes': 'Error codes and their fixes',
  '/documents/price-lists': 'Prices by customer group',
  '/channels/catalogue': 'The catalogue you share on WhatsApp',
  '/documents': 'Manuals and files to share',

  // Finance
  '/finance/chart-of-accounts': 'The list of ledger accounts',
  '/finance/journal-entries': 'Manual accounting entries',
  '/finance/statements': 'Profit and loss, balance sheet',
  '/finance/gst-compliance': 'GST returns and e-way bills',
  '/finance/document-posting': 'Send documents to the ledger',

  // OEM pricing
  '/oem/registrations': 'Deals registered with a manufacturer',
  '/oem/spa': 'Special prices agreed with the manufacturer',
  '/oem/claims': 'Claims for price differences',
  '/oem/reports': 'OEM pricing summaries',
  '/oem/settings': 'OEM pricing rules',

  // Partners
  '/network': 'Your dealers and their activity',
  '/resellers': 'The reseller programme and referrals',
  '/settings/agency': 'Manage clients as an agency',

  // Reports
  '/reports': 'Every report in one place',
  '/analytics': 'Messages, enquiries and sales trends',
  '/analytics/campaigns': 'How each campaign performed',
  '/analytics/ads': 'Which ads bring conversations',
  '/reports/business': 'Stock and payment reports',
  '/analytics/dashboards': 'Dashboards you build yourself',
  '/settings/reports': 'Reports sent on a schedule',

  // Channels (settings)
  '/channels/social': 'Connect Messenger and Instagram',
  '/settings/labels': 'Tags for conversations',
  '/compliance/consent-text': 'The wording customers agree to',
  '/channels/sms': 'Set up SMS sending',
  '/channels/numbers': 'WhatsApp display name and PIN',
  '/channels/migrate': 'Move a number into this workspace',
  '/channels/telecom': 'Phone numbers and telecom set-up',
  '/settings/email-sending': 'Send email from your own domain',

  // Administration
  '/settings': 'Every workspace setting',
  '/admin/users': 'People who can sign in',
  '/settings/members': 'Invite and manage members',
  '/settings/teams': 'Group people into teams',
  '/settings/pick-lists': 'Your drop-down lists',
  '/admin/roles': 'What each role can do',
  '/settings/security-policy': 'Password and sign-in rules',
  '/settings/support-access': 'Let our team help you',
  '/admin/audit-logs': 'Who changed what, and when',
  '/settings/business-profile': 'Company name and details',
  '/settings/currencies': 'Currencies and exchange rates',
  '/settings/billing-documents': 'Bank details and terms on invoices',
  '/settings/document-templates': 'Layouts for quotes and invoices',
  '/settings/branding': 'Logo and colours',
  '/settings/integrations': 'Connect other software',
  '/settings/ai-assistant': 'Set up the AI assistant',
  '/settings/tasks-meetings': 'Task and meeting preferences',
  '/settings/shipping': 'Shipping options',
  '/compliance': 'Compliance overview',
  '/compliance/dpdp': 'Data privacy requests (DPDP)',

  // Billing
  '/billing': 'Your plan and usage',
  '/billing/costs': 'What you have spent on messages',
  '/billing/invoices': 'Invoices for your subscription',

  // Platform (host only)
  '/platform': 'Platform health and usage',
  '/platform/support': 'Sign in as a customer to help them',
  '/admin/tenants': 'All customer workspaces',
  '/platform/plans': 'Plans and their limits',
  '/platform/newsletter': 'Newsletter subscribers and sends',
  '/platform/feature-flags': 'Switch features on or off',
  '/platform/api-customers': 'API customers and their keys',
  '/platform/ai-providers': 'AI provider keys',
  '/platform/payment-gateways': 'Payment gateway set-up',
  '/platform/phone-numbers': 'The phone number pool',
  '/platform/status': 'The public status page',
};
