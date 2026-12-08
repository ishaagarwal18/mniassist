import type { HelpTopic } from '../help-topics';

const VENDOR_360: HelpTopic = {
  summary:
    'One supplier on one screen: profile, bank and lead time, what you have bought and paid, quality, MSME dues, and their latest orders, receipts, bills and debit notes.',
  benefits: [
    'Purchase orders, receipts, bills and debit notes for one vendor, on one screen.',
    'Shows what you owe, anything past the MSME 45-day limit and how much of their goods passed QC.',
    'Start a new order, goods receipt, bill or debit note with the supplier already filled in.',
  ],
  steps: [
    'Type part of a vendor’s name, GSTIN, phone or contact person in the search box at the top, then pick them from the list (arrow keys and Enter work too).',
    'Check the warnings first: blacklisted, or money unpaid for more than 45 days.',
    'Use Create for to raise a purchase order, inward GRN, vendor bill or debit note for this supplier.',
    'Everything about this supplier opens each related screen on just this vendor: orders, receipts, bills, debit notes, stock and finance.',
    'On the screen you opened, the breadcrumb Vendor 360 · <vendor> brings you back here.',
  ],
  tips: [
    'Record the supplier’s Udyam number so the MSME 45-day rule is tracked for them.',
    'The record tabs show the latest few; use the “All … from this supplier” link for the full list.',
  ],
  fields: [
    {
      name: 'Find a supplier',
      text: 'Search by name, GSTIN, phone or contact person. Shows the first matches; type more to narrow it down.',
    },
    { name: 'New vendor', text: 'Opens the new supplier form.' },
    {
      name: 'Blacklisted',
      text: 'This supplier is blocked: no new purchase orders can be raised for them. The reason is shown in the warning.',
    },
    {
      name: 'MSME badge',
      text: 'The supplier’s MSME category (micro, small, medium) or that they are not an MSME, from their record.',
    },
    {
      name: 'GSTIN · PAN · Udyam',
      text: 'Their GST number (Unregistered when blank), PAN and Udyam registration number.',
    },
    { name: 'Contact', text: 'Contact person, phone and email from the supplier record.' },
    {
      name: 'Payment & delivery',
      text: 'Bank name with a masked account number, IFSC, and the usual lead time in days.',
    },
    {
      name: 'Edit supplier',
      text: 'Opens the supplier form to change their details or blacklist them.',
    },
    {
      name: 'Unpaid for more than 45 days',
      text: 'Money owed past 45 days. For MSMEs, Section 16 of the MSMED Act adds compound interest at three times the RBI rate; Review overdue bills opens them.',
    },
    {
      name: 'Purchased',
      text: 'Total value bought from this supplier, with the number of purchase orders.',
    },
    { name: 'Paid', text: 'Total paid to them, and the share of what they billed.' },
    {
      name: 'Outstanding',
      text: 'What you still owe after TDS, and how much of it is over 45 days.',
    },
    {
      name: 'Quality accepted',
      text: 'Share of received goods that passed QC, across all their goods receipts.',
    },
    {
      name: 'Create for',
      text: 'Purchase order, Inward GRN, Vendor bill or Debit note, opened with this supplier filled in. Only the ones your role allows show.',
    },
    {
      name: 'Bills tab',
      text: 'Latest bills: supplier invoice, 3-way match, GSTR-2B result, total, balance due with due date, and status. Open shows the bill.',
    },
    {
      name: 'Goods receipts tab',
      text: 'Latest GRNs: gate entry, purchase order, challan, vehicle, QC result and status.',
    },
    {
      name: 'Purchase orders tab',
      text: 'Latest orders: date ordered, expected date, items, value and status.',
    },
    {
      name: 'Debit notes tab',
      text: 'Latest debit notes: date issued, reason, amount and status.',
    },
    {
      name: 'Everything about this supplier',
      text: 'Links grouped as Supplier record, Buying, Receiving & quality, Payables and Finance & documents, each opening that screen for this supplier, with a count where there is one.',
    },
  ],
};

/** Help topics with field details for the purchasing screens. Merged over the base topics in help-topics.ts. */
export const PURCHASING_TOPICS: Readonly<Record<string, HelpTopic>> = {
  stock: {
    benefits: [
      'See on hand, held, available and on order for every part, at every location.',
      'Every change is a movement, so the history explains every figure.',
      'Track parts by batch or serial number and trace any number to where it went.',
    ],
    steps: [
      'Use Receive stock for a delivery, or Import to load your opening stock from a CSV.',
      'On a part’s row use Issue, Adjust or Count to record what happened, with a reason.',
      'Set a Minimum on parts you must not run out of; they show as Low and appear in reorder suggestions.',
      'Open History on a part to see every movement and the balance after each.',
    ],
    tips: [
      'Parts on an open re-order request are held until the quotation is won or lost.',
      'Change a part’s tracking only while none is in stock: count it to zero first.',
      'If your workspace keeps stock in Tally or SAP, choose that in Settings so you don’t keep two records.',
    ],
    fields: [
      {
        name: 'Trace a number',
        text: 'Finds every movement for a batch or serial number, so you can see which customer it went to.',
      },
      {
        name: 'Import',
        text: 'Loads a CSV with part_number and quantity columns. Choose whether it is a count (sets the quantity) or a delivery (adds to it); rows with a problem are skipped.',
      },
      { name: 'Receive stock', text: 'Records goods coming in for any catalogue part.' },
      {
        name: 'Settings',
        text: 'Where stock is kept (here, in Tally or SAP, or not at all), the default location, whether a won quotation issues its parts, and your locations.',
      },
      {
        name: 'Read stock now',
        text: 'Shown when stock is kept in the ERP: reads its stock now. Rows that don’t match a catalogue part number aren’t shown to customers.',
      },
      { name: 'Part number or name', text: 'Filters the list as you type.' },
      {
        name: 'Below minimum only',
        text: 'Shows only parts whose available stock is below their minimum.',
      },
      {
        name: 'Part',
        text: 'Part number and name, with a chip when it is tracked by batch or serial.',
      },
      { name: 'On hand', text: 'Quantity physically in stock across all locations.' },
      { name: 'Held', text: 'Quantity reserved for open re-order requests.' },
      { name: 'Available', text: 'On hand less held. Marked Low when below the minimum.' },
      {
        name: 'On order',
        text: 'Quantity on purchase orders that have been sent and not yet received.',
      },
      {
        name: 'Value',
        text: 'Stock value at moving average cost, with the average cost per unit.',
      },
      {
        name: 'By location',
        text: 'Available quantity at each location, with its minimum where set; red when that location is low.',
      },
      {
        name: 'Receive · Issue · Adjust · Count',
        text: 'Record a delivery, a use, a correction (e.g. −2 for damaged, 3 for found) or a stocktake figure for the part.',
      },
      {
        name: 'Move',
        text: 'Moves stock from one location to another (shown when you have more than one location). Batch and serial numbers move with the units; you can’t move more than is on hand. History shows it as Moved out and Moved in.',
      },
      {
        name: 'Minimum',
        text: 'The level below which the part is flagged Low. Leave blank for no alert.',
      },
      {
        name: 'Tracking',
        text: 'Choose none, batch (shelf-life items) or serial number (drives, controllers, anything under warranty).',
      },
      {
        name: 'Batches / Serials',
        text: 'Lists the batches or serials in stock, where they are, expiry and when received. Click a number to trace it.',
      },
      {
        name: 'History',
        text: 'Every movement on the part: when, what, where, the change and the balance after.',
      },
      {
        name: 'Location',
        text: 'In the movement dialog: which location the stock moves in or out of. Required.',
      },
      {
        name: 'Cost per unit, ₹ before GST',
        text: 'Optional on Receive. When given, it moves the part’s average cost.',
      },
      {
        name: 'Serial numbers / Batch number',
        text: 'For tracked parts. On receive, one serial per unit; on issue, leave blank and the oldest serials or soonest-expiry batch go first.',
      },
      {
        name: 'Expiry',
        text: 'Optional batch expiry on receive. Expired batches are marked in the batch list.',
      },
      {
        name: 'Reason',
        text: 'Why the stock moved. Required for an adjustment (damage, return, correction); optional otherwise.',
      },
    ],
  },
  'stock/planning': {
    summary:
      'Projects every stocked part forward: how fast it is used, how long the stock in hand and on order lasts, the day it runs out, and what to order now to stay covered through the supplier’s lead time.',
    benefits: [
      'See stock-outs coming weeks ahead, not when a customer is waiting.',
      'Order the right quantity: enough for the lead time, a safety buffer and the next month, not a guess.',
      'Spot money tied up in parts nobody has used for months, and in more stock than you will need.',
    ],
    steps: [
      'Start with the parts marked Out and Order now; the list is sorted by urgency.',
      'Pick a part to see its projected balance week by week against its reorder point.',
      'Adjust the assumptions (usage window, safety days, cover) to match how you buy.',
      'Raise the purchase orders from Purchasing; parts on order count as soon as the order is sent.',
    ],
    tips: [
      'Usage is what was issued from stock in the window. A part sold without being issued from stock looks unused.',
      'Lead time comes from the supplier of the part’s latest purchase order; set it on the supplier.',
    ],
    fields: [
      {
        name: 'Usage measured over',
        text: 'How many past days of stock issues are used to work out the daily usage.',
      },
      { name: 'Project ahead', text: 'How many days forward the balance is projected.' },
      { name: 'Safety buffer', text: 'Extra days of usage kept in hand on top of the lead time.' },
      {
        name: 'Each order covers',
        text: 'How many days of usage the suggested order quantity should last after it arrives.',
      },
      { name: 'Lead time if unknown', text: 'Used when the part’s supplier has no lead time set.' },
      { name: 'Out of stock · Order now · Order soon', text: 'How many parts are in each state.' },
      { name: 'Suggested buying', text: 'Total value of all suggested orders.' },
      { name: 'Idle stock', text: 'Value of stock not used in the usage window.' },
      {
        name: 'Show filters',
        text: 'Needs attention, All parts, or one status: Out of stock, Order now, Order soon, Healthy, Overstock, Not used lately.',
      },
      { name: 'Part', text: 'Part number and name. Click the row to see its projection.' },
      {
        name: 'Status',
        text: 'Out of stock, Order now, Order soon, Healthy, Overstock or Not used lately.',
      },
      { name: 'Available', text: 'Stock that is not held for a request.' },
      { name: 'On order', text: 'Quantity on sent purchase orders, with the next arrival date.' },
      { name: 'Use / day', text: 'Average daily usage, with the trend (▲ rising, ▼ falling).' },
      { name: 'Lasts', text: 'Days the available and on-order stock lasts at this rate.' },
      { name: 'Runs out', text: 'The day stock runs out at this rate; highlighted when soon.' },
      { name: 'Lead', text: 'Supplier lead time in days.' },
      {
        name: 'Reorder at',
        text: 'The level at which you should order: usage over the lead time plus the safety buffer.',
      },
      {
        name: 'Order qty',
        text: 'What to order now to cover the lead time, the buffer and the cover days.',
      },
      { name: 'Order value', text: 'Order qty at the part’s cost.' },
      {
        name: 'Projection chart',
        text: 'The picked part’s projected balance week by week against its reorder point, with a one-line explanation.',
      },
    ],
  },
  purchasing: {
    benefits: [
      'Raise purchase orders and receive them straight into stock at their cost.',
      'Reorder suggestions show what is below minimum, counting what is already on order.',
      'All your suppliers, with what you owe each, in one list.',
    ],
    steps: [
      'Click New order, or start one from the Reorder suggestions tab.',
      'Save it as a draft, then click Mark sent once it has gone to the supplier; it now counts as on order.',
      'When the goods arrive, click Receive and enter what arrived.',
      'Use the Suppliers tab to find, add or edit suppliers.',
    ],
    tips: [
      'Stock is valued at moving average cost, like Tally’s Average Cost and SAP Business One’s Moving Average.',
      'Receiving here updates stock straight away; use Goods receipts (GRN) when goods must pass QC first.',
    ],
    fields: [
      { name: 'New supplier', text: 'Opens the new supplier form.' },
      { name: 'New order', text: 'Opens a new purchase order.' },
      {
        name: 'Orders tab',
        text: 'Every purchase order with its value, what is still to come and its status.',
      },
      { name: 'Order', text: 'Order reference, date and the location it is received into.' },
      { name: 'Supplier', text: 'Who the order is with.' },
      { name: 'Expected', text: 'When the goods are due.' },
      { name: 'Value', text: 'Order value before GST.' },
      {
        name: 'To come',
        text: 'For each part, the quantity still outstanding of the quantity ordered.',
      },
      { name: 'Status', text: 'Draft, Sent, Part received, Received or Cancelled.' },
      { name: 'Edit', text: 'Changes a draft order. Only drafts can be edited.' },
      {
        name: 'Mark sent',
        text: 'Records that a draft has gone to the supplier; its parts now count as on order.',
      },
      {
        name: 'Receive',
        text: 'For sent or part-received orders: enter what arrived. It goes into stock at the order’s price and moves each part’s average cost.',
      },
      {
        name: 'Cancel',
        text: 'Cancels a draft or sent order; its parts no longer count as on order. Can’t be undone.',
      },
      {
        name: 'Reorder suggestions tab',
        text: 'Parts below their minimum, counting what is on order. The suggestion brings each back to twice its minimum.',
      },
      { name: 'Buy', text: 'Suggested quantity to order.' },
      { name: 'Last bought', text: 'Supplier and price of the part’s last purchase.' },
      {
        name: 'Start an order for these',
        text: 'Opens a new order with the suggested parts and quantities filled in.',
      },
      {
        name: 'Suppliers tab',
        text: 'Search by name, GSTIN, phone, email or contact; sort by name, most owed or newest; filter All, Active, Not in use or Blacklisted; tick to show only suppliers you owe.',
      },
      { name: 'We owe', text: 'Unpaid balance on the supplier’s bills.' },
      { name: 'Vendor 360 / Edit', text: 'Open the supplier’s Vendor 360 or edit their record.' },
      {
        name: 'Arrived',
        text: 'In the Receive dialog: quantity that arrived on each line. Serial numbers, batch and expiry are optional for tracked parts.',
      },
      { name: 'Supplier’s invoice or delivery note', text: 'Optional reference for the receipt.' },
    ],
  },
  'purchasing/suppliers/new': {
    benefits: [
      'Keep each supplier’s contact, addresses and bank account in one place.',
      'A blacklisted supplier can no longer be ordered from.',
    ],
    steps: [
      'Enter the name, GSTIN and lead time.',
      'Add the primary contact, billing and shipping addresses and bank details.',
      'Click Add supplier.',
    ],
    tips: ['Check bank details against the supplier’s cancelled cheque before the first payment.'],
    fields: [
      { name: 'Name', text: 'As printed on their invoices. Required.' },
      { name: 'GSTIN', text: 'Optional. A GSTIN has 15 characters, like 27AABCU9603R1ZM.' },
      {
        name: 'Lead time, days',
        text: 'Usual days from order to delivery. Used for expected dates on orders and in stock planning.',
      },
      {
        name: 'In use',
        text: 'When ticked, the supplier is offered on new orders, receipts and bills. Clear it for suppliers you no longer use.',
      },
      {
        name: 'Contact name · Designation',
        text: 'The person you deal with for orders and dispatch.',
      },
      { name: 'Phone · Email', text: 'How to reach the contact. The email must be valid.' },
      { name: 'Billing address', text: 'As on their tax invoice.' },
      {
        name: 'Shipping address',
        text: 'Where goods are dispatched from. Tick Same as billing address to copy it.',
      },
      { name: 'Account holder name · Bank name · Branch', text: 'Where payments are sent.' },
      {
        name: 'Account number · IFSC',
        text: 'Give both or neither; one without the other is refused.',
      },
      { name: 'Remarks', text: 'Notes for your team, such as payment terms or certifications.' },
      {
        name: 'Blacklist this supplier',
        text: 'Stops new purchase orders and leaves them out of supplier lists on orders, receipts, bills and debit notes. Their history stays.',
      },
      { name: 'Reason', text: 'Required when blacklisting, so others know why.' },
      { name: 'Add supplier', text: 'Saves the supplier.' },
    ],
  },
  'purchasing/suppliers/:id/edit': {
    benefits: [
      'Update a supplier’s contact, addresses, bank account and remarks.',
      'Blacklist a supplier to stop new purchase orders while keeping their history.',
    ],
    steps: [
      'Change the contact, addresses, bank details or remarks as needed.',
      'To stop buying from them, tick Blacklist and give the reason, then click Save changes.',
    ],
    tips: ['Blacklisting keeps their history but stops new purchase orders.'],
    fields: [
      { name: 'Name', text: 'As printed on their invoices. Required.' },
      { name: 'GSTIN', text: 'Optional. A GSTIN has 15 characters, like 27AABCU9603R1ZM.' },
      {
        name: 'Lead time, days',
        text: 'Usual days from order to delivery. Used for expected dates on orders and in stock planning.',
      },
      {
        name: 'In use',
        text: 'Clear it to stop offering the supplier on new orders, receipts and bills without blacklisting them.',
      },
      {
        name: 'Contact name · Designation · Phone · Email',
        text: 'The person you deal with for orders and dispatch. The email must be valid.',
      },
      {
        name: 'Billing address · Shipping address',
        text: 'Billing as on their tax invoice; shipping where goods are dispatched from. Same as billing address copies it.',
      },
      {
        name: 'Bank details',
        text: 'Account holder, bank, account number, IFSC and branch. Account number and IFSC must be given together.',
      },
      { name: 'Remarks', text: 'Notes for your team.' },
      {
        name: 'Blacklist this supplier',
        text: 'Stops new purchase orders and hides them from supplier lists on new documents. Their history stays.',
      },
      { name: 'Reason', text: 'Required when blacklisting.' },
      { name: 'Save changes', text: 'Saves the supplier.' },
    ],
  },
  'purchasing/orders/new': {
    benefits: [
      'Order parts from a supplier at the agreed price.',
      'From Vendor 360, the supplier is filled in and you return to their Vendor 360.',
    ],
    steps: [
      'Check the supplier, the store it is delivered to and the expected date.',
      'Search the catalogue to add parts, or add the parts below minimum stock in one click.',
      'Click Save draft order, then mark it sent from Purchasing once it has gone out.',
    ],
    tips: ['GST isn’t added on the order; it comes on the supplier’s bill.'],
    fields: [
      {
        name: 'Supplier',
        text: 'Who you are ordering from. Required. Blacklisted suppliers aren’t listed.',
      },
      { name: 'Receive into', text: 'The store the goods go into. Blank uses the default store.' },
      { name: 'Expected', text: 'Optional. Blank works it out from the supplier’s lead time.' },
      { name: 'Note to supplier', text: 'Optional, e.g. deliver with test certificates.' },
      {
        name: 'Add them',
        text: 'Adds the parts last bought from this supplier that are below minimum stock.',
      },
      { name: 'Part', text: 'Part number and name from the catalogue.' },
      { name: 'Quantity', text: 'How many to order. Required.' },
      { name: '₹ each', text: 'Agreed price per unit before GST. Required.' },
      { name: 'Amount', text: 'Quantity × price for the line.' },
      {
        name: 'Add a part',
        text: 'Search the catalogue by part number or name and pick one to add a line.',
      },
      { name: 'Order value', text: 'Total of all lines before GST.' },
      {
        name: 'Save draft order',
        text: 'Saves the order as a draft. Mark it sent from Purchasing once it has gone to the supplier.',
      },
    ],
  },
  'purchasing/orders/:id/edit': {
    benefits: [
      'Change a draft order before it goes to the supplier.',
      'Parts, quantities, prices, delivery store and date stay editable until it is sent.',
    ],
    steps: [
      'Change the supplier, delivery details or parts as needed.',
      'Click Save changes, then mark it sent from Purchasing once it has gone out.',
    ],
    tips: ['Only draft orders can be edited; a sent order opens with a message instead.'],
    fields: [
      {
        name: 'Supplier',
        text: 'Who you are ordering from. Required. Click Change to pick another.',
      },
      { name: 'Receive into', text: 'The store the goods go into.' },
      { name: 'Expected', text: 'Optional. Blank works it out from the supplier’s lead time.' },
      { name: 'Note to supplier', text: 'Optional instructions for the supplier.' },
      {
        name: 'Quantity · ₹ each',
        text: 'How many and the price per unit before GST, per line. Both required.',
      },
      { name: 'Add a part', text: 'Search the catalogue to add another line.' },
      { name: 'Remove', text: 'Removes a line from the order.' },
      { name: 'Order value', text: 'Total before GST.' },
      { name: 'Save changes', text: 'Saves the draft.' },
    ],
  },
  'purchasing/bills/new': {
    benefits: [
      'Record a supplier’s tax invoice with GST and TDS worked out for you.',
      'Linked to the goods receipt, it is matched against what was ordered and accepted.',
    ],
    steps: [
      'Upload the supplier’s invoice (PDF or photo) to fill the form, or pick the supplier and enter the invoice details.',
      'Pick the goods receipt; its accepted items and order rates fill in.',
      'Check the rates and GST, then click Save bill and approve it from Vendor bills.',
    ],
    tips: [
      'MSME suppliers must be paid within 45 days of acceptance.',
      'Check every field the AI filled in against the bill before saving.',
    ],
    fields: [
      {
        name: 'Upload the bill',
        text: 'Drop or choose a PDF or photo of the supplier’s invoice; the AI reads it and fills in the form for you to check.',
      },
      { name: 'Supplier', text: 'Who billed you. Required.' },
      { name: 'Supplier GSTIN', text: 'Optional; from the supplier record or the bill.' },
      { name: 'Supply type', text: 'Same state charges CGST + SGST; other state charges IGST.' },
      { name: 'Supplier invoice no.', text: 'As printed on their invoice. Required.' },
      {
        name: 'Invoice date · Due date',
        text: 'Both required. For MSME suppliers the due date should be within 45 days.',
      },
      {
        name: 'TDS',
        text: 'Section withheld from the payment: 194Q goods 0.1%, 194C job work 1% or 2%, 194J technical 2% or professional 10%, or No TDS.',
      },
      {
        name: 'Receive goods (GRN)',
        text: 'Optional. Picking a receipt fills in its accepted items, for the 3-way match.',
      },
      { name: 'Purchase order', text: 'Optional order reference the bill is against.' },
      { name: 'Reverse charge', text: 'Tick when you, not the supplier, pay the GST.' },
      {
        name: 'Billed items',
        text: 'Part name, part no., description, HSN, quantity, rate before GST, discount %, GST rate and taxable value per line. Quantity and rate are required.',
      },
      {
        name: 'Add item',
        text: 'Adds a new catalogue item (part name, part number, HSN, GST, purchase and selling price) so you can pick it on later documents.',
      },
      {
        name: 'Totals',
        text: 'Taxable value, IGST or CGST and SGST, invoice total, less TDS, and net payable.',
      },
      { name: 'Remarks', text: 'Optional note on the bill.' },
      {
        name: 'Save bill',
        text: 'Saves the bill. Approve it from Vendor bills or the bill’s page before paying.',
      },
    ],
  },
  'purchasing/bills/:id': {
    benefits: [
      'Everything about one supplier bill: invoice, PO and GRN links, tax, lines and payments.',
      'Approve, pay or cancel it here, each with a confirmation first.',
    ],
    steps: [
      'Check the 3-way match and the lines.',
      'Click Approve, then Pay to record the bank transfer against it.',
    ],
    tips: ['A bill with payments recorded can no longer be cancelled.'],
    fields: [
      { name: 'Status', text: 'Draft, Pending approval, Approved, Part paid, Paid or Cancelled.' },
      {
        name: '3-way match',
        text: '3-way matched, Rate differs from PO, Qty differs from GRN, Match overridden or Match pending.',
      },
      {
        name: 'GSTR-2B',
        text: 'Whether the bill appears in your GSTR-2B: In GSTR-2B, Missing, Tax differs, or not checked. Decides whether you can claim the input credit.',
      },
      {
        name: 'Invoice total · TDS withheld · Paid · Balance due',
        text: 'What the bill is for, what you keep back as TDS, what has been paid, and what is left.',
      },
      {
        name: 'Invoice & links',
        text: 'Invoice and due dates, and the purchase order and goods receipt it is matched to; click the GRN to open it.',
      },
      {
        name: 'Tax',
        text: 'Taxable value, IGST or CGST + SGST, TDS section and rate, and whether reverse charge applies.',
      },
      {
        name: 'Billed items',
        text: 'Part no., description, HSN, quantity, rate, taxable value, GST and total per line.',
      },
      {
        name: 'Payments',
        text: 'Each payment’s date, mode, reference, TDS certificate and amount.',
      },
      {
        name: 'Record a payment',
        text: 'Amount and UTR / reference are required; choose the mode (NEFT / RTGS, UPI, Cheque, Cash) and date; TDS certificate and remarks are optional.',
      },
      {
        name: 'Approve',
        text: 'For draft or pending bills. The net payable becomes due to the supplier.',
      },
      {
        name: 'Pay',
        text: 'For approved or part-paid bills with a balance: opens the payment form.',
      },
      { name: 'Mark GSTR-2B reconciled', text: 'Records that the bill was found in your GSTR-2B.' },
      {
        name: 'Cancel bill',
        text: 'Cancels an unpaid bill so it can no longer be paid. Can’t be undone.',
      },
    ],
  },
  'purchasing/debit-notes/:id': {
    benefits: [
      'Everything about one debit note: reason, bill and GRN, items and GST.',
      'Issue it, mark it settled or cancel it here, each with a confirmation first.',
    ],
    steps: [
      'Check the reason, items and total.',
      'Click Issue to supplier; once they adjust or refund it, click Mark settled.',
    ],
    tips: ['Once issued it is final: it can only be settled or cancelled.'],
    fields: [
      { name: 'Status', text: 'Draft, Issued (awaiting settlement), Settled or Cancelled.' },
      { name: 'Reason', text: 'Why the supplier is debited, with any remarks.' },
      {
        name: 'Against',
        text: 'The vendor bill and goods receipt it is against (click to open), and whether the supply is same state or other state.',
      },
      { name: 'Amount', text: 'Taxable value, IGST or CGST + SGST, and the debit total.' },
      {
        name: 'Items debited',
        text: 'Part no., description, quantity, rate, taxable value, GST % and total per line.',
      },
      {
        name: 'Issue to supplier',
        text: 'Makes the draft final and claims the total from the supplier.',
      },
      {
        name: 'Mark settled',
        text: 'Confirms the supplier has adjusted or refunded the amount, closing the note.',
      },
      {
        name: 'Cancel debit note',
        text: 'Withdraws the debit. Not available once settled. Can’t be undone.',
      },
    ],
  },
  'purchasing/debit-notes/new': {
    benefits: [
      'Claim back rejected, short or over-charged goods from a supplier.',
      'From a goods receipt, the rejected items fill in, priced from the bill.',
    ],
    steps: [
      'Check the supplier and pick the bill or goods receipt it is against.',
      'Choose a reason and check the items and rates.',
      'Click Save debit note, then issue it from Debit notes.',
    ],
    fields: [
      { name: 'Supplier', text: 'Who you are debiting. Required.' },
      { name: 'Supply type', text: 'Same state charges CGST + SGST; other state charges IGST.' },
      { name: 'Vendor bill', text: 'Optional bill the debit is against.' },
      {
        name: 'Receive goods (GRN)',
        text: 'Optional. A receipt with rejections fills in what was rejected.',
      },
      { name: 'Reason', text: 'Required. Click a common reason to use it, or type your own.' },
      {
        name: 'Items to debit',
        text: 'Part no., description, quantity, rate before GST and GST rate per line; quantity and rate are required. Taxable value is worked out.',
      },
      { name: 'Totals', text: 'Taxable value, IGST or CGST and SGST, and the debit total.' },
      { name: 'Remarks', text: 'Optional, e.g. where the material is kept for collection.' },
      {
        name: 'Save debit note',
        text: 'Saves it as a draft; issue it to the supplier from Debit notes or its page.',
      },
    ],
  },
  'purchasing/grn/:id': {
    benefits: [
      'Everything about one goods receipt: gate entry, QC result, bins and rejections.',
      'The next step, inspection, bill or debit note, is one click away.',
    ],
    steps: [
      'Check the received items and their QC result.',
      'Click Record QC inspection, Create vendor bill or Debit note for rejections.',
    ],
    tips: [
      'Cancelling a GRN doesn’t reverse stock it added; adjust stock separately if the goods went back.',
    ],
    fields: [
      { name: 'Status', text: 'Draft, Under QC, Approved, Billed, Rejected or Cancelled.' },
      { name: 'QC result', text: 'Awaiting QC, QC passed, Partly passed or QC failed.' },
      {
        name: 'Gate entry',
        text: 'Gate entry number, gate-in time, vehicle, transporter and the store it was received into.',
      },
      { name: 'QC inspection', text: 'When it was inspected and the inspector’s findings.' },
      { name: 'Gate remarks', text: 'Notes made at the gate.' },
      {
        name: 'Received items & bins',
        text: 'Per line: part, description, received, accepted and rejected quantities, bin and rejection reason.',
      },
      { name: 'Move to QC', text: 'Sends a draft receipt to quality inspection.' },
      {
        name: 'Record QC inspection',
        text: 'Opens the inspection page to record accepted and rejected quantities.',
      },
      {
        name: 'Create vendor bill',
        text: 'For approved receipts: opens a new bill with the accepted items.',
      },
      {
        name: 'Debit note for rejections',
        text: 'Opens a new debit note with the rejected items.',
      },
      {
        name: 'Cancel GRN',
        text: 'Cancels a receipt that isn’t billed. It stays on record as cancelled.',
      },
    ],
  },
  'purchasing/grn/:id/inspect': {
    benefits: [
      'Record what passed QC and what was rejected, line by line.',
      'Accepted quantities are received on the purchase order automatically.',
    ],
    steps: [
      'Enter who inspected, then the accepted or rejected quantity and bin for each line.',
      'Give a reason for anything rejected, then click Confirm inspection.',
    ],
    tips: [
      'Rejected quantities can then become a vendor debit note.',
      'A receipt can be inspected only once.',
    ],
    fields: [
      { name: 'Inspected by', text: 'Name of the QC inspector. Required.' },
      { name: 'Result', text: 'Worked out from the lines: QC passed, Partly passed or QC failed.' },
      { name: 'Received', text: 'Quantity that came in on the line.' },
      { name: 'Accepted · Rejected', text: 'Must add up to what was received.' },
      { name: 'Bin', text: 'Where the accepted goods are put away.' },
      {
        name: 'Rejection reason',
        text: 'Why goods were rejected; needed for any rejected quantity.',
      },
      {
        name: 'Inspection summary',
        text: 'Optional notes, e.g. drawing revision checked or sampling plan.',
      },
      {
        name: 'Confirm inspection',
        text: 'Saves the result. When everything passed, goods are put away and the receipt approved.',
      },
    ],
  },
  'purchasing/grn/new': {
    benefits: [
      'Record goods at the gate against the supplier’s challan and purchase order.',
      'From Vendor 360, the supplier is filled in and you return to their Vendor 360.',
    ],
    steps: [
      'Check the supplier and pick the purchase order; its open items fill in.',
      'Enter the challan number, then the quantity actually received on each line.',
      'Click Save & send to QC. Stock is posted once QC accepts the goods.',
    ],
    tips: [
      'A line received short of the challan is flagged so you can raise it with the supplier.',
    ],
    fields: [
      { name: 'Supplier', text: 'Who sent the goods. Required.' },
      {
        name: 'Purchase order',
        text: 'Optional. Picking an order fills in what is still to come; choose No PO for a direct receipt.',
      },
      { name: 'Receive into', text: 'Optional store; blank uses the default store.' },
      { name: 'Supplier challan no.', text: 'From the delivery challan. Required.' },
      {
        name: 'Challan date · Gate-in time',
        text: 'When the challan was made and when the vehicle came in.',
      },
      {
        name: 'Gate entry no. · Vehicle no. · Transporter',
        text: 'Optional details from the security register.',
      },
      { name: 'Remarks', text: 'Optional, e.g. unloading bay or seal condition.' },
      {
        name: 'Part no.',
        text: 'The part received. Required. Shows the quantity ordered when from a PO.',
      },
      {
        name: 'On challan · Received',
        text: 'What the challan says and what you actually counted. Received is required; a shortfall is flagged.',
      },
      {
        name: 'Unit · Bin · Batch / serial',
        text: 'Unit of measure, the bin it goes to and any batch or serial number.',
      },
      { name: 'Save & send to QC', text: 'Saves the receipt and sends it for quality inspection.' },
    ],
  },
  'purchasing/grn': {
    benefits: [
      'Records exactly what arrived at the gate against the purchase order.',
      'Quality inspection decides what goes into stock and what is sent back.',
    ],
    steps: [
      'Click Receive goods (GRN) and enter the items received.',
      'Click Save & send to QC.',
      'Click Inspect, record accepted and rejected quantities, then Confirm inspection.',
      'Use Convert to Bill once approved, or Debit Note for rejected items.',
    ],
    tips: ['Rejected quantities can become a vendor debit note.'],
    fields: [
      { name: 'Receive goods (GRN)', text: 'Opens a new goods receipt.' },
      { name: 'Total Inward GRNs', text: 'Number of receipts across all suppliers.' },
      { name: 'Awaiting QC Inspection', text: 'Receipts still pending quality inspection.' },
      {
        name: 'QC Passed & Billed',
        text: 'Receipts that passed and are ready for, or have, a bill.',
      },
      {
        name: 'Rejected / Debit Due',
        text: 'Receipts with rejected goods that need a debit note.',
      },
      { name: 'Search', text: 'By GRN number, PO number, gate entry or supplier.' },
      { name: 'Status filters', text: 'All GRNs, Under QC, Approved or Billed.' },
      { name: 'GRN & Gate Details', text: 'GRN number (click to open), gate entry and date.' },
      { name: 'Supplier & PO', text: 'Supplier, purchase order (Direct when none) and challan.' },
      { name: 'Transport & Vehicle', text: 'Vehicle number and transporter.' },
      { name: 'Items & Qty', text: 'Number of lines and received, accepted and rejected totals.' },
      {
        name: 'QC Status · Status',
        text: 'QC result and where the receipt is: Draft, Under QC, Approved, Billed, Rejected or Cancelled.',
      },
      { name: 'Inspect', text: 'Opens the QC inspection for a receipt awaiting QC.' },
      {
        name: 'Convert to Bill',
        text: 'For approved receipts: opens a new vendor bill with the accepted items.',
      },
      { name: 'Debit Note', text: 'Opens a new debit note for the rejected items.' },
      { name: 'View', text: 'Opens the receipt.' },
    ],
  },
  'purchasing/bills': {
    benefits: [
      'Matches the bill with the purchase order and the GRN before you pay it.',
      'Flags differences in quantity or price before money goes out.',
      'Track GSTR-2B status per bill so you claim input credit only on bills the supplier has filed.',
    ],
    steps: [
      'Click Record supplier bill, or Upload bill to have the AI read the invoice.',
      'Check the 3-way match column for rate or quantity differences.',
      'Approve the bill, then click Pay to record the payment when it is made.',
    ],
    fields: [
      {
        name: 'Upload bill',
        text: 'Opens a new bill ready to read a PDF or photo of the supplier’s invoice.',
      },
      { name: 'Record supplier bill', text: 'Opens a new bill to enter by hand.' },
      { name: 'Total Invoiced', text: 'Total of all bills booked.' },
      { name: 'Total Paid', text: 'Total paid against bills.' },
      { name: 'Outstanding Payable', text: 'What is still owed, net of TDS.' },
      {
        name: '3-Way Variance / 3-Way Match',
        text: 'Number of bills whose rate or quantity differs from the PO or GRN; shows 100% when every bill matches.',
      },
      { name: 'Search', text: 'By bill number, supplier invoice, supplier, PO or GRN.' },
      {
        name: 'Status filters',
        text: 'All Bills, Pending Approval, Approved, Partially Paid or Fully Paid.',
      },
      {
        name: 'Bill & Invoice #',
        text: 'Your bill number (click to open), the supplier’s invoice number and date.',
      },
      { name: 'Supplier & GSTIN', text: 'Supplier, GSTIN (Unregistered when blank) and due date.' },
      {
        name: 'PO & GRN Matching',
        text: 'The purchase order and goods receipt the bill is matched to, or Direct.',
      },
      { name: '3-Way Match', text: 'Whether PO, GRN and bill agree.' },
      {
        name: 'GSTR-2B ITC',
        text: 'Set the bill’s GSTR-2B result: Pending, Matched, Missing or Tax mismatch.',
      },
      { name: 'Total (Inc Tax)', text: 'Invoice total with tax and TDS shown below.' },
      { name: 'Balance Due', text: 'What is left to pay.' },
      {
        name: 'Status',
        text: 'Draft, Pending approval, Approved, Partially paid, Paid or Cancelled.',
      },
      {
        name: 'Approve · Pay · View',
        text: 'Approve a draft or pending bill, open the payment form for an approved bill, or open the bill.',
      },
    ],
  },
  'purchasing/debit-notes': {
    benefits: [
      'Claims back the value of rejected or short-supplied goods.',
      'Keeps the vendor’s balance correct for GST input credit.',
    ],
    steps: [
      'Click New debit note, or start from a GRN with rejected items.',
      'Add the items and amounts, then save it.',
      'Click Issue to send it to the supplier, then Settle once they have adjusted or refunded it.',
    ],
    fields: [
      { name: 'New debit note', text: 'Opens a new debit note.' },
      { name: 'Total Debit Notes', text: 'Value of all debit notes recorded.' },
      {
        name: 'Issued & Pending Settlement',
        text: 'Value issued but not yet adjusted or refunded.',
      },
      { name: 'Settled / Recovered', text: 'Value the suppliers have adjusted or refunded.' },
      { name: 'Search', text: 'By debit note number, supplier, bill or reason.' },
      { name: 'Status filters', text: 'All, Issued / Open or Settled.' },
      { name: 'Debit Note #', text: 'Number (click to open) and issue date.' },
      {
        name: 'Supplier',
        text: 'Supplier, and whether IGST (other state) or CGST + SGST (same state) applies.',
      },
      { name: 'Linked Bill / GRN', text: 'The bill and goods receipt it is against.' },
      { name: 'Reason & Justification', text: 'Why the supplier is debited.' },
      {
        name: 'Taxable · GST Total · Grand Total',
        text: 'Amounts before tax, the tax, and the total claimed.',
      },
      { name: 'Status', text: 'Draft, Issued, Settled or Cancelled.' },
      {
        name: 'Issue · Settle · View',
        text: 'Issue a draft to the supplier, mark an issued note settled, or open it.',
      },
    ],
  },
  'purchasing/vendor-360': VENDOR_360,
  'purchasing/vendor-360/:id': VENDOR_360,
  'manufacturing/bom': {
    benefits: [
      'Lists every component and quantity that goes into a product.',
      'Works out the material cost of the product for you, including scrap.',
    ],
    steps: [
      'Click + Create New BOM and enter the finished product.',
      'Add a line for each component and its quantity, then save it.',
      'Click Activate to release it for production, then Create WO to make a work order from it.',
    ],
    fields: [
      { name: '+ Create New BOM', text: 'Opens a new bill of materials.' },
      {
        name: 'Total BOM Structures · Active Production BOMs · Draft / Engineering · Avg Unit Cost',
        text: 'How many BOMs there are, how many are active or in draft, and their average cost per unit.',
      },
      { name: 'Search', text: 'By BOM number, part number or finished good description.' },
      { name: 'Status filters', text: 'All BOMs, Active, Draft or Obsolete.' },
      { name: 'BOM Number', text: 'Number and date created.' },
      { name: 'Finished Good & Description', text: 'The product the BOM builds.' },
      {
        name: 'Revision · Type',
        text: 'Revision code, and whether it is a manufacturing or engineering BOM.',
      },
      { name: 'Components', text: 'Number of component lines.' },
      {
        name: 'Est. Cost / Unit',
        text: 'Material cost per unit of the finished good, including scrap.',
      },
      { name: 'Status', text: 'Draft, Active or Obsolete.' },
      { name: 'Create WO', text: 'For active BOMs: starts a work order from it.' },
      { name: 'Activate', text: 'Releases a draft BOM so work orders can be made from it.' },
      { name: 'View', text: 'Opens the BOM.' },
    ],
  },
  'manufacturing/bom/new': {
    benefits: [
      'Define a product’s structure once: components, quantities, scrap and routing stage.',
      'Link sub-assemblies to their own BOMs for multi-level structures.',
      'The assembly cost is worked out as you type.',
    ],
    steps: [
      'Check the BOM number and revision, then enter the finished good part number and description.',
      'Click + Add Component Line for each component, with quantity per unit, scrap % and rate.',
      'Tick Sub-Assy and pick its BOM for parts you build yourself.',
      'Click Save & Register BOM; it is saved as a draft to activate from the list.',
    ],
    fields: [
      {
        name: 'BOM Number',
        text: 'Leave blank and the next number in sequence is given on save (e.g. BOM-2026-0007), or type your own. Can’t be changed later.',
      },
      { name: 'Revision Code', text: 'e.g. Rev A. Required.' },
      {
        name: 'Finished Good Part Number · Description',
        text: 'The product this BOM builds. Both required.',
      },
      {
        name: 'Unit of Measure (UOM) · Base Quantity',
        text: 'The unit of the finished good and how many the component quantities make.',
      },
      {
        name: 'BOM Classification',
        text: 'Manufacturing, Engineering / Design, or Kit / Assemblies.',
      },
      { name: 'Engineering Notes / Assembly Instructions', text: 'Notes for the shop floor.' },
      { name: 'Seq', text: 'Order of the component lines.' },
      { name: 'Part Number · Description', text: 'The component. Both required.' },
      {
        name: 'Qty/Unit · UOM',
        text: 'How many of the component one base quantity needs, and its unit.',
      },
      { name: 'Scrap %', text: 'Allowance for waste; it raises the line cost.' },
      {
        name: 'Routing Stage',
        text: 'Where the component is used: kitting, machining, fabrication, heat treatment, assembly, final testing or finished goods.',
      },
      { name: 'Unit Rate (₹)', text: 'Cost per unit of the component.' },
      {
        name: 'Sub-Assy',
        text: 'Tick for a part you build; pick its BOM to link it. Its part number and description fill in when blank.',
      },
      { name: '✕', text: 'Removes the line.' },
      {
        name: 'Computed Assembly Cost',
        text: 'Sum of quantity × (1 + scrap %) × rate for all lines.',
      },
      { name: 'Save & Register BOM', text: 'Saves the BOM.' },
    ],
  },
  'manufacturing/bom/:id/edit': {
    benefits: [
      'Correct components, quantities, scrap or rates on an existing BOM.',
      'The assembly cost updates as you change lines.',
    ],
    steps: ['Change the header or component lines as needed.', 'Click Save changes.'],
    tips: ['Obsolete BOMs can’t be edited.'],
    fields: [
      { name: 'BOM Number · Revision Code', text: 'Identify the BOM. Both required.' },
      {
        name: 'Finished Good Part Number · Description',
        text: 'The product this BOM builds. Both required.',
      },
      {
        name: 'Unit of Measure (UOM) · Base Quantity · BOM Classification',
        text: 'Unit, base quantity and type of the BOM.',
      },
      { name: 'Engineering Notes / Assembly Instructions', text: 'Notes for the shop floor.' },
      {
        name: 'Component lines',
        text: 'Part number and description (required), quantity per unit, UOM, scrap %, routing stage and unit rate.',
      },
      { name: 'Sub-Assy', text: 'Tick for a part you build and pick its BOM to link it.' },
      { name: '+ Add Component Line · ✕', text: 'Add or remove a line.' },
      { name: 'Computed Assembly Cost', text: 'Sum of quantity × (1 + scrap %) × rate.' },
      { name: 'Save changes', text: 'Saves the BOM.' },
    ],
  },
  'manufacturing/bom/:id': {
    benefits: [
      'See the full component explosion and cost roll-up of one product.',
      'Release it, generate a work order or retire it from one place.',
    ],
    steps: [
      'Check the components, scrap and line costs.',
      'Click Release to Production for a draft, then Generate Work Order to make the product.',
      'Mark it obsolete when a newer revision replaces it.',
    ],
    tips: ['Work orders already made from an obsolete BOM are kept.'],
    fields: [
      { name: 'Assembly Part Number', text: 'Finished good, base quantity, revision and type.' },
      { name: 'Status', text: 'Draft, Active or Obsolete.' },
      { name: 'Total Computed Unit Cost', text: 'Material cost including scrap.' },
      {
        name: 'Assembly Scale · Created Date',
        text: 'Number of component lines and when the BOM was made.',
      },
      {
        name: 'Seq · Part Number · Description',
        text: 'Each component, marked Sub-Assy when it has its own BOM.',
      },
      { name: 'Qty/Unit · UOM · Scrap %', text: 'Quantity per unit, unit and waste allowance.' },
      { name: 'Routing Stage', text: 'The production stage the component is used at.' },
      { name: 'Unit Rate · Line Cost', text: 'Rate, and quantity × (1 + scrap %) × rate.' },
      { name: 'Generate Work Order', text: 'For active BOMs: starts a work order from it.' },
      { name: 'Release to Production', text: 'Activates a draft BOM.' },
      { name: 'Edit', text: 'Opens the BOM for changes. Not for obsolete BOMs.' },
      { name: 'Mark obsolete', text: 'For active BOMs: no new work orders can be made from it.' },
      { name: 'Delete draft', text: 'Deletes a BOM still in draft.' },
    ],
  },
  'manufacturing/work-orders/new': {
    benefits: [
      'Plan a production batch with its quantity, dates and supervisor.',
      'Link a BOM and its components and routing steps come with it on release.',
    ],
    steps: [
      'Pick a BOM, or enter the part number and description by hand.',
      'Enter the batch number and quantity to produce, and the planned dates.',
      'Click Create Work Order, then release it from Work orders.',
    ],
    fields: [
      {
        name: 'Link to Existing BOM',
        text: 'Optional. Selecting a BOM fills in the finished good part number and description. Change / Unlink removes it.',
      },
      { name: 'Part Number', text: 'The finished good being made. Required.' },
      {
        name: 'Batch / Lot Number',
        text: 'Identifies this production batch. Leave blank and the next number in sequence is given on save (e.g. BAT-2026-0042), or type your own lot number.',
      },
      { name: 'Assembly Description', text: 'What is being made. Required.' },
      { name: 'Quantity to Produce', text: 'Planned units to make. Required.' },
      { name: 'Work Order Number', text: 'Leave blank to number it automatically.' },
      { name: 'Assigned Production Supervisor', text: 'Who runs the batch.' },
      { name: 'Linked Sales Order', text: 'Optional sales order the batch is for.' },
      {
        name: 'Planned Start Date · Planned Target Finish Date',
        text: 'When production should start and finish. Late orders are highlighted on the list.',
      },
      {
        name: 'Work Order Notes & Shop Floor Instructions',
        text: 'Tolerances, specifications and inspection gates for the floor.',
      },
      { name: 'Create Work Order', text: 'Saves the work order.' },
    ],
  },
  'manufacturing/work-orders': {
    benefits: [
      'Tracks a production job from material issue to finished stock.',
      'Stock is updated automatically when the order is completed.',
    ],
    steps: [
      'Click New work order and choose the BOM and quantity.',
      'Pick it in the list, click Release to the floor, then Issue material to record what went to the batch.',
      'Click Complete step on each routing step as it is done.',
      'Click Complete and receive goods when the goods are ready.',
    ],
    tips: ['Cancelling a work order does not return issued material to stock automatically.'],
    fields: [
      { name: 'Refresh · New work order', text: 'Reload the list, or open a new work order.' },
      {
        name: 'Work orders · On the floor · Completed',
        text: 'How many orders there are, in production and finished.',
      },
      { name: 'Scrap rate', text: 'Share of units scrapped; red above 3%.' },
      { name: 'Search', text: 'By order, part, batch or customer.' },
      {
        name: 'Status filters',
        text: 'All, Draft, Scheduled, In production, Quality hold or Completed.',
      },
      {
        name: 'Work order · Part · Batch · Customer',
        text: 'Order number (with its sales order), part, batch and customer.',
      },
      { name: 'Progress', text: 'Units made of units planned.' },
      {
        name: 'Stage · Status · Due',
        text: 'Current routing stage, status and planned finish; late ones are highlighted.',
      },
      {
        name: 'Release to the floor',
        text: 'For draft or scheduled orders: starts production so steps can be completed.',
      },
      {
        name: 'Complete and receive goods',
        text: 'For orders in production: enter good and scrapped quantities and where to store them; the good quantity goes into stock.',
      },
      { name: 'Cancel work order', text: 'Stops the order; it stays on record as cancelled.' },
      {
        name: 'Planned · Made · Scrapped · Supervisor',
        text: 'Quantities, current stage, planned dates and who is responsible.',
      },
      {
        name: 'Routing steps',
        text: 'Each step’s stage, work centre, hours taken of estimated, and QC result.',
      },
      {
        name: 'Complete step',
        text: 'Records hours taken, who checked it and whether it passed QC. Only while the order is in production.',
      },
      {
        name: 'Issue material',
        text: 'Records a component issued to the batch: part and description (required), needed, issued, scrap, unit and where it came from.',
      },
      {
        name: 'Materials issued',
        text: 'Each component’s needed, issued and scrap quantities, and the store it came from.',
      },
    ],
  },
};
