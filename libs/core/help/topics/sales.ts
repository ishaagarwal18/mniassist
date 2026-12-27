import type { HelpField, HelpTopic } from '../help-topics';

const SALES_ORDER_FORM_FIELDS: HelpField[] = [
  {
    name: 'Account / Contact',
    text: 'Switch between billing an account (a company) or a contact with no account. From a Customer 360 the customer is already set.',
  },
  {
    name: 'Search accounts',
    text: 'Type part of the company name and pick it. Click change to choose another.',
  },
  {
    name: 'Contact person',
    text: 'Who at the account placed the order. Choose the account first; add people to it in Accounts.',
  },
  {
    name: 'Customer PO number',
    text: 'The customer’s purchase order number, e.g. PO-KF-1029. Printed on the order, challan and invoice.',
  },
  {
    name: 'Payment terms (days)',
    text: 'How many days the customer has to pay, e.g. 30. Sets the due date on invoices raised from this order.',
  },
  {
    name: 'Delivery terms',
    text: 'Delivery basis such as Ex-Works or FOR Destination. Printed on the order.',
  },
  {
    name: 'Billing address',
    text: 'Filled in from the account. Change it if this order is billed elsewhere.',
  },
  {
    name: 'Shipping / Site address',
    text: 'Where the goods go. Pick one of the account’s shipping addresses or type the site address.',
  },
  { name: 'Notes', text: 'Printed on the order for the customer, such as an agreed discount.' },
  { name: 'Internal notes', text: 'Only your team sees these; they are not printed.' },
  {
    name: 'Item name',
    text: 'Type to search the catalogue and pick an item: the item number, description and price fill in. If the catalogue isn’t available to your role, type the item number and description.',
  },
  {
    name: 'Item no. / Description',
    text: 'The part number and what is being sold. Both can be changed after picking.',
  },
  { name: 'Qty', text: 'Quantity ordered. Dispatch and invoicing are tracked against it.' },
  { name: 'Price ₹', text: 'Unit price in rupees, before GST.' },
  { name: '+ Add line item', text: 'Adds another item row. The × on a row removes it.' },
  {
    name: 'Create Sales Order / Save',
    text: 'Saves the order as a draft and opens its page, where you confirm it.',
  },
  { name: 'Cancel', text: 'Leaves without saving.' },
];

const CHALLAN_FORM_FIELDS: HelpField[] = [
  {
    name: 'Account / Contact',
    text: 'Who the goods go to: an account with a contact person, or a contact on their own.',
  },
  {
    name: 'Contact person',
    text: 'The person at the account receiving the goods. Choose the account first.',
  },
  {
    name: 'Challan type',
    text: 'The GST Rule 55 purpose: Supply against order, Job work, Supply on approval, Material return or Other. Printed on the challan.',
  },
  {
    name: 'Against sales order',
    text: 'Links the challan to an open sales order so dispatched quantities are counted on it. Choose None for goods not on an order.',
  },
  { name: 'Challan date', text: 'The date printed on the challan.' },
  {
    name: 'Shipping / Site address',
    text: 'Where the goods are delivered. Pick one of the account’s addresses, or Billing address.',
  },
  { name: 'Billing address', text: 'The customer’s billing address, filled in from the account.' },
  {
    name: 'Dispatch from',
    text: 'Optional: the warehouse the goods leave from. Not tracked means stock is not moved.',
  },
  {
    name: 'Transporter / Vehicle no. / LR / docket no.',
    text: 'Transport details, if already known. You can also add them later when you dispatch.',
  },
  {
    name: 'E-way bill no.',
    text: 'The 12-digit GST e-Way Bill number, if one has been generated.',
  },
  {
    name: 'Item name',
    text: 'Search the catalogue and pick an item: item number, description, HSN and unit fill in.',
  },
  { name: 'HSN', text: 'HSN code of the goods, printed on the challan.' },
  { name: 'Qty / Unit', text: 'How much is sent and its unit of measure.' },
  { name: '+ Add item', text: 'Adds another item row.' },
  {
    name: 'Remarks',
    text: 'Printed on the challan, e.g. “Sent for job work, to be returned within 180 days”.',
  },
  { name: 'Save', text: 'Saves the challan as a draft and opens its page, ready to dispatch.' },
];

/** Help topics with field details for the sales screens. Merged over the base topics in help-topics.ts. */
export const SALES_TOPICS: Readonly<Record<string, HelpTopic>> = {
  enquiries: {
    benefits: [
      'Every open deal on one board, by stage.',
      'Moving a card updates the real record. There is no separate copy to keep in step.',
      'See how much value is in play at a glance.',
    ],
    steps: [
      'Click New enquiry, or let forms, Flows and ads create them for you.',
      'Open a card to see its contact, calls, tasks, quotations and tickets.',
      'Click Advance → to move it to the next stage.',
      'Use Pipelines to switch to, or set up, a different sales process.',
    ],
    tips: [
      'If you only see your own enquiries, your role lacks the right to view the whole team’s.',
    ],
    fields: [
      {
        name: 'Pipeline',
        text: 'Which sales process the board shows. Each pipeline has its own stages.',
      },
      { name: 'Pipelines', text: 'Opens the page where pipelines and their stages are set up.' },
      {
        name: 'New enquiry',
        text: 'Opens the form to add an enquiry; it starts in the first stage.',
      },
      {
        name: 'Total In Play',
        text: 'Estimated value of all open enquiries on this pipeline, in ₹.',
      },
      {
        name: 'Hot Leads',
        text: 'How many enquiries on the board the lead score rates 🔥 Hot (most likely to close); Warm and Cold are shown on each card.',
      },
      { name: 'Average Deal Size', text: 'Average estimated value per qualified enquiry.' },
      {
        name: 'Current Pipeline',
        text: 'The board: one column per stage, with a card per enquiry.',
      },
      { name: 'Card owner (👤)', text: 'The salesperson who owns the enquiry.' },
      {
        name: 'Days in stage (⏱️)',
        text: 'How long the enquiry has sat in its stage. Turns amber after 10 days.',
      },
      { name: 'Advance →', text: 'Moves the enquiry to the next stage, named on the button.' },
      { name: 'Contact', text: 'In the quick-add dialog: the customer the enquiry is for.' },
      { name: 'Title', text: 'Short name for the deal, e.g. “VFD retrofit — packing line”.' },
      { name: 'Requirement', text: 'What the customer needs, in their words or yours.' },
      {
        name: 'Est. value (₹)',
        text: 'Optional estimated deal value; it feeds the board totals and the forecast.',
      },
      { name: 'Source', text: 'Where the enquiry came from, used in lead-source reports.' },
    ],
  },
  'enquiries/new': {
    benefits: [
      'Enter new sales opportunities directly into your active sales pipeline.',
      'Link technical requirements and scope of supply directly to the customer contact.',
      'Estimate commercial value in rupees to update the funnel figures and forecast.',
    ],
    steps: [
      'Pick an existing customer contact, or add a new one inline.',
      'Select the sales pipeline the enquiry should follow.',
      'Enter a clear title describing the equipment or project scope.',
      'Add the requirement, estimated value and lead source.',
      'Click Create Enquiry to place the deal in the first stage of the pipeline.',
    ],
    fields: [
      {
        name: 'Customer Contact',
        text: 'Search your directory by name or company. If they aren’t there yet, add them right below. Required.',
      },
      {
        name: 'Target Sales Pipeline',
        text: 'The pipeline whose stages and win chances this enquiry follows.',
      },
      {
        name: 'Enquiry Title',
        text: 'Brief reference for the deal, e.g. “VFD retrofit — packing line 2”. Required.',
      },
      {
        name: 'Customer Requirement & Specifications',
        text: 'Optional technical scope: ratings, application, delivery schedule, pain points.',
      },
      {
        name: 'Estimated Value (₹)',
        text: 'Expected order value in rupees. Counted in the board totals and the forecast.',
      },
      {
        name: 'Project',
        text: 'Optional: the plant or line project this enquiry is one bidder’s part of. None if it stands alone.',
      },
      { name: 'Lead Source', text: 'Where the enquiry came from, for lead-source reports.' },
      { name: 'Cancel', text: 'Goes back without saving.' },
      { name: 'Create Enquiry', text: 'Saves the enquiry in the pipeline’s first stage.' },
    ],
  },
  'enquiries/pipelines': {
    benefits: [
      'Run different sales processes, such as projects and spares, each with its own stages.',
      'Reports and automations still work, because every stage maps to one of the seven built-in stages.',
      'A default pipeline gets new enquiries automatically.',
    ],
    steps: [
      'Click New pipeline and name it.',
      'Use Add stage, then ↑ ↓ to order the stages. Won and Lost are always last.',
      'Map each stage to the built-in stage it is closest to.',
      'Click Make default for the pipeline new enquiries should go into.',
    ],
    tips: [
      'Deleting a pipeline or stage that still has enquiries asks you where to move them first.',
    ],
    fields: [
      {
        name: 'New pipeline',
        text: 'Creates a pipeline. Give it a name and start from the standard seven stages or a copy of another pipeline.',
      },
      { name: 'Default', text: 'Marks the pipeline new enquiries go into when none is chosen.' },
      { name: 'Rename', text: 'Changes the pipeline’s name.' },
      { name: 'Make default', text: 'Makes this pipeline the default.' },
      {
        name: 'Delete',
        text: 'Removes the pipeline or stage. If it holds enquiries, choose where they move; each lands in the matching stage.',
      },
      { name: 'Stage name', text: 'What the stage is called on the board.' },
      {
        name: 'counts as',
        text: 'The built-in stage this one is treated as by scoring, reports, CRM sync and automations.',
      },
      { name: 'Built in', text: 'A stage that can’t be removed, such as Won and Lost.' },
      {
        name: '↑ ↓ (Move earlier / later)',
        text: 'Reorders the stage. Won and Lost always stay last.',
      },
      { name: 'Add stage', text: 'Adds a stage after the last open stage.' },
      {
        name: 'Move enquiries to',
        text: 'When deleting, the pipeline or stage the enquiries in it are moved to.',
      },
      {
        name: 'Start from',
        text: 'For a new pipeline: the standard seven stages, or a copy of an existing pipeline.',
      },
    ],
  },
  forecast: {
    benefits: [
      'Know what you are likely to sell this month or quarter.',
      'Compare Expected, Commit and Best case to plan with confidence.',
      'Track progress against quotas, by person.',
    ],
    steps: [
      'Choose Month or Quarter, and use ← → to move between periods.',
      'Read the Expected, Commit and Best case figures.',
      'Fix deals listed with no close date, or a date that has passed. They are not counted.',
      'Use Set quotas and Assumptions to adjust targets and stage chances. Save today’s forecast keeps a record.',
    ],
    tips: [
      'Deals with no sent quotation and no estimate add nothing to the forecast: send a quote or add an estimate.',
    ],
    fields: [
      { name: 'Pipeline', text: 'Forecast one pipeline or All pipelines.' },
      { name: 'Month / Quarter', text: 'The length of the period being forecast.' },
      { name: '← → (Previous / Next period)', text: 'Moves to the period before or after.' },
      { name: 'This period', text: 'Jumps back to the current month or quarter.' },
      {
        name: 'Target',
        text: 'The quota for the period. A quarter with no quota of its own uses the sum of its months.',
      },
      { name: 'Closed', text: 'Value of deals already won in the period.' },
      {
        name: 'Expected',
        text: 'Won value plus each open deal due in the period, weighted by its stage’s chance of winning.',
      },
      { name: 'Commit', text: 'What is won plus deals in Negotiation.' },
      { name: 'Best case', text: 'Everything scheduled for the period landing.' },
      { name: 'Still to find', text: 'How much more is needed to reach the target.' },
      { name: 'Target Attainment Progress', text: 'Share of the target already closed.' },
      {
        name: 'Slipped / no close date / no value',
        text: 'Open deals not counted in any period until their date or value is fixed.',
      },
      { name: 'By person', text: 'Each owner’s target, closed, projected value and deal count.' },
      {
        name: 'Deals due this period',
        text: 'Each deal with its stage, due date, value, chance and weighted value.',
      },
      {
        name: 'How likely each stage is to win',
        text: 'Your setting, the chance actually used and what it is based on (closed deals in the last 12 months, if learning is on).',
      },
      {
        name: 'How this forecast has moved',
        text: 'Daily snapshots of expected and closed over the period, against what was actually won.',
      },
      { name: 'Save today’s forecast', text: 'Saves a snapshot now. One is also saved each day.' },
      {
        name: 'Set quotas',
        text: 'Targets in rupees per person for the period. Leave blank for none.',
      },
      {
        name: 'Assumptions',
        text: 'Financial year start, stage chances per pipeline, and whether chances learn from closed deals. A later stage can’t be lower than an earlier one.',
      },
      {
        name: 'Use the default chances for this pipeline',
        text: 'Drops this pipeline’s own chances and goes back to the shared default.',
      },
    ],
  },
  quotations: {
    benefits: [
      'All quotes in one list, with the follow-ups that are due shown first.',
      'Send a PDF or ask for an e-signature in a few clicks.',
      'Loss reasons feed the loss analysis in Analytics.',
    ],
    steps: [
      'Click New quotation, pick the enquiry (or the customer, for a manual quotation), add the line items, then Save and issue.',
      'Click Edit to change the lines or issue it again, then send the PDF or request a signature.',
      'Follow up on quotes due today.',
      'Mark each one Won or Lost. Lost needs a reason.',
    ],
    fields: [
      {
        name: 'Cross-references',
        text: 'Opens the list of other makes’ part numbers mapped to your items.',
      },
      { name: 'File imports', text: 'Opens every customer file read into a draft quotation.' },
      {
        name: 'Quote from a file',
        text: 'Reads a customer’s BOQ, RFQ or parts list into a draft quotation.',
      },
      {
        name: 'New quotation',
        text: 'Opens the quotation page to quote an enquiry or a customer directly.',
      },
      { name: 'Reference', text: 'The quotation number, with its revision (rev) once re-issued.' },
      {
        name: 'State',
        text: 'Draft, Issued, Won, Lost or Expired, plus a signature status chip when one was requested.',
      },
      { name: 'GST', text: 'Total GST on the quotation.' },
      { name: 'Total', text: 'Grand total including GST.' },
      { name: 'Issued', text: 'When it was last issued to the customer.' },
      {
        name: 'Valid until',
        text: 'The date the offer lapses; after it the quotation is Expired.',
      },
      { name: 'Follow-up', text: 'When the next follow-up is due; “due now” is highlighted.' },
      {
        name: 'Edit / View quotation',
        text: 'Opens the quotation. Won, lost and expired ones open read-only.',
      },
      {
        name: 'Digital signature',
        text: 'Sends the customer a link to read and sign the quotation. Signing marks it won.',
      },
      { name: 'Download PDF', text: 'Downloads the quotation PDF.' },
      {
        name: 'Mark as won',
        text: 'Records that the customer accepted. The enquiry moves to Won.',
      },
      { name: 'Mark as lost', text: 'Records the loss. A reason is required and feeds Analytics.' },
      { name: 'Delete quotation', text: 'Removes a quotation, after you confirm.' },
      {
        name: 'Who signs (signature)',
        text: 'The name, WhatsApp number and email of the person signing.',
      },
      {
        name: 'Link works for (days)',
        text: 'How long the signing link stays valid. Changing the quotation afterwards stops it working.',
      },
      {
        name: 'Send it for me',
        text: 'Email the link, and/or send it on WhatsApp with an approved template (name, reference, link). Optionally attach the PDF and ask for a one-time email code.',
      },
      {
        name: 'Requests on this quotation',
        text: 'Earlier signature requests: signed, declined, withdrawn or expired. Withdraw cancels an open link.',
      },
    ],
  },
  'quotations/new': {
    benefits: [
      'Quote against an open enquiry, or by hand for any customer with a manual quotation.',
      'Parts are priced from the price list that fits the customer; anything can also be typed in.',
      'Save a draft, or save and issue it in one step, on WhatsApp and/or by email with the PDF attached.',
    ],
    steps: [
      'Choose Against an enquiry and pick it, or Manual quotation and pick a contact, or an account and who there it is addressed to.',
      'Search the catalogue to add parts, or click Add a line by hand.',
      'Check quantities, prices, discounts and GST, then the totals.',
      'To issue: set Valid for, tick WhatsApp and/or Email, tick who at the account gets it (add other addresses if needed), then click Save and issue.',
    ],
    tips: [
      'A manual quotation opens an enquiry for the customer, so follow-ups and won/lost still work.',
    ],
    fields: [
      {
        name: 'Against an enquiry / Manual quotation',
        text: 'Quote an open enquiry on the pipeline, or a customer directly with no enquiry yet.',
      },
      { name: 'Enquiry', text: 'The open enquiry the quotation answers.' },
      {
        name: 'Contact / Account',
        text: 'For a manual quotation: a single contact, or an account and the person there it is addressed to.',
      },
      {
        name: 'What it is for',
        text: 'Title of the enquiry opened behind a manual quotation, e.g. “Walk-in: panel spares”.',
      },
      {
        name: 'Price list',
        text: 'Which price list prices the parts. Best fit for this customer picks it for you.',
      },
      {
        name: 'Add a part from the catalogue',
        text: 'Search by part number or name and pick it to add a priced line.',
      },
      { name: 'Add a line by hand', text: 'Adds an empty line for anything not in the catalogue.' },
      { name: 'Part number / Description', text: 'What is quoted. Printed on the PDF.' },
      {
        name: 'Qty / Unit',
        text: 'Quantity and unit. A warning shows if it is under the part’s minimum order.',
      },
      {
        name: 'Price ₹',
        text: 'Unit price in rupees. Changing it stops using the list price; “use list price” puts it back.',
      },
      { name: 'Disc %', text: 'Discount on the line, as a percentage.' },
      { name: 'GST %', text: 'GST rate for the line.' },
      { name: 'Line total', text: 'Quantity × price less discount, before GST.' },
      {
        name: 'Margin',
        text: 'Shown under a priced line: margin on the normal buy price and with the OEM’s support.',
      },
      {
        name: 'GST % for lines without their own rate',
        text: 'The rate applied to lines with no GST % of their own.',
      },
      { name: 'Subtotal · GST · Total', text: 'The quotation totals, worked out as you type.' },
      { name: 'Valid for (days)', text: 'How long the offer stands after issue.' },
      {
        name: 'Send the PDF on WhatsApp',
        text: 'Sends the PDF on WhatsApp. Inside the 24-hour window the PDF itself goes; otherwise an approved template is used.',
      },
      {
        name: 'Email the PDF',
        text: 'Emails it with the “Quotation issued” template and the PDF attached.',
      },
      {
        name: 'Send to / Also email',
        text: 'Tick the people at the account who get it, and add other addresses separated by commas.',
      },
      {
        name: 'Template if their 24-hour window is closed',
        text: 'The approved WhatsApp template used outside the window. Automatic uses “quotation_ready”.',
      },
      {
        name: 'Save draft / Save and issue',
        text: 'Save keeps a draft. Save and issue makes the PDF final, sends it and starts the follow-ups.',
      },
    ],
  },
  'quotations/:id/edit': {
    benefits: [
      'Every issue is kept as a revision with its PDF; compare any two and copy the changes for the customer.',
      'Change the lines of a draft or an issued quotation.',
      'Issuing again sends the customer a new revision and restarts the follow-ups.',
    ],
    steps: [
      'Change the parts, quantities, prices or GST.',
      'Use Check prices to bring list-priced lines up to today.',
      'Click Save changes, or Save and issue to send the new revision.',
    ],
    tips: [
      'Won, lost and expired quotations open read-only, as a record of what was offered.',
      'Changes to an issued quotation aren’t sent until you issue it again.',
    ],
    fields: [
      { name: 'rev', text: 'The current revision number. Each issue adds one.' },
      { name: 'Price list', text: 'The price list used for list-priced lines.' },
      {
        name: 'Line items',
        text: 'Part number, description, qty, unit, price, discount, GST % and line total for each line. × removes a line.',
      },
      {
        name: 'Add a part from the catalogue / Add a line by hand',
        text: 'Adds a priced catalogue line, or an empty one to fill in.',
      },
      {
        name: 'Prices out of date?',
        text: 'Checks the saved list-priced lines against today’s price list. Lines priced by hand are left alone. Save your changes first.',
      },
      {
        name: 'Reprice preview',
        text: 'Each part’s price now and what it would be, with the new subtotal.',
      },
      { name: 'Apply new prices', text: 'Updates the lines to today’s prices.' },
      { name: 'Subtotal · GST · Total', text: 'The quotation totals.' },
      { name: 'Valid for (days)', text: 'How long the new revision stands after it is issued.' },
      {
        name: 'Send the PDF on WhatsApp / Email the PDF',
        text: 'How the new revision is sent when you click Save and issue.',
      },
      {
        name: 'Send to / Also email',
        text: 'Who at the account receives it, plus any other addresses.',
      },
      { name: 'Save changes', text: 'Saves without sending anything to the customer.' },
      {
        name: 'Save and issue',
        text: 'Saves, makes the new revision’s PDF final, sends it and restarts the follow-ups.',
      },
    ],
  },
  'quotations/import': {
    benefits: [
      'Turn a customer’s BOQ, RFQ or parts list into a draft quotation without typing every line.',
      'AI reads Excel, CSV, PDF and photos, and each line is matched to your catalogue and priced for the customer.',
      'Nothing goes to the customer: you check every line before the draft is made.',
    ],
    steps: [
      'Pick the customer.',
      'Drop in the customer’s files (up to 12).',
      'Click Read files. You move to the review page while the files are read.',
    ],
    tips: [
      'Excel or CSV sheets read most accurately. A clear PDF works well; a photo is read too, but check it closely.',
      'Started from an enquiry, the quotation goes on that enquiry; otherwise one is opened for the customer.',
    ],
    fields: [
      {
        name: 'Customer',
        text: 'Who the quotation is for. Its price list prices the matched lines.',
      },
      {
        name: 'Files to read',
        text: 'Drop files or click to choose: Excel (.xlsx, .xls), CSV, PDF or photos, 10 MB each.',
      },
      { name: 'Remove', text: 'Takes a file off the list before reading.' },
      { name: 'Read files', text: 'Starts reading in the background and opens the review page.' },
      { name: 'Cancel', text: 'Goes back without starting an import.' },
    ],
  },
  'quotations/import/:id': {
    benefits: [
      'Every line of the customer’s file beside the item it matched, with the price for this customer.',
      'Exact part-number matches are accepted already, so you only check the rest.',
    ],
    steps: [
      'For a spreadsheet with a new layout, say which column is the part number, description and quantity, then click Read the lines. The same layout is remembered next time.',
      'Wait while the files are read; the page updates by itself.',
      'Under Needs checking, Accept a suggestion, Change it to another item, Price it by hand, or Skip it.',
      'Correct any quantity in the Qty column.',
      'When nothing is left to decide, click Create draft quotation and finish it in the quote editor.',
    ],
    tips: [
      'Accept every suggestion accepts all suggested items at once; check the list first.',
      'Hover a match chip to see why it matched. By rating means a product of the same kind meets every rating the line states; always check it.',
      'Export exceptions gives an Excel file of the lines not found, to ask the OEM.',
    ],
    fields: [
      {
        name: 'All imports',
        text: 'Back to the list of file imports. Reading carries on if you leave.',
      },
      {
        name: 'Export exceptions',
        text: 'Downloads an Excel file of the lines not found or only weakly suggested.',
      },
      { name: 'Discard', text: 'Abandons the import. No quotation is made.' },
      {
        name: 'Which column is which?',
        text: 'For a sheet: pick the heading row, say what each column holds or Ignore it, and leave out sheets that aren’t part of the BOQ.',
      },
      {
        name: 'Remember these columns',
        text: 'Reuses this column layout for sheets with the same headings.',
      },
      {
        name: 'Let AI read this file instead',
        text: 'Skips the column map and has AI read the sheet.',
      },
      { name: 'Read again', text: 'Reads the files again from the start.' },
      {
        name: 'Needs checking · Not found · All',
        text: 'Filters the lines by what still needs a decision.',
      },
      { name: 'Accept every suggestion', text: 'Accepts all suggested matches in one go.' },
      {
        name: '# / As written',
        text: 'The line number and the text exactly as in the customer’s file.',
      },
      { name: 'Qty', text: 'Quantity read from the file. Correct it here if it was misread.' },
      { name: 'Our item', text: 'The catalogue item the line is quoted as.' },
      {
        name: 'Match',
        text: 'How it matched, e.g. exact part number, cross-reference or by rating. Hover for the reason.',
      },
      { name: 'Price', text: 'The price for this customer, before GST.' },
      {
        name: 'Accept / Change / Price / Skip / Undo',
        text: 'Take the suggestion, pick another item, quote the line as written at a price you type, leave it out, or undo the decision.',
      },
      {
        name: 'Remember: quote this line as the chosen item next time',
        text: 'Teaches a cross-reference from your change; a manager approves it.',
      },
      {
        name: 'Unit price, ₹ before GST',
        text: 'The price for a line priced by hand. Save price keeps it.',
      },
      {
        name: 'Create draft quotation',
        text: 'Makes the draft once every line is decided, and opens it in the quote editor.',
      },
      { name: 'Open the quotation', text: 'Shown once a draft has been made from this import.' },
    ],
  },
  'quotations/imports': {
    benefits: [
      'Every file import in one place, with the ones still waiting for review.',
      'See which imports became quotations, and which customer each was for.',
    ],
    steps: [
      'Open an import to carry on reviewing it, or open the quotation made from it.',
      'Click Quote from a file to read a new customer file.',
    ],
    fields: [
      {
        name: 'Quotations / Cross-references',
        text: 'Go to the quotation list, or to the cross-reference list.',
      },
      { name: 'Quote from a file', text: 'Starts a new import.' },
      { name: 'Import', text: 'The import; click to open its review page.' },
      { name: 'Customer', text: 'Who the files came from.' },
      { name: 'State', text: 'Reading, waiting for review, quoted or discarded.' },
      { name: 'Lines', text: 'How many lines were read.' },
      { name: 'Files', text: 'How many files were read.' },
      { name: 'From', text: 'Where it started: this page or a file in the Inbox.' },
      { name: 'Created', text: 'When the import was started.' },
      {
        name: 'Quotation / Open quotation',
        text: 'The draft quotation made from the import, if any.',
      },
    ],
  },
  'quotations/cross-references': {
    benefits: [
      'Another make’s part number in a tender finds your item, priced, without a search.',
      'Corrections made on the review page are learned, so the same line is matched next time.',
    ],
    steps: [
      'Download the CSV template, fill in other makes’ numbers beside yours, and click Import CSV; or add one at a time above the list.',
      'Under Awaiting approval, check what engineers’ corrections taught and Approve the right ones.',
    ],
    tips: [
      'Until approved, a learned cross-reference is offered as a suggestion, not accepted.',
      'Mark a near match Functional or Upgrade: those lines are always left for a person to check.',
    ],
    fields: [
      { name: 'CSV template', text: 'Downloads a blank CSV with the right columns.' },
      {
        name: 'Import CSV',
        text: 'Adds every row of a filled-in CSV. Rows that can’t be used are listed with the reason.',
      },
      { name: 'Other make', text: 'The other manufacturer, e.g. Siemens.' },
      {
        name: 'Their part number',
        text: 'The part number, or the customer’s wording, that appears in tenders.',
      },
      { name: 'Our part number', text: 'Your catalogue item quoted for it.' },
      {
        name: 'Relation',
        text: 'Equivalent (a straight swap), Functional (does the same job) or Upgrade (better). Functional and Upgrade lines are always checked by a person.',
      },
      { name: 'Note', text: 'Anything to know, e.g. “needs a separate braking resistor”.' },
      { name: 'Add / Save', text: 'Adds the cross-reference, or saves the one being edited.' },
      {
        name: 'All / Awaiting approval',
        text: 'Shows every cross-reference, or only learned ones waiting for a manager.',
      },
      { name: 'Approve all shown', text: 'Approves every learned cross-reference in the list.' },
      { name: 'Search', text: 'Finds by part number, make or note.' },
      {
        name: 'From',
        text: 'Where it came from: imported, added by hand or learned from a correction.',
      },
      { name: 'Used', text: 'How many times it has matched a line.' },
      { name: 'Status', text: 'Approved, or Awaiting approval.' },
      {
        name: 'Approve / Edit / Delete',
        text: 'Row actions to approve, change or remove a cross-reference.',
      },
    ],
  },
  'pipeline/ai-negotiator': {
    benefits: [
      'Answers price push-back on a quotation within limits you set.',
      'Never goes below your lowest margin or above your largest discount, and passes anything else to you.',
      'Keeps every round of the negotiation, with the reason for each answer.',
    ],
    steps: [
      'Set the target margin, the lowest margin you accept and the largest discount under Rules, then click Save rules.',
      'Click Start a negotiation, pick the issued quotation and type what the customer asked for.',
      'Copy the reply into the customer’s chat. When they answer, type it under What the customer said next.',
      'Use Take over to decide yourself. Once agreed, click Apply to quotation to issue the revised price.',
      'Try your rules first under Practice; nothing is saved there.',
    ],
    tips: ['The negotiator never messages the customer itself.'],
    fields: [
      {
        name: 'Open · Needs you · Agreed',
        text: 'Negotiations waiting on the customer, ones outside your rules, and ones finished with agreement.',
      },
      {
        name: 'Margin kept on agreed deals',
        text: 'Average margin on agreed deals, against your lowest allowed.',
      },
      {
        name: 'Negotiations / Rules / Practice',
        text: 'The three views: live negotiations, the rules, and a safe simulation.',
      },
      {
        name: 'Negotiations list',
        text: 'Each negotiation with its round and status; click one to open it.',
      },
      {
        name: 'Quoted · Now · Discount · Margin · Payment terms',
        text: 'The original price, the current offer, the discount given, the margin left and agreed terms.',
      },
      {
        name: 'Reply to send the customer',
        text: 'The negotiator’s answer. Copy reply puts it on the clipboard.',
      },
      { name: 'Conversation', text: 'Every round, with Why showing the reasoning.' },
      { name: 'What the customer said next', text: 'Type their answer to get the next reply.' },
      {
        name: 'Take over',
        text: 'Decide yourself: make a counter-offer, accept the current price or walk away, with a reason kept in the history and a message for the customer.',
      },
      {
        name: 'Apply to quotation',
        text: 'Revises the quotation to the agreed price and issues it again.',
      },
      { name: 'Target margin (%)', text: 'Offers at or above this are accepted.' },
      {
        name: 'Lowest margin you accept (%)',
        text: 'It never goes below this; near it, it makes a final offer.',
      },
      { name: 'Largest discount (%)', text: 'The most it gives off the quoted price.' },
      { name: 'Rounds before a final offer', text: 'How many rounds before it stops conceding.' },
      { name: 'Concession per round (%)', text: 'How much it moves each round.' },
      {
        name: 'Deals above this go to you (₹)',
        text: 'Larger deals are never agreed without a manager.',
      },
      {
        name: 'Approach',
        text: 'Whether it may drop the price for advance payment or for a larger order.',
      },
      {
        name: 'Practice',
        text: 'Enter a quoted price, your cost, the kind of customer and the discount asked to see how the rules answer.',
      },
      {
        name: 'Start a negotiation',
        text: 'Pick an issued quotation and type what the customer asked for: a percentage, a rupee figure or payment terms.',
      },
    ],
  },
  'pipeline/projection-plan': {
    benefits: [
      'One plan for the year, with revenue and margin targets by quarter and business line.',
      'Compares the plan with your issued sales invoices as they come in.',
      'Scenarios show the year 15% worse and 15% better than plan.',
    ],
    steps: [
      'Click Generate plan to start from the last 12 months of invoices and the open pipeline, or New plan to type a yearly target.',
      'Check the figures under Lines (Edit targets to change any), then click Activate.',
      'Click Sync actuals to read the invoices into each quarter; the result is shown at the top of the page.',
      'Click Scenarios to see the conservative and optimistic cases.',
    ],
    fields: [
      {
        name: 'Generate plan',
        text: 'Builds a draft from last 12 months’ invoices, grown by your rate, plus the open pipeline weighted by stage.',
      },
      { name: 'New plan', text: 'Starts a plan from a yearly revenue target you type.' },
      { name: 'Activate', text: 'Makes the draft the plan in use.' },
      { name: 'Delete', text: 'Removes the plan.' },
      {
        name: 'Revenue target',
        text: 'The year’s revenue target, with how much is invoiced so far.',
      },
      { name: 'Gross margin', text: 'The target gross margin.' },
      { name: 'EBITDA target', text: 'Profit target after operating costs.' },
      { name: 'Year-end forecast', text: 'Invoiced so far plus the targets still ahead.' },
      { name: 'Sync actuals', text: 'Reads your issued sales invoices into each quarter.' },
      {
        name: 'Overview: By quarter',
        text: 'Each quarter’s target, invoiced amount, progress and status.',
      },
      {
        name: 'Overview: By business line',
        text: 'Targets and margin per business line. Invoices carry no business line, so actuals are shared in proportion to targets.',
      },
      {
        name: 'Planning assumptions',
        text: 'Inputs used to generate the plan: target growth and baseline gross margin.',
      },
      {
        name: 'Lines / Edit targets',
        text: 'Every quarter and business line target; Edit targets lets you change the revenue and margin of each.',
      },
      {
        name: 'Scenarios',
        text: 'Conservative and Optimistic years: revenue, margin, EBITDA and working capital needed.',
      },
      {
        name: 'All plans',
        text: 'Every saved plan with its year, status and when it was created.',
      },
      { name: 'Fiscal year', text: 'The year the plan covers.' },
      { name: 'Growth on last 12 months (%)', text: 'How much to grow last year’s invoices by.' },
      { name: 'Target gross margin (%)', text: 'The margin to plan for.' },
      {
        name: 'Add the open pipeline',
        text: 'Adds open enquiries with an estimated value, weighted by stage.',
      },
      {
        name: 'Name / Revenue target for the year (₹) / Notes',
        text: 'For a new plan: its name, yearly target and optional notes. The target is split into 4 quarters and 5 business lines.',
      },
    ],
  },
  'sales/orders': {
    benefits: [
      'Captures the customer PO, delivery terms and line items in one place.',
      'Delivery challans and tax invoices are created straight from the order.',
    ],
    steps: [
      'Click + New sales order, choose the customer and add line items.',
      'Click an order to open its page; Confirm sales order once the customer PO is in hand.',
      'Use Challan to ship, or Invoice to bill.',
      'Export PDF or Export Excel saves every order the search, status and customer show (not only the rows loaded); Excel adds a sheet of their lines.',
    ],
    fields: [
      { name: '+ New sales order', text: 'Opens the new order page.' },
      {
        name: 'Export',
        text: 'PDF or Excel of every order matching the search, status and customer.',
      },
      { name: 'Search', text: 'Finds by order number, PO number or customer.' },
      {
        name: 'Status tabs',
        text: 'All, Draft, Confirmed, Partially dispatched, Dispatched or Completed.',
      },
      {
        name: 'Show all orders',
        text: 'Shown when the list is narrowed to one customer; clears that filter.',
      },
      { name: 'Order #', text: 'Your order number.' },
      { name: 'Customer / Account', text: 'Who the order is for.' },
      { name: 'Customer PO', text: 'The customer’s purchase order number.' },
      { name: 'Order Date', text: 'When the order was raised.' },
      { name: 'Delivery terms', text: 'E.g. Ex-Works or FOR Destination.' },
      { name: 'Grand total', text: 'Order value including GST.' },
      { name: 'Status', text: 'Where the order is, from Draft to Completed.' },
      { name: 'View', text: 'Opens the order page.' },
      { name: 'Confirm', text: 'Confirms a draft order.' },
      { name: 'Challan', text: 'Creates a delivery challan from a confirmed order.' },
      { name: 'Invoice', text: 'Generates a GST invoice from a confirmed order.' },
    ],
  },
  'sales/backorders': {
    benefits: [
      'Shows which open order lines stock cannot fill, so you can chase suppliers before customers chase you.',
      'Earlier orders take stock first, so the list matches who should be served first.',
    ],
    steps: [
      'Open it from Sales orders → Backorders.',
      'Read each line: what is still to send, what stock can fill, and what is short.',
      'Click an order number to open it; a held order is marked On hold.',
    ],
    fields: [
      { name: 'To send', text: 'Quantity on the order not yet dispatched.' },
      {
        name: 'Can fill',
        text: 'What stock on hand can cover, after earlier orders took their share.',
      },
      { name: 'Short', text: 'The part that stock cannot cover now.' },
    ],
  },
  'sales/orders/new': {
    benefits: [
      'Raise a sales order for an account and its contact person, with their PO, terms and items.',
      'Addresses come from the account and items from your catalogue, so nothing is retyped.',
    ],
    steps: [
      'Choose the account, then the contact person who placed the order (or switch to Contact for a person with no account).',
      'The billing and site addresses fill in from the account; pick another shipping address if the goods go elsewhere.',
      'Type an item name and pick it from the catalogue: the item number, description and price fill in. Then Create Sales Order.',
    ],
    fields: SALES_ORDER_FORM_FIELDS,
  },
  'sales/orders/:id/edit': {
    benefits: [
      'Correct a draft order’s customer, PO, terms, addresses or items before it is confirmed.',
      'The same form as a new order, already filled in.',
    ],
    steps: ['Change what needs correcting.', 'Save; the order page opens again.'],
    fields: SALES_ORDER_FORM_FIELDS,
  },
  'sales/orders/:id': {
    benefits: [
      'Everything about one order on one page: PO, terms, site address, items and totals.',
      'Shows how much of each item has been dispatched and invoiced.',
    ],
    steps: [
      'Check the customer PO and the items.',
      'Confirm a draft order; from a confirmed one, Create delivery challan or Generate sales invoice (each opens on its own page).',
      'Back returns to the list, or to the Customer 360 you came from.',
      'PDF downloads the printed sales order; Excel saves it with its lines.',
    ],
    fields: [
      { name: 'Customer', text: 'Who the order is for. Customer 360 opens their account view.' },
      { name: 'Order total', text: 'Grand total including GST.' },
      {
        name: 'Order date / Expected delivery',
        text: 'When it was raised and when delivery is due.',
      },
      { name: 'Customer PO / PO date', text: 'The customer’s purchase order and its date.' },
      { name: 'Payment terms / Delivery terms', text: 'Credit days and delivery basis agreed.' },
      { name: 'Billing / Shipping', text: 'The billing address and the site the goods go to.' },
      {
        name: 'Notes: On the order / Internal',
        text: 'Printed notes, and notes only your team sees.',
      },
      { name: 'Order items', text: 'Part, HSN, quantity, unit price and total per line.' },
      {
        name: 'Dispatched / Invoiced',
        text: 'How much of each line has gone on challans and been billed.',
      },
      { name: 'Subtotal · GST · Discount · Grand total', text: 'The order totals.' },
      {
        name: 'Confirm sales order',
        text: 'Confirms a draft so it can be dispatched and invoiced.',
      },
      {
        name: 'Edit draft / Delete draft',
        text: 'Change or remove the order while it is still a draft.',
      },
      { name: 'Cancel order', text: 'Cancels a confirmed order, after you confirm.' },
      { name: 'Create delivery challan', text: 'Opens a new challan for this order.' },
      { name: 'Generate sales invoice', text: 'Opens a new invoice for this order.' },
      {
        name: 'PDF / Excel',
        text: 'Downloads the printed order, or an Excel file with its lines.',
      },
      { name: 'Back', text: 'Returns to the list or the Customer 360 you came from.' },
    ],
  },
  'sales/challans': {
    benefits: [
      'Goods can move legally with the vehicle, LR/AWB and e-Way Bill details recorded.',
      'Turns into a tax invoice once the goods are delivered.',
    ],
    steps: [
      'Create a challan from a confirmed sales order, or with New challan.',
      'Click Dispatch: the challan opens with the transport form, for the vehicle, LR and e-Way Bill.',
      'Mark it delivered when the goods arrive, then bill it with Bill delivery (tax invoice).',
      'Export PDF or Export Excel saves every challan the search, status and customer show; Excel adds a sheet of their items.',
    ],
    fields: [
      { name: 'New challan', text: 'Opens the new challan page.' },
      {
        name: 'Export',
        text: 'PDF or Excel of every challan matching the search, status and customer.',
      },
      { name: 'Search', text: 'Finds by challan number, LR number, vehicle number or customer.' },
      { name: 'Status tabs', text: 'All, Draft, Dispatched, Delivered or Invoiced.' },
      { name: 'Show all challans', text: 'Clears a one-customer filter.' },
      { name: 'Challan #', text: 'Your challan number.' },
      { name: 'Customer', text: 'Who the goods go to.' },
      { name: 'Order Ref', text: 'The sales order it was made from, if any.' },
      {
        name: 'Purpose (GST Rule 55)',
        text: 'Why the goods move: supply against order, job work, on approval, return or other.',
      },
      { name: 'Dispatch Date', text: 'When the goods left; Pending dispatch until then.' },
      { name: 'Logistics (LR & Vehicle)', text: 'Lorry receipt and vehicle number.' },
      { name: 'Status', text: 'Draft, Dispatched, Delivered or Invoiced.' },
      {
        name: 'View / Dispatch / Invoice',
        text: 'Open the challan, dispatch it, or bill a delivered one as a GST invoice.',
      },
    ],
  },
  'sales/challans/new': {
    benefits: [
      'Record goods sent to a customer, with the vehicle and ship-to address.',
      'From an account, the customer is filled in and you return to its Customer 360.',
    ],
    steps: [
      'Choose the account, then the contact person the goods go to (or switch to Contact for a person with no account).',
      'The site address fills in from the account; pick another shipping address if the goods go elsewhere, and set the challan type.',
      'Type an item name and pick it from the catalogue: the item number, description, HSN and unit fill in. Then save the draft; its page opens, ready to dispatch.',
    ],
    fields: CHALLAN_FORM_FIELDS,
  },
  'sales/challans/:id/edit': {
    benefits: [
      'Correct a draft challan’s customer, purpose, addresses, transport or items before dispatch.',
      'The same form as a new challan, already filled in.',
    ],
    steps: [
      'Change what needs correcting.',
      'Save; the challan page opens again, ready to dispatch.',
    ],
    fields: CHALLAN_FORM_FIELDS,
  },
  'sales/challans/:id': {
    benefits: [
      'One challan on one page: Rule 55 purpose, transport, site address and the goods.',
      'Dispatch, delivery and billing are done from the same page.',
    ],
    steps: [
      'Click Dispatch consignment and enter the transporter, vehicle number, LR and 12-digit e-Way Bill, then Confirm dispatch.',
      'Click Mark as delivered when the goods arrive.',
      'Click Bill delivery (tax invoice) to raise the invoice; its page opens.',
      'PDF downloads the printed delivery challan; Excel saves it with its items.',
    ],
    fields: [
      { name: 'Customer', text: 'Who the goods go to.' },
      {
        name: 'Rule 55 purpose',
        text: 'Why the goods move without an invoice, as printed on the challan.',
      },
      {
        name: 'Challan date / Sales order',
        text: 'The challan’s date and the order it belongs to.',
      },
      { name: 'Dispatched / Delivered', text: 'When the goods left and arrived.' },
      {
        name: 'Transport',
        text: 'Transporter, vehicle number, lorry receipt (LR) and e-Way Bill.',
      },
      {
        name: 'Site address / Remarks',
        text: 'Where the goods are delivered, and the printed remarks.',
      },
      { name: 'Consigned items', text: 'Part, HSN code, quantity and unit of each item sent.' },
      {
        name: 'Dispatch consignment',
        text: 'Opens the transport form: transporter, vehicle number, optional LR/docket and 12-digit e-Way Bill. Confirm dispatch records it.',
      },
      { name: 'Mark as delivered', text: 'Records that the goods arrived.' },
      {
        name: 'Bill delivery (tax invoice)',
        text: 'Raises the GST invoice for the delivered goods and opens it.',
      },
      {
        name: 'Edit challan / Cancel challan',
        text: 'Change a draft, or cancel the challan after you confirm.',
      },
      {
        name: 'PDF / Excel',
        text: 'Downloads the printed challan, or an Excel file with its items.',
      },
      { name: 'Back', text: 'Returns to the list or the Customer 360 you came from.' },
    ],
  },
  'sales/invoices': {
    benefits: [
      'Works out CGST + SGST or IGST for you from the place of supply.',
      'Shows what each customer still owes.',
    ],
    steps: [
      'Create an invoice from a sales order or a delivery challan, or with New sales invoice.',
      'Check the lines and taxes, then click Issue.',
      'Click Pay when the money arrives: the invoice opens with the payment form.',
      'Export PDF or Export Excel saves every invoice the search, status and customer show; Excel adds sheets of their lines and payments.',
    ],
    fields: [
      { name: 'New sales invoice', text: 'Opens the new invoice page.' },
      {
        name: 'Export',
        text: 'PDF or Excel of every invoice matching the search, status and customer.',
      },
      { name: 'Total billed', text: 'Value of the invoices shown.' },
      { name: 'Collections received', text: 'Payments recorded against them.' },
      { name: 'Outstanding balance', text: 'What customers still owe.' },
      { name: 'Search', text: 'Finds by invoice number, customer or GSTIN.' },
      { name: 'Status tabs', text: 'All, Draft, Issued, Partially Paid or Paid.' },
      { name: 'Show all invoices', text: 'Clears a one-customer filter.' },
      { name: 'Invoice #', text: 'The invoice number, given when it is issued.' },
      { name: 'Customer', text: 'Who is billed.' },
      {
        name: 'Issue Date / Due Date',
        text: 'When it was issued and when payment is due. Overdue ones are marked.',
      },
      { name: 'Subtotal · GST · Grand Total', text: 'Taxable value, GST and the total.' },
      { name: 'Balance Due', text: 'What is still unpaid.' },
      { name: 'Status', text: 'Draft, Issued, Partially Paid, Paid or Cancelled.' },
      { name: 'View / Issue / Pay', text: 'Open the invoice, issue a draft, or record a payment.' },
    ],
  },
  'sales/invoices/new': {
    benefits: [
      'Raise a GST invoice with the customer’s GSTIN, terms and items.',
      'From an account, the customer is filled in and you return to its Customer 360.',
    ],
    steps: [
      'Check the customer and their GSTIN, the dates and the items.',
      'Save it as a draft; its page opens, where you issue it once it is checked.',
    ],
    tips: [
      'The place of supply decides GST: the same state as yours gives CGST + SGST, another state gives IGST.',
    ],
    fields: [
      {
        name: 'Bill to',
        text: 'An account and its contact person, or a contact on their own (then enter their GSTIN and addresses).',
      },
      {
        name: 'Document',
        text: 'Tax invoice, Bill of supply (no GST), Credit note or Debit note.',
      },
      {
        name: 'Against invoice',
        text: 'For a credit or debit note: the original invoice it corrects.',
      },
      { name: 'Against challan', text: 'Optional: the delivery challan being billed.' },
      {
        name: 'Customer GSTIN',
        text: '15 characters, like 27ABCDE1234F1Z5. Printed on the invoice and used in GST returns.',
      },
      { name: 'Invoice date', text: 'The date printed on the invoice.' },
      {
        name: 'Payment terms / Due date',
        text: 'Pick the credit days, or Custom date to set the due date yourself.',
      },
      {
        name: 'Place of supply',
        text: 'The state the supply is made to. Decides CGST + SGST or IGST.',
      },
      {
        name: 'Inter-state supply',
        text: 'Shown when the place of supply is another state: IGST is charged.',
      },
      {
        name: 'Billing address / Shipping / site address',
        text: 'From the account; pick another shipping address or Same as billing.',
      },
      {
        name: 'Item name',
        text: 'Search the catalogue and pick: item number, description, HSN and rate fill in.',
      },
      { name: 'Qty / Rate ₹ / Amount ₹', text: 'Quantity, unit rate and line amount before GST.' },
      { name: 'HSN / SAC', text: 'Goods or service code for the line.' },
      { name: 'Disc % / GST %', text: 'Line discount and GST rate.' },
      { name: '+ Add item', text: 'Adds another line.' },
      {
        name: 'E-invoice already generated outside the app',
        text: 'Only for invoices registered on the GST portal or another tool: enter the IRN, e-way bill number and signed QR text. Invoices issued here get their IRN from the app.',
      },
      {
        name: 'Notes / Terms and conditions',
        text: 'Printed on the invoice: bank details, delivery terms, payment and warranty terms.',
      },
      { name: 'Taxable value · GST · Total', text: 'Totals, with the IGST or CGST + SGST split.' },
      { name: 'Save', text: 'Saves a draft and opens its page, where you issue it.' },
    ],
  },
  'sales/invoices/:id': {
    benefits: [
      'One tax invoice on one page: GSTIN, lines with CGST + SGST or IGST, totals and payments.',
      'Shows the balance due and whether it is overdue.',
    ],
    steps: [
      'Check the lines and taxes, then Issue tax invoice.',
      'Click Record payment, enter the amount, mode and UTR, then Confirm payment.',
      'Back returns to the list, or to the Customer 360 you came from.',
      'PDF downloads the printed invoice with its GST split; Excel saves it with its lines and payments.',
    ],
    tips: [
      'On a milestone invoice, retention and the advance change only what is payable now, not the taxable value or the GST.',
    ],
    fields: [
      { name: 'Billed to / GSTIN', text: 'The customer and their GSTIN.' },
      {
        name: 'Invoice total / Paid / Balance due',
        text: 'The total, what has been received and what is left.',
      },
      { name: 'Invoice date / Due date', text: 'When issued and when payment is due.' },
      {
        name: 'Sales order / Delivery challan',
        text: 'The order and challan the invoice was raised from.',
      },
      {
        name: 'IRN / e-Way Bill',
        text: 'The e-invoice reference number and e-Way Bill, once generated.',
      },
      { name: 'Billing / Shipping / Supply', text: 'Addresses and the place of supply.' },
      {
        name: 'Line items & GST',
        text: 'Part, HSN, qty, rate, taxable value, GST and total per line.',
      },
      { name: 'Taxable subtotal · IGST / CGST · SGST · Total', text: 'The GST split and totals.' },
      {
        name: 'Less: advance received / Less: retention / Payable now',
        text: 'On milestone invoices: what is deducted and what the customer pays now.',
      },
      {
        name: 'Payments received',
        text: 'Each payment’s date, mode, reference, amount and remarks.',
      },
      {
        name: 'Issue tax invoice',
        text: 'Issues a draft: the number is given and it can be paid.',
      },
      { name: 'Record payment', text: 'Opens the payment form.' },
      { name: 'Amount ₹', text: 'The amount received, up to the balance due.' },
      { name: 'Mode', text: 'NEFT / RTGS, UPI, Cheque, Cash or Credit/Debit Card.' },
      { name: 'UTR / transaction reference', text: 'Optional bank reference, e.g. UTR-9821034.' },
      { name: 'Remarks', text: 'Optional bank ledger notes.' },
      { name: 'Confirm payment', text: 'Records the payment and reduces the balance due.' },
      { name: 'Cancel invoice', text: 'Cancels the invoice, after you confirm.' },
      {
        name: 'PDF / Excel',
        text: 'Downloads the printed invoice, or an Excel file with lines and payments.',
      },
    ],
  },
  renewals: {
    benefits: [
      'No AMC lapses unnoticed. Every renewal due in the next 90 days is listed.',
      'Reminders go out 30 and 7 days before the end date.',
      'Renewal quotes are drafted for you from last term’s value plus your uplift.',
    ],
    steps: [
      'Choose 30, 60 or 90 days to see what is coming up.',
      'Check and issue any renewal quote a customer has asked for, or click Draft renewal quote yourself.',
      'Use Mark lost if a customer will not renew.',
      'Use Settings to set the yearly uplift and the pipeline renewal enquiries go into.',
    ],
    tips: ['Renewals appear once an installed-base machine has an AMC end date within 90 days.'],
    fields: [
      { name: 'Refresh', text: 'Checks the installed base again for AMCs coming due.' },
      { name: 'Settings', text: 'Yearly uplift, AMC item code and renewal pipeline.' },
      { name: 'Due in 30 days / Due in 90 days', text: 'How many contracts end in those windows.' },
      {
        name: 'At risk · 15 days, no quote',
        text: 'Contracts ending within 15 days with no quote yet.',
      },
      { name: 'Renewed this quarter', text: 'Contracts renewed so far this quarter.' },
      { name: 'Ending within', text: 'Shows renewals ending within 30, 60 or 90 days.' },
      { name: 'Search renewals', text: 'Finds by machine, serial, site or customer.' },
      {
        name: 'Asked for a call / Asked for a quote',
        text: 'Shows when the customer answered a reminder.',
      },
      {
        name: 'Draft renewal quote',
        text: 'Drafts a renewal quotation from last term’s value plus your uplift.',
      },
      { name: 'Open quotation →', text: 'Opens the renewal quote to check and issue.' },
      {
        name: 'Mark lost',
        text: 'Takes the renewal off the board with a reason; it counts against the renewal rate.',
      },
      { name: 'Yearly uplift (%)', text: 'Added to last term’s value on renewal quotes.' },
      { name: 'AMC item code', text: 'The catalogue item used for the AMC line on the quote.' },
      {
        name: 'Pipeline for renewal enquiries',
        text: 'Where renewal enquiries go; the default pipeline if none is chosen.',
      },
    ],
  },
  spares: {
    benefits: [
      'Sell consumables (filters, kits, oils) when customers actually need them.',
      'Due dates are worked out from each machine and its wear rules.',
      'Quote all of a customer’s due parts in one go.',
    ],
    steps: [
      'Set up which parts each model wears out, and how often, under Rules.',
      'Review the parts now due, grouped by customer.',
      'Quote the due parts, or send a Re-order link so the customer can order them.',
      'Click Changed today when a part is replaced, to restart its clock.',
      'Turn on Customer reminders to message customers automatically.',
    ],
    fields: [
      { name: 'Check now', text: 'Runs the daily check against the installed base straight away.' },
      {
        name: 'Rules',
        text: 'Opens the wear-part rules page; the count shows how many there are.',
      },
      {
        name: 'Customer reminders',
        text: 'Opens the WhatsApp reminder settings; “· on” when switched on.',
      },
      { name: 'Customer group', text: 'Each customer with parts coming due, and how many.' },
      { name: 'Quote', text: 'Drafts one quotation for all the customer’s due parts.' },
      { name: 'Re-order link', text: 'Sends the customer their personal spares re-order page.' },
      {
        name: 'Part row',
        text: 'Machine, part, quantity and due date, with Reminded, Followed up, Asked for a call or Quoted shown when they apply.',
      },
      {
        name: 'Changed today',
        text: 'Records the part was replaced today and restarts its clock.',
      },
      { name: 'Dismiss', text: 'Hides the part until it is next due.' },
      {
        name: 'Send reminders automatically',
        text: 'Once a day each customer with parts due gets one message listing them.',
      },
      {
        name: 'Approved WhatsApp template',
        text: 'Body values: customer name, parts due, earliest due date. Quick-reply buttons draft the quote or alert the team.',
      },
      {
        name: 'Follow up if there’s no answer after (days)',
        text: 'How long to wait before following up.',
      },
      { name: 'Follow-ups at most', text: 'How many follow-ups, up to three.' },
      {
        name: 'Follow-up template',
        text: 'The template for follow-ups, or the same as the reminder.',
      },
      { name: 'Send due reminders now', text: 'Sends today’s reminders immediately.' },
    ],
  },
  'spares/rules': {
    benefits: [
      'Say once which parts each machine model wears out and how often.',
      'Every machine on the installed base is checked against the rules daily, so due parts appear by themselves.',
    ],
    steps: [
      'Enter the machine make and model, the spare part number and description.',
      'Set the default quantity, replacement interval and procurement lead time, then add the rule.',
      'Use Edit or Delete on a rule in the list to change or remove it.',
    ],
    tips: ['A part shows on Spares due once it is within its lead time of the due date.'],
    fields: [
      { name: 'Back to Spares Due', text: 'Returns to the list of parts due.' },
      { name: 'Active Rules', text: 'How many rules are set.' },
      { name: 'Equipment Models Covered', text: 'How many machine models have a rule.' },
      { name: 'Daily Inspection', text: 'The daily check matching rules to the installed base.' },
      { name: 'Machine Model', text: 'The make and model the rule applies to.' },
      { name: 'Part Number / Description', text: 'The wear part.' },
      { name: 'Default Qty', text: 'How many are needed per machine.' },
      { name: 'Interval (Days)', text: 'How often the part is replaced.' },
      {
        name: 'Lead Time (Days)',
        text: 'How long it takes to get; the part shows as due this long ahead.',
      },
      { name: 'Edit / Delete', text: 'Loads the rule into the form, or removes it.' },
      { name: 'Machine Make', text: 'E.g. Atlas Copco. Must match the installed base.' },
      { name: 'Machine Model (form)', text: 'E.g. GA 37 or Sinamics G120.' },
      {
        name: 'Spare Part Number / Part Description',
        text: 'E.g. AF-2901, heavy duty air filter cartridge.',
      },
      { name: 'Default Quantity', text: 'Quantity quoted per machine.' },
      { name: 'Replacement Interval (Days)', text: 'Days between replacements.' },
      { name: 'Procurement Lead Time (Days)', text: 'Days needed to source the part.' },
      {
        name: 'Add Replacement Rule / Update Replacement Rule',
        text: 'Saves the new rule (Add), or the changes to the rule being edited (Update).',
      },
      { name: 'Cancel Edit', text: 'Clears the form without saving.' },
    ],
  },
  collections: {
    benefits: [
      'Get paid sooner with automatic, polite WhatsApp reminders.',
      'Reminders stop by themselves once your ERP shows the invoice is paid.',
      'See every unpaid invoice from Tally or SAP in one list.',
    ],
    steps: [
      'Make sure your ERP is connected under Integrations.',
      'Open Settings and choose the approved reminder template.',
      'Switch reminders on: 3 days before the due date, then 7 and 15 days overdue.',
      'Check the list for invoices that are still unpaid after the last reminder.',
    ],
    fields: [
      { name: 'Settings', text: 'Reminder template, credit days and pay link.' },
      { name: 'Send due reminders now', text: 'Sends every reminder due today straight away.' },
      { name: 'Outstanding', text: 'Total unpaid across the invoices.' },
      { name: 'Overdue', text: 'Amount and count past their due date.' },
      {
        name: 'Collected by pay link this month',
        text: 'Paid through reminder pay links this month.',
      },
      { name: 'Invoice', text: 'The ERP invoice number.' },
      { name: 'Customer', text: 'Who owes the money.' },
      {
        name: 'Due',
        text: 'Due date; “est.” means the ERP gave none, so invoice date plus your credit days is used.',
      },
      { name: 'Outstanding (column)', text: 'Balance left on the invoice.' },
      { name: 'Reminders', text: 'How many have gone and when the last was sent.' },
      { name: 'Remind now', text: 'Sends this customer a reminder now.' },
    ],
  },
  'collections/settings': {
    benefits: [
      'Choose the approved WhatsApp template your reminders use.',
      'Set the credit days used when the ERP gives no due date, and add a pay link.',
    ],
    steps: [
      'Pick the approved template and check the credit days.',
      'Tick Send reminders automatically (and the pay link if wanted), then Save.',
      'The pay link can be ticked once a payment gateway is connected in Settings › Payments.',
    ],
    fields: [
      {
        name: 'Send reminders automatically',
        text: 'Sends reminders 3 days before due, then 7 and 15 days overdue.',
      },
      {
        name: 'Approved WhatsApp template',
        text: 'Body values in order: customer name, invoice number, amount outstanding, due date. Add a URL button ending in a variable for the pay link.',
      },
      { name: 'Credit days', text: 'Used to work out the due date when the ERP gives none.' },
      {
        name: 'Include a pay link for the amount outstanding',
        text: 'Adds a payment link through your connected gateway. Needs a gateway in Settings › Payments.',
      },
      { name: 'Save / Cancel', text: 'Saves the settings, or leaves without saving.' },
    ],
  },
  reorders: {
    benefits: [
      'Customers order spares themselves from a personal WhatsApp link, at their own prices.',
      'Every order arrives as a draft quotation, ready to check and issue.',
      'Dispatch and delivery are tracked through to the customer.',
    ],
    steps: [
      'Click Send a re-order link to give a customer their personal page.',
      'Check each request’s quotation in Quotations, and issue it.',
      'When it is won, click Dispatch, then mark In transit and Delivered as it ships.',
      'Use Portal settings to set up how the portal works.',
    ],
    fields: [
      {
        name: 'Refresh tracking',
        text: 'Reads the latest courier tracking for open shipments now.',
      },
      { name: 'Portal settings', text: 'Opens the re-order portal settings.' },
      {
        name: 'Send a re-order link',
        text: 'Sends a customer their personal re-order page on WhatsApp.',
      },
      {
        name: 'Waiting for the customer’s approver',
        text: 'Requests a buyer sent that their company’s approver hasn’t passed yet: received, buyer, company, parts and value before GST.',
      },
      { name: 'Received', text: 'When the request came in.' },
      { name: 'Customer', text: 'Who sent it.' },
      { name: 'Quotation', text: 'The quotation it became.' },
      { name: 'Parts / Before GST', text: 'How many parts and their value before GST.' },
      { name: 'PO / delivery', text: 'The customer’s PO number, delivery site and note.' },
      {
        name: 'Status',
        text: 'Where the request is; “Outside credit terms” warns the customer is over their limit.',
      },
      {
        name: 'Delivery',
        text: 'Courier and docket once dispatched, with In transit, Delivered and Problem to update it.',
      },
      { name: 'Dispatch', text: 'For a won request: records how it was sent.' },
    ],
  },
  'reorders/send': {
    benefits: [
      'Gives one customer their personal re-order page on WhatsApp.',
      'The link also shows here, to copy into an email or another chat.',
    ],
    steps: [
      'Choose the customer, then Continue: the link goes on WhatsApp.',
      'Copy the link if it could not be sent, then Done to return to Re-orders.',
    ],
    fields: [
      {
        name: 'Choose the customer',
        text: 'The contact who gets the link. The link is personal and expires after the days set in Portal settings.',
      },
      { name: 'Continue', text: 'Sends the link on WhatsApp.' },
      {
        name: 'Re-order link',
        text: 'The link, to copy. The customer confirms with a code on WhatsApp before prices show.',
      },
      { name: 'Send to another customer', text: 'Starts again for someone else.' },
      { name: 'Done / Cancel', text: 'Returns to Re-orders.' },
    ],
  },
  'reorders/settings': {
    benefits: [
      'Decide what a customer request becomes: a draft quotation, or an order paid by link.',
      'Set the page heading, link lifetime, minimum order, stock display and sign-in.',
    ],
    steps: [
      'Switch the portal on and choose what happens when a customer sends a request.',
      'Set the heading, link days, minimum order and the WhatsApp templates, then Save.',
    ],
    fields: [
      {
        name: 'Portal on',
        text: 'Customers can open their links and send requests only while this is on.',
      },
      {
        name: 'Send for quotation',
        text: 'A request becomes a draft quotation for your team to check and issue.',
      },
      {
        name: 'Order and pay',
        text: 'The quotation is issued at once and paid on a Razorpay link; paying marks it won and issues the stock. Needs payments on the plan and a Razorpay account in Settings › Payments.',
      },
      {
        name: 'Heading on the page / A line under it',
        text: 'What customers see at the top of their page.',
      },
      { name: 'Links work for (days)', text: 'How long each link stays valid.' },
      { name: 'Minimum order, ₹', text: 'The smallest request a customer can send.' },
      { name: '“Limited stock” below', text: 'Stock under this shows as limited.' },
      {
        name: 'Show customers exact quantities',
        text: 'Shows “12 in stock” instead of in stock, limited or on order.',
      },
      {
        name: 'Sign in with WhatsApp number and password',
        text: 'Lets customers sign in without a link, setting a password with a WhatsApp code.',
      },
      {
        name: 'Public catalogue',
        text: 'Anyone can look up your parts and send an enquiry; enquiries arrive as quotation drafts, unverified.',
      },
      {
        name: 'Show list prices in the public catalogue',
        text: 'Otherwise parts show “price on request”.',
      },
      {
        name: 'Link template',
        text: 'Approved WhatsApp template used to send links (at most one body variable: name). None sends only inside the 24-hour window.',
      },
      {
        name: 'Code template',
        text: 'Template for the sign-in code; can be the same as field sign-off.',
      },
      { name: 'Save / Cancel', text: 'Saves the settings, or leaves without saving.' },
    ],
  },
  'reorders/dispatch/:quotationId': {
    benefits: [
      'Records how a won re-order was sent, with the docket to track it.',
      'The customer can be told on WhatsApp, with the tracking link.',
    ],
    steps: [
      'Enter the transporter and docket, LR or AWB number, or get Shiprocket rates and pick a courier.',
      'Add the tracking link, expected date, packages and freight if known, then Dispatch.',
    ],
    fields: [
      { name: 'Transporter or courier', text: 'Who carries the goods, e.g. VRL Logistics.' },
      { name: 'Docket, LR or AWB number', text: 'The tracking number.' },
      { name: 'Tracking link', text: 'Web address where the shipment can be tracked.' },
      { name: 'Expected', text: 'Expected delivery date.' },
      { name: 'Packages', text: 'Number of packages.' },
      { name: 'Freight, ₹', text: 'Freight cost, if known.' },
      { name: 'Delivery PIN code / Weight, kg', text: 'Used to get Shiprocket rates.' },
      {
        name: 'Get rates',
        text: 'Shows courier rates and days from Shiprocket; pick one, book it there and enter its AWB.',
      },
      {
        name: 'Dispatch',
        text: 'Saves the shipment; it then shows in the Delivery column on Re-orders.',
      },
      { name: 'Cancel', text: 'Returns without saving.' },
    ],
  },
};
