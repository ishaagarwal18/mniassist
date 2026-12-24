import type { HelpTopic } from '../help-topics';

const CONTACT_FORM: HelpTopic = {
  benefits: [
    'Add or update a customer contact with the WhatsApp number every message goes to.',
    'Link the person to their company account so their deals and activity roll up to it.',
    'Fill the form from a visiting card photo (free on your device, or with AI) or a phone vCard instead of typing.',
  ],
  steps: [
    'Optionally use Scan Card (Free), Scan Visiting Card or Import vCard (.vcf) to fill the form, then check every value.',
    'Enter the WhatsApp number in international format without + or spaces (e.g. 919821012345).',
    'Add the name, designation and email, then choose the company account (or type a company name for a standalone contact) and the decision role.',
    'Choose the state and city, fill any More details, then click Create Contact (or Save Changes).',
  ],
  tips: [
    'Linking a contact to an account makes its orders, invoices and service show on the account’s Customer 360.',
    'When a card has several numbers, the extra ones are shown under the notice so you can pick the right WhatsApp number.',
  ],
  fields: [
    {
      name: 'Scan Card (Free)',
      text: 'Reads the card on your own device with free text recognition: nothing is uploaded and nothing is charged. It shows the text it read and a row for each contact field; correct a value, or pick the right line from the card, then choose Add to contact.',
    },
    {
      name: 'Card language',
      text: 'The language the card is printed in (English, Hindi, Marathi or Gujarati). English is always read as well, for numbers and emails. The first scan in a language downloads its data once.',
    },
    {
      name: 'Scan Visiting Card',
      text: 'Upload or take a photo of a visiting card. AI reads it and fills the name, number, email and company. Check the values before saving.',
    },
    {
      name: 'Import vCard (.vcf)',
      text: 'Choose a contact card file exported from a phone to fill the form from it.',
    },
    {
      name: 'Populated from… notice',
      text: 'Shows which card or file the form was filled from, and any other phone numbers found on it.',
    },
    {
      name: 'WhatsApp Phone Number',
      text: 'Required. Country code plus number, digits only, 10 to 15 digits (e.g. 919821012345). Messages and campaigns go to this number.',
    },
    {
      name: 'Full Name',
      text: 'First and last name as shown in conversations. Up to 128 characters.',
    },
    {
      name: 'Designation / Job Title',
      text: 'Optional. Their role in their organisation, e.g. Senior Plant Manager.',
    },
    {
      name: 'Email Address',
      text: 'Optional, but needed for emailed quotations, signing links and ticket alerts. Must be a valid email address.',
    },
    {
      name: 'Company Account',
      text: 'The account (company or plant) this person works for. Choose None for a standalone contact.',
    },
    {
      name: 'Company Name',
      text: 'The company name to show when the contact is not linked to an account.',
    },
    {
      name: 'Decision Role',
      text: 'Their part in buying decisions: Maintenance, Purchase, Engineering, Plant head or Dealer. Used to filter contacts and segments.',
    },
    { name: 'Website URL', text: 'Optional company homepage. Up to 256 characters.' },
    {
      name: 'State / UT',
      text: 'The state or union territory they work in. The city list follows the state you choose.',
    },
    {
      name: 'City / Industrial Cluster',
      text: 'The city or industrial area, e.g. Pune or Bhosari MIDC. Pick from the list, or type one where the list is not offered.',
    },
    {
      name: 'More details',
      text: 'Your workspace’s own custom fields (set up in Settings → Custom fields). Required ones must be filled before saving.',
    },
    { name: 'Cancel', text: 'Goes back to Contacts without saving.' },
    {
      name: 'Create Contact / Save Changes',
      text: 'Checks the form and saves the contact. Any problem is shown at the top of the form.',
    },
  ],
};

const ACCOUNT_FORM: HelpTopic = {
  benefits: [
    'Keep a customer company’s GSTIN, billing address and shipping sites in one place, so orders and invoices fill them in.',
    'Place a plant or subsidiary under its parent so figures roll up to the group.',
  ],
  steps: [
    'Enter the account name and, for a plant or subsidiary, choose its parent account.',
    'Choose the industry, and enter the GSTIN if the company is registered.',
    'Fill the billing address, state, city and PIN code.',
    'Add shipping addresses (or Same as billing), mark one as default, then click Create Account (or Save Changes).',
  ],
  tips: [
    'A shipping site registered separately for GST can have its own Site GSTIN.',
    'Use Add custom when an industry or city is missing from the list.',
  ],
  fields: [
    {
      name: 'Account Name',
      text: 'Required. The company, group or plant name, up to 256 characters.',
    },
    {
      name: 'Parent Account',
      text: 'Optional. The group or company this one sits under. Leave as None for a top-level corporate group.',
    },
    {
      name: 'Industry Sector',
      text: 'The industry from your list, used for audience segments. Add custom adds a new sector and selects it.',
    },
    {
      name: 'GST No. (GSTIN)',
      text: 'Optional. 15 characters, like 27ABCDE1234F1Z5. Checked before saving and printed on invoices.',
    },
    {
      name: 'Billing Address',
      text: 'Where invoices are addressed: plot, road and industrial area.',
    },
    { name: 'State / Territory', text: 'The billing state. The city list follows it.' },
    {
      name: 'City / Industrial Hub',
      text: 'Optional billing city. Add custom lets you type one that is not in the list.',
    },
    { name: 'PIN Code', text: 'Optional. Six digits.' },
    { name: 'Website', text: 'Optional company website, up to 512 characters.' },
    { name: 'Same as billing', text: 'Adds a shipping address copied from the billing address.' },
    { name: 'Add address', text: 'Adds an empty shipping address to fill in.' },
    {
      name: 'Label',
      text: 'A short name for the site, e.g. Plant 2 or Chakan warehouse. Shown when you pick a ship-to address on an order or challan.',
    },
    {
      name: 'Site GSTIN',
      text: 'Optional, only if the site is registered for GST separately. Must be a valid GSTIN.',
    },
    {
      name: 'Address (shipping)',
      text: 'Required for each shipping address you keep: gate, plot, road and area. Remove the address if you do not need it.',
    },
    {
      name: 'State / City / PIN Code (shipping)',
      text: 'Where the site is. The PIN code, if given, must be six digits.',
    },
    { name: 'Default', text: 'Marks the shipping address used first on new orders and challans.' },
    { name: 'Remove', text: 'Deletes that shipping address from the account.' },
    {
      name: 'Notes',
      text: 'Internal notes such as plant capacity, ERP customer ID or the key account manager. Not shown to the customer.',
    },
    { name: 'Cancel', text: 'Goes back to Accounts without saving.' },
    { name: 'Create Account / Save Changes', text: 'Checks the form and saves the account.' },
  ],
};

const CUSTOMER_360: HelpTopic = {
  benefits: [
    'Orders, invoices, service tickets and installed machines for one customer, on one screen.',
    'See what a customer owes, their credit and what is open before you call them.',
    'Every related screen opens already filtered to this customer.',
  ],
  steps: [
    'Open a contact or account and choose Customer 360, or search for a customer in the directory here.',
    'A contact (one person) shows their conversations and timeline, enquiries and quotations. Orders, challans, invoices, payments, credit, machines and service are on their account: use Open account 360, or link the contact to an account first.',
    'Message customer sends from your workspace (WhatsApp, email or SMS) and is logged; Open in inbox shows the WhatsApp conversation.',
    'On an account, use + New Order, Create delivery challan, Create invoice or Record payment; Send on any order, challan or invoice messages it to its buyer.',
  ],
  tips: [
    'On a group account, tick Include subsidiary corporate accounts to add every plant and company beneath it to the figures.',
    'A red Machine still down banner means a ticket is past its escalation time.',
  ],
  fields: [
    {
      name: 'Customer directory',
      text: 'Shown when no customer is open. Search and pick a contact or account, then Open 360 →. Next › shows more.',
    },
    {
      name: 'Select another customer',
      text: 'Closes this customer and goes back to the directory.',
    },
    { name: 'All Contacts / Accounts', text: 'Go to the Contacts or Accounts list.' },
    {
      name: 'Contact View / Whole Account View',
      text: 'Shows whether you are looking at one person or their whole company. The link beside it switches between the two.',
    },
    {
      name: 'Account, industry, city and GST chips',
      text: 'Who the customer is. The copy button beside the GSTIN copies it.',
    },
    { name: 'Open in inbox', text: 'Opens this customer’s WhatsApp conversation in the inbox.' },
    { name: 'Phone number', text: 'Calls the number from your device.' },
    {
      name: 'Email',
      text: 'On a contact, opens a form to email them from your workspace address (logged on their timeline); otherwise opens your mail app.',
    },
    {
      name: 'Include subsidiary corporate accounts and branch manufacturing plants',
      text: 'On a group account, adds every company and plant beneath it to the figures and lists.',
    },
    {
      name: 'Message customer',
      text: 'Opens the message screen to send WhatsApp, email or SMS from your workspace, optionally with a sales document attached.',
    },
    { name: '+ New Order', text: 'Starts a new sales order with this account filled in.' },
    {
      name: 'Create delivery challan / Create invoice',
      text: 'Choose a confirmed sales order; a draft is made from its remaining items for you to review before dispatching or issuing.',
    },
    {
      name: 'Record payment',
      text: 'Records money received: choose the invoice, enter the amount (INR), payment mode and reference number.',
    },
    {
      name: 'At risk from phase-outs',
      text: 'Machines at this customer whose parts are being discontinued. Open the radar for detail.',
    },
    {
      name: 'Open account 360 / Link to an account / Create an account',
      text: 'On a person, opens their company’s 360, or lets you link them to an account (or create one) so sales records can be kept.',
    },
    {
      name: 'Commercial Credit',
      text: 'The credit limit with how much is used, payment terms and what is available. ON HOLD or NEAR LIMIT (90% or more used) shows when action is needed.',
    },
    {
      name: 'Outstanding Owed',
      text: 'What the customer owes now, and how much of it is overdue. OVERDUE means part is past its due date.',
    },
    {
      name: 'Active on Order',
      text: 'Value still to be invoiced on confirmed, in-production or part-dispatched sales orders.',
    },
    {
      name: 'Lifetime Revenue (LTV)',
      text: 'The total of every invoice billed to this customer, and how many invoices that is.',
    },
    {
      name: 'Everything about this customer',
      text: 'Links to every related screen opened on just this customer: record, sales, finance and documents, service, and conversations and activity. Counts show where there are records.',
    },
    {
      name: 'Buyers & credit',
      text: 'Opens who may order on the re-order portal for this account, and its credit terms.',
    },
    { name: 'Account health', text: 'The customer’s health score and band, or Not scored yet.' },
    {
      name: 'Prices and engagement',
      text: 'The price list that applies to this customer (or list prices) and their engagement score.',
    },
    {
      name: 'Full history',
      text: 'Everything recorded with this customer, including contacts merged into this one.',
    },
    {
      name: 'Overview & Activity tab',
      text: 'The latest order, delivery challan and GST invoice, installed machines and recent communications.',
    },
    {
      name: 'Sales Orders tab',
      text: 'Orders with order #, customer PO, date, grand total and status. Search by order or PO number; Send messages an order to its buyer.',
    },
    {
      name: 'Delivery Challans tab',
      text: 'Challans with order reference, transporter, vehicle and LR number. Search by challan, transporter or LR number.',
    },
    {
      name: 'Invoices & Aging tab',
      text: 'Invoices with issue and due dates, total and balance due. Search by invoice or order reference.',
    },
    {
      name: 'Installed Machinery tab',
      text: 'Machines by serial number, model, commissioning date, status and AMC contract. Register a machine adds one.',
    },
    {
      name: 'Service Tickets tab',
      text: 'Tickets with number, subject, priority, status and date created. View in Helpdesk opens the full list.',
    },
    { name: 'Projects tab', text: 'Projects for this customer.' },
    {
      name: 'New sales order / New delivery challan / New invoice',
      text: 'Start that document with this customer filled in; you return here afterwards.',
    },
  ],
};

/** Help topics with field details for the crm screens. Merged over the base topics in help-topics.ts. */
export const CRM_TOPICS: Readonly<Record<string, HelpTopic>> = {
  home: {
    benefits: [
      'See the health of your WhatsApp numbers and your wallet balance without opening other screens.',
      'Spot problems such as a low balance or a quality drop before they stop a send.',
      'See what needs you today and start your next campaign in one click.',
    ],
    steps: [
      'Check the channel strip at the top: quality, messaging tier and today’s usage.',
      'Look at the wallet balance and top up from Billing if it is low.',
      'Work through Needs you today with each item’s Open button.',
      'Click New campaign to start a send.',
    ],
    fields: [
      {
        name: 'Channel health strip',
        text: 'Your WhatsApp number’s quality rating, messaging tier and usage today, in the top bar.',
      },
      {
        name: 'Wallet button',
        text: 'Shows your wallet balance. Click to open Billing and top up.',
      },
      { name: 'New campaign', text: 'Opens Campaigns to start a new send.' },
      {
        name: 'Open enquiries',
        text: 'Enquiries not yet won or lost, with how many came in this week.',
      },
      {
        name: 'Quotations awaiting reply',
        text: 'Quotations sent and waiting for the customer’s decision, with their total value in play.',
      },
      {
        name: 'Sent in the last 24h',
        text: 'Messages sent in the last 24 hours, with how many were delivered.',
      },
      {
        name: 'Open conversations',
        text: 'Inbox conversations still open. Amber when some have nobody assigned.',
      },
      {
        name: 'Custom overview',
        text: 'The figures from your chosen custom dashboard. Manage dashboards → changes them.',
      },
      {
        name: 'Needs you today',
        text: 'Things waiting on you, such as unassigned chats or rejected templates. Open goes to the screen to deal with each.',
      },
      {
        name: 'Recent campaigns',
        text: 'Your latest campaigns with state, messages sent, recipients and cost. View all opens Campaigns.',
      },
      {
        name: 'Channel health',
        text: 'The number’s rolling quality rating and how many of its rolling 24-hour recipient limit are used.',
      },
      {
        name: 'Message mix',
        text: 'The share of each message category sent, how many were free in the last 24 hours and what that saved.',
      },
    ],
  },
  'getting-started': {
    benefits: [
      'A clear order for setting up the workspace, so nothing important is missed.',
      'Steps you have already done tick themselves off.',
      'It leaves the menu by itself once every step is done.',
    ],
    steps: [
      'The rail at the top shows every step; ticked ones are done. It opens on the next one to do.',
      'Start with your business profile. Go and do it opens each step right here, under its card, so you never leave this page; verify your email and number here too.',
      'Click I’ve done this for steps you finished outside MNI Assist; it moves on to the next one.',
      'Use Back, Skip for now or the rail to move between steps.',
    ],
    tips: [
      'Email, mobile and the consent rules are ticked only when you complete them here, not by hand.',
    ],
    fields: [
      {
        name: 'Hide Get started',
        text: 'Removes Get started from the menu. Steps you finish later still count and your settings stay as they are.',
      },
      {
        name: 'Setup steps rail',
        text: 'Every setup step, with a tick on those done. Click a step to open it.',
      },
      { name: 'Setup progress', text: 'How many steps are done out of the total.' },
      { name: 'Do this next', text: 'Marks the step you should do now.' },
      { name: 'Go and do it', text: 'Opens the step’s form right under its card.' },
      { name: 'I’ve done this', text: 'Marks a step you finished elsewhere as done and moves on.' },
      {
        name: 'Email confirmation',
        text: 'A link is sent to your email. Open it, then click I’ve opened the link.',
      },
      {
        name: 'Mobile number',
        text: 'Enter your mobile and click Send code. Type the 6-digit code and click Confirm; Change number lets you correct it.',
      },
      {
        name: '← Back / Skip for now / Next',
        text: 'Move to the previous or next step without finishing this one.',
      },
      {
        name: 'Finish / Back to what’s left →',
        text: 'Shown at the end: close the checklist, or go to the steps still open.',
      },
      {
        name: 'You’re set up.',
        text: 'Shown when every step is complete. Pick any step to look at it again.',
      },
    ],
  },
  contacts: {
    benefits: [
      'Your full customer list, with consent shown clearly so you only message people who agreed.',
      'Import existing lists instead of typing them in.',
      'Narrow the list by segment or company account to reach the right people.',
    ],
    steps: [
      'Click New contact to add one person, or Import to bring in a list.',
      'Pick a segment on the left, or a company in the account filter, and search by name, company or phone.',
      'Click a contact’s name to open their Customer 360.',
      'Use the send button on a row to send a customer their personal spares re-order link.',
    ],
    tips: [
      'An imported list is the weakest evidence of consent. Confirm it before marketing to those contacts.',
      'Export all prepares the file in the background; you are notified when it is ready to download.',
    ],
    fields: [
      {
        name: 'Export all',
        text: 'Prepares a file of every contact matching the search. You are notified when it is ready.',
      },
      {
        name: 'Import',
        text: 'Opens the import: drop a CSV or Excel file, match each column to a contact field, choose the phone column, country code and where they agreed to hear from you, then check the new, updated and rejected rows before importing.',
      },
      { name: 'New contact', text: 'Opens the form to add one contact.' },
      {
        name: 'Segments',
        text: 'Your saved audiences with how many contacts each holds. Click one to show only its contacts. The arrow folds the panel to icons.',
      },
      {
        name: 'Suppressed',
        text: 'How many contacts cannot be messaged because they opted out, are invalid or are blocked.',
      },
      { name: 'Search box', text: 'Finds contacts by name, company or phone.' },
      {
        name: 'Account filter',
        text: 'Shows only contacts at one company account. Plants are indented under their parent.',
      },
      {
        name: 'Include subsidiaries',
        text: 'Shown when the chosen account has plants or companies beneath it; adds their contacts too.',
      },
      {
        name: 'Filter',
        text: 'Shows a filter box under each column: type in one to narrow the list as you type. Click Hide filters to remove the row and clear every column filter.',
      },
      { name: 'Contact', text: 'The person’s name. Click it to open their Customer 360.' },
      { name: 'Company / plant', text: 'The company or plant they work for.' },
      { name: 'Role', text: 'Their decision role, e.g. Purchase or Maintenance.' },
      { name: 'Systems', text: 'The automation systems they use.' },
      { name: 'AMC expiry', text: 'When their maintenance contract ends.' },
      {
        name: 'Consent',
        text: 'What they agreed to receive and how strong the evidence is, shown by label and colour.',
      },
      { name: 'Score', text: 'Engagement score. 60 and up is warm, under 25 is cold.' },
      { name: 'Last activity', text: 'When you last heard from or dealt with them.' },
      {
        name: 'Actions',
        text: 'Customer 360, Edit, Delete (asks first) and Send re-order link, depending on your permissions.',
      },
      { name: 'Showing … of …', text: 'How many contacts are shown out of the segment’s total.' },
    ],
  },
  'contacts/new': CONTACT_FORM,
  'contacts/:id/edit': CONTACT_FORM,
  'contacts/segments': {
    benefits: [
      'Target exactly the customers a campaign is meant for.',
      'Membership is checked again at send time, so an opt-out made today is always respected.',
      'See what one send would cost before you build the campaign.',
    ],
    steps: [
      'Pick people by name under People, and/or build a rule: click + condition, for example City is Pune, or Role is Purchase.',
      'Use + any-group when any one of several rules is enough, and + exclusion to leave people out.',
      'Check the Preview: how many match, how many can receive marketing, and the cost of one send.',
      'Click Save segment and give it a clear name.',
    ],
    fields: [
      {
        name: 'Import contacts',
        text: 'Opens the contact import, to bring in people before you build the audience.',
      },
      {
        name: 'Save segment',
        text: 'Opens a box to name the audience and save it (or update the one you are editing).',
      },
      { name: 'Name', text: 'Required. A clear name, e.g. AMC due in 60 days — Pune.' },
      { name: 'Description', text: 'Optional. Who it is for and when to use it.' },
      {
        name: 'People',
        text: 'Contacts added by name, on top of anyone the rule matches. Leave the rule empty to send to just these people. × removes one.',
      },
      {
        name: 'Match all of / Match any of',
        text: 'Whether a contact must meet every condition in the group, or just one.',
      },
      {
        name: 'Condition',
        text: 'A field (such as city, role or AMC due), a test (is, is not, is at least, is within…) and a value. × removes it.',
      },
      { name: '+ condition', text: 'Adds one more condition to the group.' },
      { name: '+ any-group', text: 'Adds a group where any one condition is enough.' },
      {
        name: '+ exclusion',
        text: 'Adds a group of people to leave out: anyone matching it is excluded.',
      },
      {
        name: 'Saved segments',
        text: 'Your saved audiences. Click one to load it; Recount counts its members again now; Edit renames it; Delete removes it.',
      },
      {
        name: 'Preview: match the rule',
        text: 'How many contacts the rule and hand-picked people give.',
      },
      {
        name: 'Can receive marketing / utility',
        text: 'How many of them have consent for marketing or utility messages.',
      },
      {
        name: 'Free right now',
        text: 'How many are inside the 24-hour window, so a reply to them costs nothing.',
      },
      {
        name: 'One send would cost',
        text: 'Recipients, rate and estimate per message category. A line is flagged when it is more than your wallet balance.',
      },
      {
        name: 'Sample',
        text: 'A few matching contacts, marked Opted out or Utility only where that applies.',
      },
    ],
  },
  'contacts/accounts': {
    benefits: [
      'See contacts by the company or plant they work for.',
      'Roll numbers up from plant to company to group.',
      'Know every person you deal with at one customer.',
    ],
    steps: [
      'Click New account for a group or company.',
      'Use the + on a row to add a plant or subsidiary under it.',
      'Click a row’s contacts count to see, assign or add the people there.',
      'Click the rollup button to see totals that include everything beneath an account.',
    ],
    fields: [
      {
        name: 'Buyers & credit',
        text: 'Opens who may order on the re-order portal for a company, and its credit terms.',
      },
      { name: 'New account', text: 'Opens the form to add a company or group.' },
      {
        name: 'Total Accounts / Corporate Groups / Plants & Subsidiaries / Linked Contacts',
        text: 'Counts of all accounts, top-level groups, accounts under a parent, and contacts linked to any account.',
      },
      {
        name: 'Filter buttons',
        text: 'All Accounts, Corporate Groups, Plants & Subsidiaries, With Contacts or Needs Contacts (accounts with nobody linked yet).',
      },
      { name: 'Search box', text: 'Finds accounts by name.' },
      {
        name: 'Account',
        text: 'The account name, tagged Group (top level) or Plant (under a parent).',
      },
      { name: 'Industry', text: 'Its industry sector.' },
      { name: 'Location & Address', text: 'City, state and billing address.' },
      { name: 'Hierarchy', text: 'How many subsidiaries it has, its parent, or Independent.' },
      {
        name: 'Contacts',
        text: 'How many people are linked, with the total including plants beneath it. Click to open the contacts box.',
      },
      {
        name: 'Actions',
        text: 'Rollup, Customer 360, Buyers & credit, add a plant or subsidiary beneath it (up to the depth limit), Edit and Delete.',
      },
      {
        name: 'Contacts at … box',
        text: 'Lists the people at the account. Include contacts at subsidiaries adds those beneath it; Unlink removes a person from the account; See all on Contacts opens the list filtered to it.',
      },
      {
        name: 'Assign existing / Add new contact',
        text: 'Search your contacts and click Assign to link one to this account, or open the new contact form for it.',
      },
    ],
  },
  'contacts/accounts/new': ACCOUNT_FORM,
  'contacts/accounts/:accountId/edit': ACCOUNT_FORM,
  'contacts/accounts/credit': {
    benefits: [
      'Set who at a customer company may order on the re-order portal, and who approves.',
      'Keep its credit limit, payment terms and any hold in one place.',
    ],
    steps: [
      'Choose the customer company.',
      'Set each person’s role and click Save on their row.',
      'Set the credit limit, payment terms or a hold, then Save terms.',
      'Choose Done to go back to where you came from.',
    ],
    fields: [
      { name: 'Company', text: 'The customer account to set up. Its contacts are listed below.' },
      {
        name: 'Signs in with a password · Remove',
        text: 'Shown when the person has set a portal password. Remove clears it so they sign in by code again.',
      },
      {
        name: 'Role',
        text: 'Orders directly (orders go straight through), Needs approval (an approver must agree) or Approver (agrees to others’ orders).',
      },
      {
        name: 'Above ₹',
        text: 'For Needs approval: orders above this value need approval. Blank means every order does.',
      },
      { name: 'Save (per person)', text: 'Saves that person’s role and limit.' },
      {
        name: 'Owed / on order / available',
        text: 'What the company owes (from the ERP), what is on order, how overdue the oldest invoice is and how much credit is left.',
      },
      {
        name: 'Credit limit, ₹',
        text: 'Most the company may owe plus have on order. Blank means no limit.',
      },
      { name: 'Payment terms, days', text: 'Days the customer has to pay an invoice.' },
      {
        name: 'Flag orders when overdue by, days',
        text: 'New orders are flagged when an invoice is overdue by more than this.',
      },
      {
        name: 'On hold',
        text: 'Flags every new order from this company so someone talks to the customer first.',
      },
      {
        name: 'Reason (staff only)',
        text: 'Optional. Why the account is on hold. Customers do not see it.',
      },
      { name: 'Save terms', text: 'Saves the credit limit, terms and hold.' },
      { name: 'Done', text: 'Returns to the Customer 360 you came from, or to Accounts.' },
    ],
  },
  'contacts/accounts/:accountId/rollup': {
    benefits: [
      'See an account’s contacts, open and won enquiries and pipeline value together.',
      'Include every company and plant beneath it with one tick.',
    ],
    steps: [
      'Open Rollup on an account in Accounts.',
      'Tick Include subsidiaries in rollup to add the accounts beneath it.',
      'Open a key contact, the Account 360 or read its ERP ledger for the detail.',
    ],
    fields: [
      { name: 'Account 360', text: 'Opens the account’s Customer 360.' },
      { name: 'Back to Accounts', text: 'Returns to the Accounts list.' },
      {
        name: 'Include subsidiaries in rollup',
        text: 'Shown when the account has subsidiaries; adds all of them to every figure.',
      },
      { name: 'Contacts', text: 'People linked to the account.' },
      { name: 'Open Enquiries', text: 'Enquiries not yet won or lost.' },
      { name: 'Won Deals', text: 'Enquiries won.' },
      { name: 'Pipeline Value', text: 'Total value of open enquiries, in ₹.' },
      { name: 'Last activity', text: 'When anything was last recorded with this account.' },
      { name: 'Deal Stages Breakdown', text: 'How many deals are at each pipeline stage.' },
      {
        name: 'Key Contacts',
        text: 'The people at the account. Click a name to open their Customer 360.',
      },
      {
        name: 'ERP Ledger & Transactions',
        text: 'The balance and invoices from your ERP: invoice, date, due date, total and unpaid amount, with overdue ones marked.',
      },
    ],
  },
  'contacts/360': CUSTOMER_360,
  'contacts/:id/360': CUSTOMER_360,
  'contacts/accounts/:accountId/360': CUSTOMER_360,
  'contacts/:id/message': {
    benefits: [
      'Message one customer on WhatsApp, email or SMS from your workspace, logged in the inbox and on their timeline.',
      'Attach one of their orders, challans, invoices or receipts as a secure link.',
    ],
    steps: [
      'Choose how to send it, and for WhatsApp which of your numbers.',
      'Pick an approved template and fill its variables, or write free text inside an open WhatsApp conversation.',
      'Optionally attach an order, challan, invoice or payment receipt of the company (not on SMS): search by number, preview it, then Send message. You return to Customer 360.',
    ],
    tips: ['Outside WhatsApp’s 24-hour window only an approved template can be sent.'],
    fields: [
      { name: 'To', text: 'The customer the message goes to.' },
      { name: 'Send via', text: 'WhatsApp, Email or SMS.' },
      { name: 'WhatsApp number', text: 'Which of your WhatsApp numbers sends it.' },
      {
        name: 'Approved template',
        text: 'The template to send. Free text is offered only while the WhatsApp conversation is open.',
      },
      { name: 'Variable', text: 'The value for each placeholder in the template.' },
      { name: 'SMS template', text: 'For SMS, choose an approved SMS template.' },
      {
        name: 'Subject / Message',
        text: 'For email or free text: the subject line and the message.',
      },
      {
        name: 'Attach a sales document',
        text: 'Optional. Search an order, challan, invoice or receipt by number to send as a secure link. Not on SMS.',
      },
      { name: 'Preview / Remove', text: 'Opens the chosen document, or takes it off the message.' },
      {
        name: 'Put the document link in',
        text: 'For a template, which variable holds the document link.',
      },
      { name: 'Cancel', text: 'Goes back without sending.' },
      {
        name: 'Send message',
        text: 'Sends it and logs it in the inbox and on the timeline, then returns to Customer 360.',
      },
    ],
  },
  'contacts/duplicates': {
    benefits: [
      'One record per person, so customers are not messaged twice.',
      'History from both records is kept when you merge.',
      'Nothing merges without your confirmation.',
    ],
    steps: [
      'Look through the suggested pairs and why each was matched (phone, email or name).',
      'Click Review & merge, choose which record to keep, and check the preview.',
      'Confirm the merge, or click Not duplicates to stop that pair being suggested.',
    ],
    fields: [
      {
        name: 'Near-certain matches only',
        text: 'Hides possible duplicates and shows only pairs that are almost surely the same person.',
      },
      { name: 'Search box', text: 'Finds pairs by name, company or phone.' },
      { name: 'Near certain match / Possible duplicate', text: 'How confident the match is.' },
      { name: 'Reason pills', text: 'Why the pair was suggested: shared phone, email or name.' },
      {
        name: 'Record 1 / Record 2',
        text: 'Each contact’s name, company, phone, email, channels and when they were last active.',
      },
      { name: 'Not duplicates', text: 'Stops suggesting this pair.' },
      { name: 'Review & merge', text: 'Opens the merge box for the pair.' },
      {
        name: 'Record to keep',
        text: 'In the merge box, the contact that survives. The other is merged into it.',
      },
      { name: 'Field choices', text: 'Where both records differ, pick which value to keep.' },
      {
        name: 'Fields that will be filled from the merged contact',
        text: 'Empty fields on the kept record that take the other record’s value.',
      },
      {
        name: 'Channel Consent & Address Permissions',
        text: 'What consent the merged contact will have on each channel.',
      },
      {
        name: 'Confirm & merge contacts',
        text: 'Merges the two records. History from both is kept.',
      },
    ],
  },
  'contacts/exports/:id': {
    benefits: [
      'Download the contacts file you asked for once it is ready.',
      'See straight away if the export failed or the link has expired.',
    ],
    steps: [
      'Wait until the export shows Ready (the page checks by itself).',
      'Click Download before the link expires.',
    ],
    fields: [
      { name: '← Contacts', text: 'Back to the contact list.' },
      {
        name: 'File name',
        text: 'The export file, when it was asked for, how many contacts it holds and the time to download it by.',
      },
      { name: 'Status', text: 'Waiting to start, Being prepared, Ready, Failed or Expired.' },
      { name: 'Error', text: 'Why the export failed, if it did.' },
      { name: 'Download', text: 'Saves the file. Shown only when it is ready.' },
    ],
  },
  'account-health': {
    benefits: [
      'Know which customers are at risk before they leave.',
      'Every score shows its reasons, so you know what to fix.',
      'Scores update every night from what MNI Assist already records.',
    ],
    steps: [
      'Filter to At risk to see the customers who need attention first.',
      'Read the reasons under each customer, then open their Customer 360.',
      'Act on the biggest reason, for example an overdue ticket or an unpaid invoice.',
      'Use Tune scoring to change the points for each reason, or Restore defaults.',
    ],
    fields: [
      {
        name: 'Rescore now',
        text: 'Works out every score again straight away instead of waiting for the night.',
      },
      {
        name: 'Tune scoring',
        text: 'Opens the points for each reason: the starting score, the Healthy and Watch thresholds, and the plus or minus for messages, tickets, satisfaction, overdue invoices, renewals and quotes, with caps.',
      },
      {
        name: 'Restore defaults / Save and rescore',
        text: 'In Tune scoring: put the standard points back, or save yours and rescore everyone.',
      },
      {
        name: 'AMC Renewals Forecast',
        text: 'Maintenance contracts ending in the coming months: Likely Renewal value, Open Exposure and Projected Realisation %, with a bar per month.',
      },
      { name: 'Health band filter', text: 'All, At risk, Watch or Healthy, with counts.' },
      { name: 'Search box', text: 'Finds a customer by name.' },
      {
        name: 'Score',
        text: 'Out of 100. Everyone starts at 75; each reason adds or takes away points.',
      },
      { name: 'Band', text: 'Healthy, Watch or At risk, from the thresholds in Tune scoring.' },
      {
        name: 'Machines / AMC renewal exposure',
        text: 'How many machines the customer has and the value of AMCs up for renewal.',
      },
      { name: 'Reasons', text: 'Each thing that moved the score, with its points.' },
      { name: 'Customer 360 →', text: 'Opens the customer’s Customer 360.' },
    ],
  },
  compliance: {
    benefits: [
      'Customers have a legal right to see, correct or delete their data, or to stop your messages. This is where you answer them, within 30 days.',
      'Keeps the proof of when each request came in and how it was handled, in case a customer complains or a regulator asks.',
      'Old chats, recordings and exports are cleared on a schedule, so there is less data that could leak.',
      'Messaging only people who agreed protects your WhatsApp number’s quality rating.',
    ],
    steps: [
      'When a customer asks about their data by email, phone or in person, click Log a request straight away. The 30-day clock starts then. Opt-outs sent on WhatsApp are logged for you.',
      'Fulfil or Reject each request before its deadline. If it shows No match, check the phone or email for a typo; if you hold no data on them, reject it as no data held.',
      'Under Retention policies, set how many days each kind of data is kept and switch Enforced on. Consent records are never deleted, because they are your proof.',
      'If personal data gets out, click Log an incident at once. Then mark it Contained, record when the Board and the people affected were told, and Close it with what was done.',
    ],
    tips: [
      'Check Open requests every week. Amber means one is due within 7 days, red means one is past its deadline.',
      'Before a big campaign or a contact import, look at Suppressed and Consent records.',
    ],
    fields: [
      { name: 'Consent wording', text: 'Opens the exact consent notices contacts agree to.' },
      {
        name: 'Log an incident',
        text: 'Records a data breach: what happened, severity, when it was found, people affected and details.',
      },
      {
        name: 'Log a request',
        text: 'Records a request received by email, phone or post: the request type and the phone or email the requester gave.',
      },
      {
        name: 'Open requests',
        text: 'Requests not yet answered, with how many are past their deadline or due this week.',
      },
      { name: 'Open breaches', text: 'Data breaches not yet closed.' },
      { name: 'Consent records', text: 'Consents on record, kept as proof.' },
      {
        name: 'Suppressed',
        text: 'Contacts who cannot be messaged: opted out, invalid or blocked.',
      },
      {
        name: 'AI calls',
        text: 'The rules AI voice calls follow: the recording notice said after the greeting (Tell callers the call is recorded), calling hours, call opt-outs, masking of card, Aadhaar and PAN numbers, and how many days transcripts are kept.',
      },
      {
        name: 'Data-principal requests',
        text: 'Each request’s kind, requester, matched contact (No match if none), date received, SLA and who it is assigned to.',
      },
      { name: 'Assigned to', text: 'Pick the teammate handling the request, or Nobody.' },
      {
        name: 'Fulfil / Reject / Download',
        text: 'Answer the request, refuse it with a reason, or download the response sent to the requester.',
      },
      {
        name: 'Retention policies',
        text: 'For each data class, how many days it is kept, whether deletion is Enforced, and when it was last purged. Consent is never deleted.',
      },
      {
        name: 'Breach log',
        text: 'Each incident with severity, state, date found, people affected and whether the Board and the people were told.',
      },
      {
        name: 'Mark contained / Board notified / Principals notified / Close breach',
        text: 'Record each step of handling a breach, in order.',
      },
      {
        name: 'People affected',
        text: 'In Log an incident, how many people’s data was involved. 0 if none.',
      },
    ],
  },
  'compliance/dpdp': {
    benefits: [
      'See how ready you are for the DPDP Act, 2023.',
      'Most checks are filled in from what MNI Assist already records.',
      'Get a privacy notice draft, in English, Hindi and Marathi, to give your lawyer.',
    ],
    steps: [
      'Review each check and fix those not yet met.',
      'Fill in the business details: legal name, address, and grievance officer, email and phone.',
      'Describe what you use customer data for and who processes it for you, then Save and recheck.',
      'Have your lawyer review the notice, then publish it and add its link.',
    ],
    tips: ['This is a working checklist, not legal advice.'],
    fields: [
      {
        name: 'Ready · to fix · for your lawyer',
        text: 'How many checks are met, how many need fixing, and how many need a lawyer.',
      },
      {
        name: 'Checks',
        text: 'Each DPDP requirement with its status, grouped (for example Requests, retention & breaches).',
      },
      {
        name: 'Legal name of the business / Registered address',
        text: 'Your business as data fiduciary, used in the notice.',
      },
      {
        name: 'Grievance officer / email / phone',
        text: 'Who customers contact with a complaint about their data.',
      },
      {
        name: 'What you use customer data for',
        text: 'The purposes you collect data for, written into the notice.',
      },
      { name: 'Who processes it for you', text: 'Service providers that handle the data for you.' },
      {
        name: 'Published notice link',
        text: 'The web address where your final notice is published.',
      },
      {
        name: 'Date a lawyer last reviewed the notice',
        text: 'When the notice was last checked by a lawyer.',
      },
      { name: 'Save and recheck', text: 'Saves the details and runs the checks again.' },
      {
        name: 'Privacy notice draft',
        text: 'A notice built from your details. Choose the language (English, हिन्दी, मराठी) and Copy text to give your lawyer.',
      },
    ],
  },
  'compliance/consent-text': {
    benefits: [
      'Keep the exact wording each contact agreed to, as DPDP requires.',
      'Show consent notices in the contact’s own language.',
    ],
    steps: [
      'Pick the notice and language, write the wording, and save it as a draft.',
      'Publish it when final: it replaces the version shown until now.',
      'To change published wording, start a new version from it.',
    ],
    tips: [
      'A published version can’t be edited: consents already given stay tied to the words they were shown.',
    ],
    fields: [
      { name: '← Compliance', text: 'Back to Compliance.' },
      {
        name: 'Notice',
        text: 'Which notice: Marketing messages, WhatsApp opt-in, Website forms, Lead ads or Call recording.',
      },
      {
        name: 'Or another notice key',
        text: 'A name for a notice of your own, e.g. dealer-portal.',
      },
      {
        name: 'Language',
        text: 'English, Hindi, Marathi, Gujarati, Tamil, Telugu, Kannada or Bengali.',
      },
      { name: 'Notice (what you collect and why)', text: 'The main wording the contact reads.' },
      {
        name: 'Purposes (what the contact is agreeing to)',
        text: 'What they are giving consent for.',
      },
      { name: 'Agree button wording', text: 'The text on the agree button, e.g. I agree.' },
      {
        name: 'How to withdraw',
        text: 'How they can take consent back, e.g. Reply STOP at any time.',
      },
      {
        name: 'Save as draft / Save draft',
        text: 'Keeps the wording without showing it to anyone.',
      },
      {
        name: 'Versions',
        text: 'Every version of the notice with its status: Draft, Shown to contacts or Retired.',
      },
      { name: 'Edit / Publish', text: 'Change a draft, or make it the version contacts see.' },
      {
        name: 'New version from this',
        text: 'Starts a new draft copied from a published version.',
      },
      { name: 'Retire', text: 'Stops a version being shown.' },
    ],
  },
  tasks: {
    benefits: [
      'Never miss a follow-up. You are reminded before each task is due.',
      'Finished tasks show on the deal’s timeline.',
      'See your own tasks, or everyone’s.',
    ],
    steps: [
      'Type a task in the quick box and press Enter, or click New task to add a due date, priority, assignee and links to contacts, accounts, leads, quotations and other records.',
      'Choose how the reminder reaches the assignee: the bell, plus email, WhatsApp or SMS.',
      'Use Share to send a task to colleagues on WhatsApp.',
      'Switch between Mine and Everyone. Tick a task when it is done.',
    ],
    fields: [
      { name: 'New task', text: 'Opens the task form.' },
      {
        name: 'Overdue / Due Today / This Week / No Due Date / Done (7d)',
        text: 'How many tasks fall in each group; done counts the last 7 days.',
      },
      {
        name: 'Quick add box',
        text: 'Type what needs doing and press Enter or Add Task to save it at once.',
      },
      {
        name: 'Mine / Everyone',
        text: 'Your tasks only, or the whole team’s (if you may see them).',
      },
      { name: 'Search box', text: 'Finds tasks by title, contact or deal.' },
      { name: 'Show finished tasks', text: 'Shows done tasks as well.' },
      { name: 'Tick box', text: 'Marks the task done.' },
      { name: 'High Priority', text: 'Shown on tasks marked high priority.' },
      {
        name: 'Share',
        text: 'Sends the task to colleagues on WhatsApp or email, with an optional note.',
      },
      { name: 'Edit', text: 'Opens the task to change it.' },
      { name: 'What has to be done', text: 'In the form: the task title.' },
      { name: 'Due', text: 'Optional due date and time. Needed for reminders and repeats.' },
      {
        name: 'Priority / Who does it',
        text: 'How urgent it is, and the teammate it is assigned to.',
      },
      {
        name: 'Remind them',
        text: 'No reminder, when it is due, 15 minutes, 1 hour or 1 day before.',
      },
      {
        name: 'Remind them by',
        text: 'The bell always; add email, WhatsApp or SMS. WhatsApp and SMS need approved templates and mobile numbers on user profiles.',
      },
      {
        name: 'Repeat',
        text: 'Makes the task repeat. When a repeating task is finished, the next one is made.',
      },
      {
        name: 'Linked to',
        text: 'The records the task is about: choose the kind of record and search for it.',
      },
      { name: 'Notes', text: 'Optional details.' },
      { name: 'Cancel task / Delete', text: 'Cancel keeps it as cancelled; Delete removes it.' },
    ],
  },
  meetings: {
    benefits: [
      'Schedule meetings around everyone’s availability.',
      'Accept, decline and record outcomes in one place.',
      'Add any meeting to your own calendar app.',
    ],
    steps: [
      'Click Schedule, or click an empty slot in the calendar, then add people and pick a time (or a suggested free time).',
      'Switch Day, Week, Month or Agenda and move through dates. Switch between Mine and Everyone.',
      'Link it to the contacts, leads, quotations and other records it is about, and choose email, WhatsApp or SMS reminders (for the customer too, if you like).',
      'Open a meeting to Accept, Decline, Edit, Share with colleagues or add it to your calendar.',
      'Afterwards, Mark done or No-show so the history is accurate.',
    ],
    fields: [
      { name: 'Import iCal', text: 'Choose an .ics calendar file to bring its meetings in.' },
      { name: 'Schedule', text: 'Opens the form to schedule a new meeting.' },
      {
        name: 'Mine / Everyone',
        text: 'Your meetings only, or the whole team’s (if you may see them).',
      },
      { name: 'Show cancelled', text: 'Shows cancelled meetings on the calendar too.' },
      {
        name: 'Calendar',
        text: 'Day, Week, Month or Agenda view. Each meeting shows its time, title, kind and number of people; Reply means you have not answered yet.',
      },
      {
        name: 'Meeting details',
        text: 'Status, kind, where, link, organiser, customer, linked records, notes and outcome, with who is attending and their answers.',
      },
      { name: 'Will you be there? Accept / Decline', text: 'Your answer to the invitation.' },
      { name: 'Join', text: 'Opens the online meeting link.' },
      { name: 'Share with colleagues', text: 'Sends the meeting to colleagues.' },
      { name: 'Email / WhatsApp / Copy details', text: 'Share the meeting details yourself.' },
      {
        name: 'Google Calendar / Outlook / Microsoft 365 / download',
        text: 'Add the meeting to your own calendar.',
      },
      { name: 'Edit', text: 'Change the meeting.' },
      { name: 'No-show', text: 'Records that the customer did not turn up.' },
      { name: 'Done', text: 'Asks What came of it (optional), then Mark done.' },
      { name: 'Cancel', text: 'Asks why (optional; everyone is told), then Cancel the meeting.' },
    ],
  },
  reminders: {
    benefits: [
      'See every follow-up reminder that will go to customers, planned from installed machines and quotations.',
      'Stop or move a reminder that would arrive at the wrong time.',
    ],
    steps: [
      'Choose which reminders to show.',
      'Click Plan reminders to plan reminders for everything due in the coming days.',
      'Click Reschedule to move one, or Halt to stop it with a reason.',
    ],
    fields: [
      { name: 'Show', text: 'Scheduled, Halted, Failed, Sent or All.' },
      {
        name: 'Plan reminders',
        text: 'Choose an approved message template, how many days ahead to look and how many days before to remind (e.g. 30, 7). Running it again never doubles a reminder.',
      },
      {
        name: 'Reminder',
        text: 'What it is about and the customer, the machine if any, when it is due and when it was sent.',
      },
      { name: 'State', text: 'Scheduled, Sent, Halted (with the reason) or Failed.' },
      { name: 'Reschedule', text: 'Pick a new date and time, then Move.' },
      { name: 'Halt', text: 'Stops the reminder. The reason you give is kept with it.' },
      { name: 'Show more', text: 'Loads more reminders.' },
    ],
  },
  notifications: {
    benefits: [
      'One list of everything that needs your attention.',
      'Critical items, such as a stalled campaign or a rejected template, stand out.',
      'Clear items as you deal with them.',
    ],
    steps: [
      'Filter to Critical to see urgent items first.',
      'Open an item to go to the screen where you can fix it.',
      'Click Mark read, or Mark all read when you are done.',
    ],
    fields: [
      { name: 'Mark all read', text: 'Marks every notification read. Shown while any are unread.' },
      {
        name: 'WhatsApp alert template',
        text: 'Whether the template used for alerts on WhatsApp is Approved, Waiting for Meta, Rejected or paused, or Not added yet. Open Templates to fix it.',
      },
      {
        name: 'All / Unread / Critical',
        text: 'Which notifications to show, with counts of unread and critical ones.',
      },
      {
        name: 'Email failed',
        text: 'Shown when the email copy of a notification could not be sent.',
      },
      { name: 'Open', text: 'Goes to the screen where you can deal with it.' },
      { name: 'Mark read', text: 'Marks one notification read.' },
    ],
  },
  'whats-new': {
    benefits: [
      'See what has shipped lately, newest first.',
      'Each change says what you can now do, with a link to the screen.',
    ],
    steps: [
      'Read the latest release at the top.',
      'Select Open beside a change to go straight to the feature.',
    ],
    fields: [
      { name: 'Release', text: 'A group of changes released together, with its date.' },
      { name: 'Change', text: 'What you can now do.' },
      { name: 'Open', text: 'Goes to the screen where the change is.' },
    ],
  },
};
