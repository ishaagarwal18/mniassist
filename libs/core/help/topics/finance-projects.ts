import type { HelpTopic } from '../help-topics';

const PROJECT_FORM_FIELDS = [
  { name: 'Name', text: 'What the project is called, e.g. the plant and the line. Required.' },
  {
    name: 'End-user',
    text: 'The account of the company that owns the plant, not the consultant or contractor. Required; search for it by name.',
  },
  { name: 'Sector', text: 'The industry the plant is in, used to filter the board and the list.' },
  {
    name: 'Our scope, ₹',
    text: 'What our share of the project is worth. Type 45,00,000 or 4.5 Cr; the value it reads is shown under the box.',
  },
  { name: 'Site', text: 'The plant or line name at the location, e.g. CRM-2 plant.' },
  {
    name: 'City · State',
    text: 'Where the site is. The city shows on the board card and in the list.',
  },
  {
    name: 'Identified · Spec issue · Tender closes · Award expected · Commissioning',
    text: 'The key dates. Fill in what you know; the nearest one coming up shows on the board as the next key date.',
  },
  {
    name: 'Next step',
    text: 'The next thing to do on the project, e.g. a technical presentation to the consultant.',
  },
  {
    name: 'Due',
    text: 'When the next step should be done. The project page shows it as late once the date has passed.',
  },
  { name: 'Status note', text: 'Anything the team should know about where the project stands.' },
  { name: 'Owner', text: 'The person responsible for the project. The owner always sees it.' },
  { name: 'Team', text: 'Tick the colleagues who work on the project; they see it too.' },
  {
    name: 'Summary panel',
    text: 'A live preview of the name, end-user, city, our scope, the key dates in order and the owner, with a bar for how many sections are filled.',
  },
  {
    name: 'Create project / Save changes',
    text: 'Saves the project. A problem with the form, such as a missing name or end-user, is shown under the summary.',
  },
  {
    name: 'Cancel',
    text: 'Leaves without saving and goes back to the project, or to the projects list.',
  },
];

/** Help topics with field details for the finance-projects screens. Merged over the base topics in help-topics.ts. */
export const FINANCE_PROJECTS_TOPICS: Readonly<Record<string, HelpTopic>> = {
  projects: {
    benefits: [
      'Work a deal where it is really decided: with the consultant writing the spec, months before an enquiry arrives.',
      'Every company with a say in it in one place: end-user, consultant, EPC contractor, panel builders, OEM.',
      'Tender alerts that match your keywords arrive here as suggestions, ready to become projects.',
    ],
    steps: [
      'Click New project and fill in its end-user, site, value and key dates.',
      'Add the consultant, the EPC contractor and the panel builders under Parties, and the people at each.',
      'Drag the card along the board as the project moves; Awarded asks who won, Closed asks how it ended.',
    ],
    tips: [
      'A card that says "Who is writing the spec?" is past Identified with no consultant or EPC contractor recorded.',
      'Mark a decision maker who is against us as a Blocker: the card shows “Blocker who decides” in red.',
      'Without “see all projects” you see only the projects you own or are on the team of.',
    ],
    fields: [
      { name: 'Tender feed', text: 'Opens the tender feed settings and the alerts it has read.' },
      {
        name: 'Competitor brands',
        text: 'Opens the list of competitor brands, our brands and specification categories used on projects.',
      },
      { name: 'New project', text: 'Opens the form for a new project.' },
      {
        name: 'View: Board / List',
        text: 'Board shows a column per stage to drag cards between; List shows a table you can sort. Your choice is remembered.',
      },
      { name: 'Search', text: 'Finds projects by name, reference, site or city.' },
      { name: 'Stage', text: 'List view only: shows one stage, or Any stage.' },
      { name: 'Sector', text: 'Shows projects in one sector, or Any sector.' },
      {
        name: 'Key date in the next 30 days',
        text: 'Shows only projects with a key date coming up within 30 days.',
      },
      { name: 'Open only', text: 'List view only: hides projects that are closed.' },
      {
        name: 'Suggested from tenders',
        text: 'Tender alerts the feed matched to your keywords, with the buyer, value, closing date, score and the words matched.',
      },
      {
        name: 'Create project',
        text: 'Makes a project from the suggested tender and raises the weight of the words it matched.',
      },
      {
        name: 'Not relevant',
        text: 'Dismisses the suggestion and lowers the weight of the words it matched.',
      },
      {
        name: 'Tender documents',
        text: 'Opens the tender’s documents on the site the alert came from.',
      },
      {
        name: 'Board column',
        text: 'One stage, with how many projects are in it, their total value and who decides at that stage.',
      },
      {
        name: 'Card',
        text: 'The project, end-user, city, our scope, days in the stage, the consultant and the specified-in rate. Warnings show when no one is writing the spec, a blocker decides, or nothing has happened in 60 days.',
      },
      {
        name: 'Project · End-user · Site city · Stage',
        text: 'List columns: the project with its reference, the end-user, the site city and the stage (with the outcome once closed).',
      },
      { name: 'Our scope', text: 'What our share of the project is worth.' },
      { name: 'Next key date', text: 'The nearest key date still to come, and what it is.' },
      { name: 'Specified-in', text: 'How much of the specification, by value, names our brand.' },
      { name: 'Open enquiries', text: 'Enquiries on the project that are still open.' },
      { name: 'Owner', text: 'The person responsible for the project.' },
      { name: 'Watch', text: 'Warnings for the project, such as no spec writer recorded.' },
    ],
  },
  'projects/new': {
    benefits: [
      'A project record takes a few minutes and saves retyping on every enquiry it produces.',
      'The end-user, site, value and key dates are kept once, for everyone on the team.',
    ],
    steps: [
      'Name the project and find the end-user’s account.',
      'Add the site, sector, our scope and the key dates.',
      'Choose the owner and tick the team, then click Create project and add the parties on the project page.',
    ],
    tips: ['Type values as 45,00,000 or 4.5 Cr.'],
    fields: PROJECT_FORM_FIELDS,
  },
  'projects/:id/edit': {
    benefits: [
      'Keep the dates and next step current so the board stays right.',
      'Hand a project to another owner, or add people to its team.',
    ],
    steps: [
      'Change the details and click Save changes.',
      'Changing the end-user moves the End-user role to the new account.',
    ],
    tips: ['The owner and team see the project; managers with "see all projects" see every one.'],
    fields: PROJECT_FORM_FIELDS,
  },
  'projects/:id': {
    benefits: [
      'See who decides, who supports us and who blocks us, on one page.',
      'Record how far the specification names our brand, category by category.',
      'Open an enquiry for each bidder straight from the project, and everything that happened, newest first.',
    ],
    steps: [
      'Overview: the stage, dates, value and next step. Click a stage on the bar to move the project.',
      'Parties: tick each company’s roles and save, then add its people with their influence and attitude.',
      'Specification: record, per product category, whether the spec names our brand or a competitor’s.',
      'Enquiries: open an enquiry for a bidder, or link an existing one by its reference.',
      'Timeline: every stage move and change, and your notes.',
    ],
    tips: [
      'A person is added through their company: link the contact to the account first.',
      'Until the project is awarded several bidders quote the same scope, so the forecast counts only the highest of them.',
    ],
    fields: [
      {
        name: 'Edit details',
        text: 'Opens the form to change the name, end-user, site, dates, next step, owner and team.',
      },
      { name: 'Delete', text: 'Deletes the project. Shown only to people allowed to delete it.' },
      { name: 'Our scope', text: 'What our share of the project is worth.' },
      {
        name: 'Specified-in',
        text: 'How much of the specification, by value, names our brand. Green from 50%.',
      },
      { name: 'Enquiries', text: 'How many enquiries are linked to the project.' },
      { name: 'Next date', text: 'The nearest key date coming up and how far away it is.' },
      {
        name: 'Stage bar',
        text: 'Identified, Design, Specified, Tender, Awarded, Closed. Click a stage to move the project there; who decides at that stage is shown.',
      },
      {
        name: 'Who won?',
        text: 'Asked when moving to Awarded: the party the job was awarded to. Required.',
      },
      {
        name: 'How did it end?',
        text: 'Asked when moving to Closed: Won (ordered from us), Lost or Dropped. Required.',
      },
      { name: 'Note', text: 'Optional reason for the move, kept on the timeline.' },
      { name: 'Move', text: 'Moves the project to the chosen stage.' },
      {
        name: 'Overview · Parties · Specification · Enquiries · Timeline',
        text: 'The tabs of the project. The counts show the number of parties, the specified-in rate and the enquiries.',
      },
      {
        name: 'Next step',
        text: 'What happens next and when it is due; marked late once the date has passed. Add one if none is set.',
      },
      {
        name: 'Details',
        text: 'Outcome, who it was awarded to, end-user, site, sector, our scope and the status note.',
      },
      { name: 'People', text: 'The owner and the team who can see the project.' },
      { name: 'Key dates', text: 'Each key date and how far away it is.' },
      {
        name: 'Companies on the project',
        text: 'Each company with its roles ticked: End-user, Consultant, EPC contractor, Panel builder, System integrator, OEM, Competitor distributor. One end-user; a company with two roles is added once.',
      },
      {
        name: 'Save parties',
        text: 'Saves the companies and roles. Enabled once you change something.',
      },
      {
        name: 'Influence map',
        text: 'The people at each company, grouped by role, with their influence, attitude and when they last wrote in.',
      },
      { name: 'Influence', text: 'Decision maker, Influencer, User or Gatekeeper.' },
      {
        name: 'Attitude',
        text: 'Unknown, Supporter, Neutral or Blocker. A blocker who is a decision maker is shown in red at the top.',
      },
      {
        name: 'Add people / Edit people · Save people',
        text: 'Pick contacts of that company to add, set their influence and attitude, then save.',
      },
      {
        name: 'Category · Status · Brands named · Value',
        text: 'One row per product category in the specification: whether our brand is named, the brands named and what the category is worth.',
      },
      {
        name: 'Status (specification)',
        text: 'Unknown (not seen yet), Named (only our brand), Named or equivalent, Competitor named, or Open (no brand named).',
      },
      {
        name: 'Value of this category',
        text: 'Weights the specified-in rate. Unknown categories aren’t counted in the rate.',
      },
      {
        name: 'Our brands named · Competitor brands named',
        text: 'Tick the brands the clause names. Both lists are set under Competitor brands.',
      },
      {
        name: 'Clause text',
        text: 'The clause as written in the spec, kept with who confirmed it and when.',
      },
      {
        name: 'Record / Change · Remove · Add category',
        text: 'Record or change a category’s status, remove it, or add a category not on the standard list.',
      },
      {
        name: 'Enquiry · Company · Stage · Value · Quotes',
        text: 'The enquiries linked to the project, with the bidder, stage, value and number of quotations.',
      },
      { name: 'Unlink', text: 'Removes the enquiry from the project; the enquiry itself is kept.' },
      {
        name: 'Open an enquiry for a bidder',
        text: 'Choose a bidder company (EPC contractor, panel builder or system integrator) and their contact, then click Open enquiry.',
      },
      {
        name: 'Enquiry reference · Link',
        text: 'Links an existing enquiry by its reference, e.g. ENQ-2026-0042.',
      },
      {
        name: 'Timeline · Add note',
        text: 'Every change, stage move and note with who did it and when. Type a note, such as what the consultant said, and click Add note.',
      },
    ],
  },
  'projects/report': {
    benefits: [
      'See the open projects by stage, and what our scope in each stage is worth.',
      'Compare the win rate when the specification names our brand with the rate when it doesn’t.',
      'Find the brands and the product categories you lose to most.',
    ],
    steps: [
      'Pick the period: projects closed in it are counted for wins and losses.',
      'Read the funnel for today, then the win rates and the losses below it.',
    ],
    tips: [
      'A project counts as specified-in when at least half its specification, by value, names our brand.',
      'Losses by brand include lost enquiries where a competitor was given as the winner.',
    ],
    fields: [
      {
        name: 'Period',
        text: '3M, 6M, 12M or 24M: how far back closed projects and lost enquiries are counted. The open pipeline is always as of today.',
      },
      { name: 'Projects', text: 'Back to the projects board.' },
      {
        name: 'Open pipeline',
        text: 'What our scope is worth across all open projects, and how many there are.',
      },
      {
        name: 'Won in period',
        text: 'Value of projects won in the period, with the count won and lost.',
      },
      {
        name: 'Overall win rate',
        text: 'Won as a share of the projects closed won or lost in the period.',
      },
      {
        name: 'Value lost to competitors',
        text: 'Value lost to named competitor brands in the period, and how many brands.',
      },
      {
        name: 'Open projects by stage',
        text: 'Per stage: who decides, how many projects and their value.',
      },
      {
        name: 'Does being specified-in pay off?',
        text: 'Win rate for specified-in projects against the rest, and the difference in points.',
      },
      {
        name: 'Lost to brand',
        text: 'Each competitor brand with the projects and enquiries lost to it and the value lost, biggest first.',
      },
      {
        name: 'Lost by specification category',
        text: 'Product categories where the specification named a competitor, with how many projects.',
      },
    ],
  },
  'projects/tender-feed': {
    benefits: [
      'Tender alerts you already receive become suggested projects, read and matched for you.',
      'The same tender from two alert services shows once.',
      'Nothing becomes a project until someone chooses Create project.',
    ],
    steps: [
      'Switch the feed on, list the words to look for, such as VFD, PLC or MCC panel, and click Save.',
      'List the addresses your alerts come from, or create a forwarding address and forward alerts to it.',
      'Choose Create project or Not relevant on each suggestion on the projects board.',
    ],
    tips: [
      'Not relevant lowers the words it matched; Create project raises them.',
      'You can paste an alert here to try the feed before connecting anything.',
      'Alerts are read by the AI model; if it isn’t set up for your workspace, ask your MNI Assist contact to switch it on.',
    ],
    fields: [
      {
        name: 'Paste an alert',
        text: 'Opens a box to paste a tender alert email by hand. The feed must be on and saved first.',
      },
      { name: 'Back to projects', text: 'Returns to the projects board.' },
      {
        name: 'Feed is on / Feed is paused',
        text: 'Whether new alerts are read and scored as they arrive.',
      },
      { name: 'Last 24 hours', text: 'Alerts read in the last day against the daily limit.' },
      {
        name: 'Suggested · Projects made · Keywords',
        text: 'Alerts waiting for a decision, alerts turned into projects, and how many keywords you look for.',
      },
      {
        name: 'Subject · Email text',
        text: 'In the paste box: the alert’s subject (optional) and its full text. Queue alert sends it to be read.',
      },
      {
        name: 'All · Suggested · Project made · Being read · Other',
        text: 'Filters the recent alerts by what happened to them, with a count on each.',
      },
      { name: 'Refresh', text: 'Reloads the alerts.' },
      {
        name: 'Alert',
        text: 'The status, when it arrived, title, buyer, location, tender number, value, closing date, score and matched words, or the problem if it couldn’t be read.',
      },
      {
        name: 'Score',
        text: 'How well the alert matched your keywords and their learned weights.',
      },
      {
        name: 'Tender documents · Open project',
        text: 'Opens the tender’s documents, or the project made from the alert.',
      },
      {
        name: 'Read tender alerts and suggest projects',
        text: 'The switch that turns the feed on or off.',
      },
      {
        name: 'Matching keywords',
        text: 'Words to look for in alerts. Press Enter to add. The small number is the learned weight; strong words are highlighted.',
      },
      {
        name: 'Allowed senders',
        text: 'Addresses or domains, e.g. gem.gov.in, whose mail in your connected mailbox is read.',
      },
      {
        name: 'Discard · Save',
        text: 'Undo or save changes to the settings. Unsaved changes are flagged.',
      },
      {
        name: 'Email forwarding',
        text: 'An inbound address for alerts that don’t reach your connected mailbox. Alerts older than 30 days are skipped.',
      },
      {
        name: 'Create forwarding address / Replace address · Copy',
        text: 'Makes the address; copy it straight away, as it is shown only once. Replacing it stops the old address working.',
      },
    ],
  },
  'projects/competitors': {
    benefits: [
      'One list of the brands you compete with, used in specifications, lost enquiries and reports.',
      'Our brands and the specification categories are set once for every project.',
    ],
    steps: [
      'Click Add common brands, then remove or rename any you don’t meet.',
      'List the makes we sell under Brands we sell, and the product categories a specification is read by, then Save settings.',
    ],
    tips: ['Our own brands are left out when common brands are added.'],
    fields: [
      { name: 'Back to projects', text: 'Returns to the projects board.' },
      {
        name: 'Add common brands',
        text: 'Adds a starter list of well-known automation brands, leaving out the brands we sell.',
      },
      {
        name: 'In pickers / Hidden from pickers',
        text: 'Whether the brand is offered when recording a specification or a lost enquiry.',
      },
      {
        name: 'Also sold as',
        text: 'Other names the brand goes by, comma-separated, e.g. Allen-Bradley for Rockwell Automation. Click Save aliases.',
      },
      {
        name: 'Hide from pickers / Show in pickers',
        text: 'Hides a brand without losing the records that name it, or brings it back.',
      },
      {
        name: 'Brand name',
        text: 'In Add a competitor: the brand to add, with optional aliases. Click Add brand.',
      },
      {
        name: 'Brands we sell',
        text: 'The makes we sell, used to tell when a spec names us. Leave blank to use the brands in your product catalogue.',
      },
      { name: 'Copy catalogue brands', text: 'Fills Brands we sell from your product catalogue.' },
      {
        name: 'Specification categories',
        text: 'The product categories a project specification is read by, e.g. Drives, PLCs, Cables.',
      },
      { name: 'Save settings', text: 'Saves our brands and the categories.' },
    ],
  },
  'billing/due': {
    benefits: [
      'Every billing milestone ready to invoice, across all project orders, in one list.',
      'A milestone left ready for two days shows amber, so no stage bill is forgotten.',
    ],
    steps: [
      'Set a billing plan on the sales order: its milestones become ready as the order is confirmed, dispatched, a test is signed or a date arrives.',
      'Click Prepare invoice: a draft opens with the milestone’s share of each line and the retention; check it and issue it.',
    ],
    tips: ['Retention comes off what is payable now, not the taxable value or the GST.'],
    fields: [
      { name: 'Customer · Order', text: 'Who the order is for and its number.' },
      {
        name: 'Milestone',
        text: 'The stage of the billing plan that is ready, e.g. 30% on dispatch.',
      },
      {
        name: 'Trigger',
        text: 'What made it ready: order confirmed, advance received, whole order dispatched, each dispatch (its share), FAT, SAT or commissioning signed, or a date.',
      },
      { name: 'To bill', text: 'The amount this milestone bills.' },
      {
        name: 'Ready since',
        text: 'When the milestone became ready and how many days ago. Amber from two days.',
      },
      {
        name: 'Prepare invoice',
        text: 'Makes a draft invoice for the milestone, with its share of each order line and the retention held back.',
      },
      {
        name: 'Open draft',
        text: 'Shown instead when a draft already exists: opens it to check and issue.',
      },
    ],
  },
  'billing/reports': {
    benefits: [
      'Every project order’s billing at a glance: billed, received, unbilled and retention held.',
      'Retention coming due and bank guarantees ending soon, so neither is missed.',
    ],
    steps: [
      'Pick how far ahead to look: 30 to 180 days.',
      'Open an order from its row to bill a ready milestone or chase retention.',
    ],
    fields: [
      {
        name: 'Looking ahead',
        text: 'Next 30, 60, 90 or 180 days: the window for retention coming due and guarantees ending.',
      },
      {
        name: 'Billed · Unbilled',
        text: 'Across all orders with a billing plan: what has been invoiced and what is still to invoice.',
      },
      { name: 'Retention held', text: 'Retention customers still hold on your invoices.' },
      {
        name: 'Retention past its due date',
        text: 'Retention that should already have been released. Red when above zero.',
      },
      {
        name: 'Billing status by order',
        text: 'Per order: value, billed, received, unbilled, retention held, retention overdue and how many milestones are ready to bill.',
      },
      {
        name: 'Retention due … and overdue',
        text: 'Each invoice whose retention falls due in the window or is overdue, with the amount outstanding and days overdue.',
      },
      {
        name: 'Open the retention ledger',
        text: 'Goes to the retention page to request or record releases.',
      },
      {
        name: 'Bank guarantees ending …',
        text: 'Guarantees whose validity ends in the window: kind, number, bank, amount, valid-to date and days left.',
      },
    ],
  },
  'billing/retention': {
    benefits: [
      'Every rupee customers hold back as retention, with the date it is due back.',
      'Due retention is flagged, and after 30 days unreleased it goes to collections.',
      'Bank guarantees you hold are listed with their expiry, next to the retention.',
    ],
    steps: [
      'When retention falls due, send the release request: download the letter, Mark requested, or Email the request.',
      'When the customer pays, click Record release and enter the amount, date and UTR: it is paid on the invoices, oldest first.',
    ],
    tips: [
      'Set when retention is due back on the order’s billing plan: a date, or months after a milestone.',
      'Write off only what the customer will never pay; it won’t be asked for again.',
    ],
    fields: [
      { name: 'Still owed only', text: 'Hides retention already released or written off.' },
      {
        name: 'Retention held · Past its due date',
        text: 'Totals outstanding, and how much of it is overdue.',
      },
      {
        name: 'Invoice · Milestone',
        text: 'The invoice that held the retention back, its date, and the milestone it billed.',
      },
      {
        name: 'Held · Released · Outstanding',
        text: 'What was held, what has come back and what is still owed.',
      },
      {
        name: 'Release',
        text: 'When it comes back: on a date, at the end of the defects period, or against a bank guarantee.',
      },
      { name: 'Due', text: 'The date it is due back, with days overdue once past.' },
      {
        name: 'Status',
        text: 'Not due, Due, Requested, Released or Written off. “With collections” shows once it has been passed to collections.',
      },
      {
        name: 'Write off',
        text: 'Writes off the outstanding retention on that invoice after you confirm.',
      },
      {
        name: 'Release letter (PDF)',
        text: 'Downloads the letter asking the customer to release the retention due on this order.',
      },
      { name: 'Mark requested', text: 'Records that you asked for the release yourself.' },
      {
        name: 'Email the request',
        text: 'Emails the release request to the customer and marks it requested.',
      },
      {
        name: 'Record release',
        text: 'Opens the form to record money received against the order’s retention.',
      },
      {
        name: 'Amount received (₹) · Received on · Reference (UTR)',
        text: 'What came in, the date and the bank reference. Record applies it to the oldest invoices first.',
      },
      {
        name: 'Bank guarantees held',
        text: 'Each guarantee held on an order: kind (advance or performance), number, bank, amount, valid-to date and status (Active, Due for return, Returned, Invoked, Expired). Record them on the sales order.',
      },
    ],
  },
  'oem/registrations': {
    benefits: [
      'Every deal registered with an OEM in one list, with its OEM reference and end date.',
      'You are reminded 30 and 7 days before a registration ends while the deal is still open.',
    ],
    steps: [
      'Click Register a deal, or Register deal on an enquiry.',
      'Record the OEM’s registration number when it approves, and Won or Lost when the deal ends.',
    ],
    tips: ['Request special prices from a registration: they carry its OEM and customer.'],
    fields: [
      { name: 'Special prices', text: 'Opens the list of special price agreements.' },
      { name: 'Register a deal', text: 'Opens a new deal registration.' },
      {
        name: 'Search',
        text: 'Finds registrations by our reference, the OEM’s reference or the products.',
      },
      {
        name: 'Status',
        text: 'Shows one status: Requested, Approved, Rejected, Expired, Won or Lost, or Any status.',
      },
      {
        name: 'Reference',
        text: 'Our reference, with the OEM’s registration number under it once approved.',
      },
      {
        name: 'OEM · Customer',
        text: 'The OEM it is registered with, and the customer and project.',
      },
      { name: 'Products', text: 'What the deal covers, as described on the registration.' },
      { name: 'Value', text: 'The estimated value of the deal.' },
      { name: 'Ends', text: 'The date the registration ends.' },
    ],
  },
  'oem/registrations/new': {
    benefits: [
      'The registration is kept with the enquiry, the customer and the products.',
      'From an enquiry, the customer, project and value are filled in.',
    ],
    steps: [
      'Choose the OEM and the customer, and describe the products.',
      'Save, send it to the OEM, and record its registration number when it approves.',
    ],
    tips: ['Only suppliers marked as OEMs in OEM settings can be chosen.'],
    fields: [
      { name: 'Registrations', text: 'Back to the list of deal registrations.' },
      { name: 'OEM', text: 'The OEM the deal is registered with. Required.' },
      { name: 'OEM’s registration number', text: 'Fill in when the OEM approves the deal.' },
      { name: 'Customer', text: 'The customer the deal is for. Search by name.' },
      {
        name: 'Enquiry · Project',
        text: 'The enquiry and project the registration came from, when it was made from one.',
      },
      {
        name: 'Registered on · Ends on',
        text: 'When the deal was registered and when the OEM’s protection ends.',
      },
      { name: 'Estimated value (₹)', text: 'What the deal is expected to be worth.' },
      { name: 'Products', text: 'What the deal covers, e.g. 12 × G120 drives, 2 × S7-1500 PLCs.' },
      { name: 'Note', text: 'Anything else about the registration.' },
      { name: 'Save', text: 'Saves the registration. A missing field is shown above the button.' },
    ],
  },
  'oem/registrations/:id': {
    benefits: [
      'See whether the OEM approved the deal, and when the registration ends.',
      'Special prices made under it are counted here.',
    ],
    steps: [
      'Type the OEM’s registration number and click OEM approved, or OEM rejected.',
      'Mark Deal won or Deal lost when it ends.',
    ],
    fields: [
      { name: 'Registrations', text: 'Back to the list of deal registrations.' },
      {
        name: 'Request special price',
        text: 'Starts a special price request carrying this registration’s OEM, customer and enquiry.',
      },
      {
        name: 'Status',
        text: 'Requested, Approved, Rejected, Expired, Won or Lost, with the days until it ends and how many special prices were made under it.',
      },
      {
        name: 'OEM approved · OEM rejected',
        text: 'Records the OEM’s answer. Approving needs the OEM’s registration number filled in.',
      },
      { name: 'Deal won · Deal lost', text: 'Records how the deal ended.' },
      { name: 'OEM', text: 'The OEM the deal is registered with.' },
      { name: 'OEM’s registration number', text: 'The number the OEM gives when it approves.' },
      { name: 'Customer · Enquiry · Project', text: 'Who the deal is for and where it came from.' },
      {
        name: 'Registered on · Ends on',
        text: 'When the deal was registered and when the protection ends. You are reminded 30 and 7 days before.',
      },
      {
        name: 'Estimated value (₹) · Products · Note',
        text: 'The deal’s value, what it covers and any notes.',
      },
      { name: 'Delete · Save', text: 'Deletes the registration, or saves your changes.' },
    ],
  },
  'oem/spa': {
    benefits: [
      'Every special price from your OEMs, with the support approved and the quantity left.',
      'Agreements ending in the next 30 days stand out, so none expires unused.',
    ],
    steps: [
      'Click Request special price, or Special price on an enquiry.',
      'Open one to download the request, record the OEM’s decision, extend or cancel it.',
    ],
    tips: ['Search by part number to find every agreement that covers a part.'],
    fields: [
      { name: 'Deal registrations', text: 'Opens the list of deals registered with OEMs.' },
      { name: 'Request special price', text: 'Opens a new special price request.' },
      {
        name: 'Search',
        text: 'Finds agreements by our reference, the OEM’s reference or a part number.',
      },
      {
        name: 'Status',
        text: 'Requested, Approved, Partly approved, Rejected, Expired or Cancelled, or Any status.',
      },
      {
        name: 'Ending in the next 30 days',
        text: 'Shows only agreements that end within 30 days.',
      },
      {
        name: 'Reference · OEM · Customer',
        text: 'Our reference and the OEM’s, the OEM, and the customer (or any party of the project) with the project.',
      },
      { name: 'Parts', text: 'How many parts the agreement covers.' },
      {
        name: 'Support approved',
        text: 'The total support the OEM approved: normal buy less special buy, times the approved quantity.',
      },
      { name: 'Left', text: 'Units still to be used at the special price.' },
      { name: 'Valid to', text: 'The end date, with the days left.' },
    ],
  },
  'oem/spa/new': {
    benefits: [
      'From an enquiry, the parts on its latest quotation are filled in with your buy prices.',
      'The request goes to the OEM as an Excel or PDF made from these lines.',
    ],
    steps: [
      'Choose the OEM, how it pays (claim back or billed at the special price) and the customer.',
      'Check the parts, quantities and normal buy prices, and click Save the request.',
    ],
    fields: [
      { name: 'Special prices', text: 'Back to the list of special prices.' },
      { name: 'OEM', text: 'The OEM to ask. Only suppliers marked as OEMs are listed.' },
      {
        name: 'How the OEM pays',
        text: 'We claim it back after invoicing, or the OEM bills us the special price. Claim-back lines go on the OEM’s claim when you invoice.',
      },
      { name: 'Customer', text: 'One customer, or leave it for any party of the project.' },
      {
        name: 'Project · Enquiry · Deal registration',
        text: 'Where the request came from, when made from one.',
      },
      { name: 'Valid to', text: 'The end date you are asking for.' },
      { name: 'Note', text: 'Anything the OEM should know.' },
      {
        name: 'Part name · Part number · Description',
        text: 'The part asked for. Search the catalogue to fill it in.',
      },
      { name: 'Qty', text: 'How many units you are asking the special price for.' },
      { name: 'Normal buy (₹)', text: 'What you normally pay the OEM for one unit.' },
      { name: 'Price to ask (₹)', text: 'The special buy price you want.' },
      {
        name: 'Resale rule · Resale (₹ or %)',
        text: 'The OEM’s condition on your selling price: a fixed price, not below a price, or a maximum discount %.',
      },
      { name: 'Add a part · Remove', text: 'Adds a line, or removes one.' },
      {
        name: 'Save the request',
        text: 'Saves the request; then download it as Excel or PDF to send.',
      },
    ],
  },
  'oem/spa/:id': {
    benefits: [
      'The OEM’s decision is kept per part: approved quantity, special price and resale rule.',
      'Support per unit is worked out for you, ready for the claim after invoicing.',
    ],
    steps: [
      'Download the request and email it to the OEM.',
      'When it answers, paste its rows or type them, give its reference and the dates, and click Record the decision.',
    ],
    tips: [
      'A quantity of 0 refuses a part; approving less than asked makes it partly approved.',
      'Extend an agreement when the OEM extends it; an expired one comes back.',
    ],
    fields: [
      {
        name: 'Request (Excel) · Request (PDF)',
        text: 'Downloads the request made from the parts, to email to the OEM.',
      },
      {
        name: 'Status',
        text: 'Requested, Approved, Partly approved, Rejected, Expired or Cancelled, with days to the end, support approved and units left.',
      },
      {
        name: 'Extend to · Extend',
        text: 'Moves the end date when the OEM extends the agreement. Works on approved, partly approved and expired agreements.',
      },
      {
        name: 'Delete · Cancel it',
        text: 'Deletes the agreement, or cancels it so it is no longer used on quotes.',
      },
      {
        name: 'Agreement',
        text: 'The OEM, how it pays, the customer, project, enquiry, deal registration, end date and note.',
      },
      {
        name: 'Parts',
        text: 'Per part: asked, approved, used and left quantities, normal buy, special buy, support per unit and the resale rule.',
      },
      {
        name: 'Paste the OEM’s approval · Fill from paste',
        text: 'Paste rows from the OEM’s email or Excel (part number, quantity, special price, resale price if given) to fill the decision.',
      },
      { name: 'Approved qty', text: 'The quantity the OEM approved. 0 refuses the part.' },
      { name: 'Special buy (₹)', text: 'The special price the OEM approved for one unit.' },
      {
        name: 'Resale rule · Resale (₹ or %)',
        text: 'Fixed price, Not below, or Max discount %, as the OEM set it.',
      },
      {
        name: 'OEM’s approval reference · Valid from · Valid to',
        text: 'The OEM’s reference for the agreement and the dates it applies.',
      },
      {
        name: 'Record the decision',
        text: 'Saves the OEM’s answer and sets the status to approved, partly approved or rejected.',
      },
    ],
  },
  'oem/claims': {
    benefits: [
      'Every claim to an OEM with what was claimed, settled and is still outstanding.',
      'Claims are aged by band, and lines not submitted after 7 days stand out in red.',
    ],
    steps: [
      'Issue invoices with claim-back special prices: their lines go on the OEM’s draft claim the same day.',
      'Open a claim to export it, submit it and record the OEM’s credit notes.',
    ],
    tips: ['Filter by age band to chase the claims over 90 days first.'],
    fields: [
      { name: 'Special prices', text: 'Opens the list of special prices.' },
      { name: 'Outstanding', text: 'Total still to be paid by OEMs across the claims shown.' },
      { name: 'Over 90 days', text: 'Outstanding on claims more than 90 days old.' },
      {
        name: 'Lines not submitted after 7 days',
        text: 'Claim lines sitting in a draft for more than 7 days. Red when above zero.',
      },
      {
        name: 'OEM · Status · Age',
        text: 'Filters by OEM, by status (Draft, Submitted, Partly settled, Settled, Rejected, Written off) and by age band (0–30, 31–60, 61–90, over 90 days).',
      },
      { name: 'Open only', text: 'Hides settled, rejected and written-off claims.' },
      {
        name: 'Claim',
        text: 'The claim reference, with warnings for late lines and the OEM’s deadline.',
      },
      { name: 'Period', text: 'The month or quarter the claim covers.' },
      {
        name: 'Lines · Claimed · Settled · Outstanding',
        text: 'How many invoice lines, what was claimed, what the OEM has paid and what is left.',
      },
      { name: 'Age', text: 'Days since the claim started.' },
    ],
  },
  'oem/claims/:id': {
    benefits: [
      'One row per invoice line, with the customer, part, quantity and support, ready for the OEM.',
      'A part payment leaves the rest outstanding and aged.',
    ],
    steps: [
      'Export it for the OEM (Excel and the invoice PDFs), send it, and mark it submitted.',
      'When the OEM pays, record its credit note; mark refused lines rejected, or write off what it won’t pay.',
    ],
    tips: ['Leave the line amounts blank to spread a credit note over the oldest invoices first.'],
    fields: [
      { name: 'Claims', text: 'Back to the list of claims.' },
      {
        name: 'Export for the OEM',
        text: 'Downloads the claim with its invoice copies, in the form to send to the OEM.',
      },
      {
        name: 'Status · Period · Submitted',
        text: 'Where the claim stands, the period it covers, and when it was submitted with the OEM’s acknowledgement.',
      },
      {
        name: 'Claimed · Settled · Rejected · Written off · Outstanding',
        text: 'What was claimed, paid by the OEM, refused, written off and still owed, with the claim’s age.',
      },
      {
        name: 'OEM deadline',
        text: 'The last date the OEM accepts this claim, from the claim window in OEM settings.',
      },
      {
        name: 'Submitted on · OEM’s acknowledgement',
        text: 'The date you sent the claim and the number the OEM gave it.',
      },
      {
        name: 'Add unclaimed lines',
        text: 'Adds any claim-back invoice lines for this OEM not yet on a claim.',
      },
      { name: 'Mark submitted', text: 'Records that the claim was sent to the OEM.' },
      { name: 'Pick', text: 'Tick lines to mark them rejected together.' },
      {
        name: 'Invoice · Customer · Part · Qty · Support / unit · Amount · Settled · State',
        text: 'Each invoice line claimed, its support and what has been paid on it. State is Open, Settled, Rejected or Written off.',
      },
      {
        name: 'Mark … rejected',
        text: 'Marks the picked lines as refused by the OEM, with the reason it gave.',
      },
      {
        name: 'Credit note number · Date · Amount (₹)',
        text: 'The OEM’s credit note. Type amounts against lines, or leave them blank to spread it over the open lines, oldest invoice first.',
      },
      { name: 'Record credit note', text: 'Saves the credit note and settles the lines it pays.' },
      {
        name: 'Write off the rest',
        text: 'Writes off what is still open on the claim that the OEM won’t pay.',
      },
      {
        name: 'Credit notes',
        text: 'The credit notes recorded on the claim, with dates and amounts.',
      },
    ],
  },
  'oem/reports': {
    benefits: [
      'Claim ageing by OEM, so the oldest money is chased first.',
      'Margin recovered: what was claimed and what the OEM actually paid.',
      'Special prices ending in 30 days with units still left, and usage against every approval.',
    ],
    steps: [
      'Pick the period for margin recovered; the ageing and expiry are as of today.',
      'Open a special price or a claim from its row to act on it.',
    ],
    fields: [
      {
        name: 'Period for margin recovered',
        text: 'How many months back claim lines are counted for margin recovered.',
      },
      { name: 'Claims outstanding', text: 'What OEMs still owe on all claims.' },
      {
        name: 'Outstanding over 90 days',
        text: 'The part of it more than 90 days old. Red when above zero.',
      },
      {
        name: 'Margin recovered in the period',
        text: 'Share of support claimed in the period that the OEMs have paid.',
      },
      {
        name: 'Claim ageing by OEM',
        text: 'Outstanding per OEM in 0–30, 31–60, 61–90 and over-90-day bands, the total, and lines not yet submitted.',
      },
      {
        name: 'Margin recovered',
        text: 'Per OEM: claimed, settled, rejected, written off and the recovered rate.',
      },
      {
        name: 'Special prices ending in 30 days',
        text: 'Agreements ending soon that still have units left, with the units and support left.',
      },
      {
        name: 'Usage against the approved quantity',
        text: 'Per approved part: approved, used, left, quantity on open quotes and the share used.',
      },
    ],
  },
  'oem/settings': {
    benefits: [
      'Only suppliers marked as OEMs are offered for deal registrations and special prices.',
      'Each OEM’s claim period and deadline are kept for the claims.',
      'Claims can post journal entries to your accounts, if you switch it on.',
    ],
    steps: [
      'Tick OEM against the brands you get special prices from.',
      'Choose monthly or quarterly claims, and how many days after the invoice the OEM accepts them.',
      'To post claims to the books, tick Post journal entries, choose the four accounts and click Save posting.',
    ],
    tips: ['Have your accountant check the accounts before switching on journal posting.'],
    fields: [
      { name: 'Special prices', text: 'Opens the list of special prices.' },
      {
        name: 'Post journal entries for special-price claims',
        text: 'Off by default. On, claim lines debit claims receivable and credit OEM support income; the OEM’s credit note debits its payable; write-offs and rejected lines debit the write-off account.',
      },
      {
        name: 'OEM claims receivable · OEM support income · OEM payable · Write-offs',
        text: 'The ledger accounts the claim entries post to, chosen from your chart of accounts.',
      },
      { name: 'Save posting', text: 'Saves the journal posting choice and accounts.' },
      { name: 'Supplier', text: 'Each supplier from Purchasing & stock → Suppliers.' },
      { name: 'OEM', text: 'Tick if you get special prices from this supplier.' },
      { name: 'Claims', text: 'Claim period: claims grouped monthly or quarterly.' },
      {
        name: 'Claim within (days of invoice)',
        text: 'How many days after the invoice the OEM accepts a claim. Blank means no limit; you are warned before the deadline.',
      },
      {
        name: 'Open special prices',
        text: 'How many special prices with this supplier are still open.',
      },
    ],
  },
  'finance/document-posting': {
    benefits: [
      'Books issued sales invoices and approved vendor bills in the ledger without re-keying them.',
      'Stays off until your accountant has agreed the accounts.',
    ],
    steps: [
      'Turn on Post issued sales invoices and choose receivables, sales and output tax accounts.',
      'Turn on Post approved vendor bills and choose payables, purchases and input tax accounts.',
      'Optionally turn on receipts and supplier payments with a bank and a TDS payable account, then Save.',
    ],
    fields: [
      {
        name: 'Receivables',
        text: 'What customers owe; debited by an invoice, credited by a receipt.',
      },
      { name: 'Output tax', text: 'GST payable on sales.' },
      { name: 'Input tax', text: 'GST credit on purchases.' },
      {
        name: 'TDS payable',
        text: 'TDS held back from supplier payments, split across part payments.',
      },
    ],
  },
  'finance/chart-of-accounts': {
    benefits: [
      'The ledger accounts that every voucher and statement is built on.',
      'Starts from a standard Indian chart of accounts that you can extend.',
    ],
    steps: [
      'Click Bootstrap Standard COA if this workspace has no accounts yet.',
      'Click + Add Account for any ledger you need.',
      'Edit an account to rename it or make it inactive; delete only accounts with no postings.',
    ],
    tips: ['An account with journal postings can’t be deleted: make it inactive instead.'],
    fields: [
      {
        name: 'Bootstrap Standard COA',
        text: 'Adds the standard Indian manufacturing and service ledgers to an empty chart.',
      },
      { name: '+ Add Account', text: 'Opens the form for a new ledger account.' },
      { name: 'Total Accounts', text: 'How many ledger accounts the chart holds.' },
      {
        name: 'Total Assets (Debit)',
        text: 'Current balance of all asset accounts: bank, receivables, inventory, plant.',
      },
      {
        name: 'Total Liabilities (Credit)',
        text: 'Current balance of all liability accounts: payables, GST/TDS, loans.',
      },
      {
        name: 'Operating Revenue',
        text: 'Current balance of revenue accounts: product sales, AMC and service.',
      },
      { name: 'Search', text: 'Finds accounts by code, name or sub-category.' },
      {
        name: 'All · Assets · Liabilities · Equity · Revenue · Expenses',
        text: 'Shows one category of accounts: 1xxx assets, 2xxx liabilities, 3xxx equity, 4xxx revenue, 5/6xxx expenses.',
      },
      { name: 'Account Code', text: 'The 4-digit ledger code.' },
      { name: 'Account Title & Description', text: 'The account name and what it is used for.' },
      {
        name: 'Category · Sub-Category',
        text: 'Where the account sits in the statements, e.g. Liability › Duties and Taxes (GST / TDS).',
      },
      {
        name: 'Nature',
        text: 'Dr (Debit) or Cr (Credit): the side the account normally increases on.',
      },
      { name: 'Current Ledger Balance', text: 'The balance from posted vouchers.' },
      { name: 'Status', text: 'Active accounts can be used in new entries; inactive ones can’t.' },
      {
        name: 'Edit',
        text: 'Changes the name, description and whether the account is active. The code, category and normal balance are fixed, as past entries are reported by them.',
      },
      {
        name: 'Delete',
        text: 'Deletes an account with no postings. Not offered on system accounts.',
      },
    ],
  },
  'finance/chart-of-accounts/new': {
    benefits: [
      'Add the ledgers your business needs, such as each bank account or a cost head.',
      'The code places the account in the right statement automatically.',
    ],
    steps: [
      'Type a unique 4-digit code and the account name.',
      'Choose the category, sub-category and normal balance, add any opening balance, then click Create Ledger Account.',
    ],
    tips: ['Pick the code and category carefully: they can’t be changed once entries are posted.'],
    fields: [
      {
        name: 'Back to Chart of Accounts',
        text: 'Returns to the list of accounts without saving.',
      },
      {
        name: 'Account Code',
        text: 'A unique 4-digit code: 1xxx asset, 2xxx liability, 3xxx equity, 4xxx revenue, 5/6xxx expense.',
      },
      {
        name: 'Account Name',
        text: 'The full ledger title as shown in statements and the audit trail, e.g. ICICI Bank Operating Account.',
      },
      { name: 'Category', text: 'Asset, Liability, Equity, Revenue or Expense.' },
      {
        name: 'Sub-Category',
        text: 'The group within the category, e.g. Bank and Cash, Sundry Debtors, Duties and Taxes (GST / TDS), Cost of Goods Sold.',
      },
      {
        name: 'Normal Balance Nature',
        text: 'Debit for accounts that increase with debits (assets, expenses); Credit for those that increase with credits (liabilities, equity, revenue).',
      },
      {
        name: 'Opening Balance (₹)',
        text: 'The balance carried forward at the start of the financial year.',
      },
      {
        name: 'Account Description & Purpose',
        text: 'What the account is for, such as statutory notes or bank details.',
      },
      {
        name: 'Create Ledger Account',
        text: 'Saves the account. A problem with the form is shown above the button.',
      },
    ],
  },
  'finance/journal-entries': {
    benefits: [
      'Records adjustments, transfers and other entries that are not invoices or bills.',
      'Will not save unless debits equal credits.',
      'A posted voucher is never edited: reverse it instead, so the audit trail stays complete.',
    ],
    steps: [
      'Click + New Journal Voucher, choose the voucher type and add the ledger lines.',
      'Click Save Journal Voucher: it is saved as a draft.',
      'Open the draft and click Post to General Ledger to update the balances.',
    ],
    tips: ['Only drafts can be edited or deleted.'],
    fields: [
      { name: '+ New Journal Voucher', text: 'Opens the form for a new voucher.' },
      {
        name: 'Total Journal Vouchers · Posted Vouchers · Draft Vouchers',
        text: 'How many vouchers there are, how many are posted and how many are waiting to be posted.',
      },
      {
        name: 'Total Debits / Credits',
        text: 'The total of posted vouchers. Debits always equal credits.',
      },
      { name: 'Search', text: 'Finds vouchers by number, narration or reference document number.' },
      { name: 'All · Posted · Drafts', text: 'Shows all vouchers, or only posted or draft ones.' },
      {
        name: 'Voucher # · Date · Type · Narration · Total Amount (₹) · Status',
        text: 'Each voucher with its type (journal, sales, purchase, payment, receipt, contra), amount and status. Click a row to see it.',
      },
      { name: 'Post to General Ledger', text: 'Posts a draft so it updates the ledger balances.' },
      {
        name: 'Edit Voucher · Delete Voucher',
        text: 'Change or permanently delete a draft voucher.',
      },
      {
        name: 'Reverse Voucher',
        text: 'Cancels a posted voucher; it stays on record as cancelled.',
      },
      { name: 'Voucher Narration & Audit Note', text: 'Why the voucher was made.' },
      {
        name: 'General Ledger Posting Lines',
        text: 'Each line’s account code and name, line narration, and debit or credit amount.',
      },
    ],
  },
  'finance/journal-entries/new': {
    benefits: [
      'Debits and credits are totalled as you type, so you see straight away if the voucher is out of balance.',
      'Each line can carry its own narration and cost centre.',
    ],
    steps: [
      'Pick the voucher date and type, and write the narration.',
      'Add a line for each debit and each credit with + Add Ledger Line.',
      'When it shows Balanced, click Save Journal Voucher. It is saved as a draft, ready to post.',
    ],
    tips: ['Leave the voucher number blank to have it numbered automatically.'],
    fields: [
      { name: 'Back to Journal Vouchers', text: 'Returns to the list without saving.' },
      { name: 'Voucher Number', text: 'Leave blank to number it automatically on save.' },
      { name: 'Voucher Date', text: 'The date the entry is booked on.' },
      {
        name: 'Voucher Type',
        text: 'General Journal (JV), Sales, Purchase, Payment, Receipt or Contra voucher.',
      },
      {
        name: 'Narration & Audit Note',
        text: 'The business reason for the entry and any statutory reference.',
      },
      {
        name: 'General Ledger Account',
        text: 'The account the line posts to, from the chart of accounts.',
      },
      { name: 'Line Narration', text: 'Optional description of this line.' },
      { name: 'Cost Centre', text: 'Optional cost centre code, e.g. CC-SALES.' },
      { name: 'Debit (₹) · Credit (₹)', text: 'Enter the amount on one side of each line.' },
      { name: '+ Add Ledger Line · Remove line', text: 'Adds a line, or removes one.' },
      {
        name: 'Totals',
        text: 'Total debits and credits. Shows Balanced when they are equal, or how far out of balance the voucher is.',
      },
      {
        name: 'Save Journal Voucher',
        text: 'Saves the voucher as a draft. It must balance first.',
      },
    ],
  },
  'finance/journal-entries/:id/edit': {
    benefits: [
      'Correct a draft voucher before it is posted.',
      'Totals are checked again as you change the lines.',
    ],
    steps: [
      'Change the date, type, narration or lines.',
      'When it shows Balanced, click Update Voucher.',
    ],
    tips: ['Only draft vouchers can be edited; reverse a posted one instead.'],
    fields: [
      {
        name: 'Voucher Number · Voucher Date · Voucher Type',
        text: 'The voucher’s number, date and type: General Journal (JV), Sales, Purchase, Payment, Receipt or Contra.',
      },
      { name: 'Narration & Audit Note', text: 'The business reason for the entry.' },
      {
        name: 'General Ledger Account · Line Narration · Cost Centre',
        text: 'For each line: the account, an optional description and an optional cost centre.',
      },
      { name: 'Debit (₹) · Credit (₹)', text: 'Enter the amount on one side of each line.' },
      { name: '+ Add Ledger Line · Remove line', text: 'Adds a line, or removes one.' },
      { name: 'Totals', text: 'Total debits and credits, Balanced or out of balance by how much.' },
      { name: 'Update Voucher', text: 'Saves your changes. The voucher must balance first.' },
    ],
  },
  'finance/statements': {
    benefits: [
      'Trial balance, profit and loss, and balance sheet from your posted entries.',
      'Each statement checks itself: the trial balance and the balance sheet show when they balance.',
    ],
    steps: [
      'Choose Trial Balance, Profit & Loss (P&L) Statement or Balance Sheet.',
      'Review the figures, then export to Excel or PDF, or print a copy.',
    ],
    tips: ['Only posted vouchers count: post drafts first.'],
    fields: [
      {
        name: 'Export to Excel · Export to PDF · Print',
        text: 'Saves or prints the statement on screen.',
      },
      {
        name: 'Trial Balance',
        text: 'Every account’s closing debit or credit balance, with a check that the two sides agree.',
      },
      {
        name: 'Account Code · Account Description · Debit Balance (₹) · Credit Balance (₹)',
        text: 'The trial balance columns: each account and which side its balance is on.',
      },
      {
        name: 'Profit & Loss (P&L) Statement',
        text: 'Operating revenue, cost of goods sold, expenses and net profit.',
      },
      {
        name: 'Financial Schedule / Ledger Account · Amount (₹)',
        text: 'Each line of the profit and loss statement and its amount.',
      },
      { name: 'Net Profit Margin', text: 'Net profit as a share of gross revenue.' },
      {
        name: 'Balance Sheet',
        text: 'Assets against liabilities and equity, by section with subtotals, and a check that assets equal liabilities plus equity.',
      },
      {
        name: 'TOTAL ASSETS · TOTAL LIABILITIES & EQUITY',
        text: 'The two sides of the balance sheet; they should be equal.',
      },
    ],
  },
  'finance/gst-compliance': {
    benefits: [
      'GSTR-1 and GSTR-3B summaries prepared from your invoices and bills.',
      'Generates e-invoices (IRN) and e-way bills from the same records.',
      'Input credit is matched against the GSTR-2B you import, so only credit your suppliers have filed is counted.',
    ],
    steps: [
      'Choose the return period at the top.',
      'Outward Invoices: generate the IRN for each eligible invoice, and an e-way bill for goods that need one.',
      'GSTR-2B Input Credit: upload this month’s GSTR-2B JSON, or pull it from the portal, and check what doesn’t match.',
      'GSTR-3B: enter the credit ledger opening balance and read the tax payable in cash after set-off.',
    ],
    tips: [
      'In Test or Sandbox mode, IRNs and e-way bill numbers are rehearsals and stay off your invoices.',
      'An IRN can be cancelled on the portal only within 24 hours of generating it.',
    ],
    fields: [
      {
        name: 'GST portal',
        text: 'The portal mode (Test, Sandbox, Live or Off). Opens the GST portal connection.',
      },
      { name: 'Return period', text: 'The month the summaries, register and GSTR-2B are for.' },
      {
        name: 'Outward Taxable Value',
        text: 'Taxable value of outward B2B and B2C supplies in the period.',
      },
      {
        name: 'Total Tax Output Liability',
        text: 'IGST, CGST and SGST payable on those supplies.',
      },
      {
        name: 'Net input tax credit (4C)',
        text: 'Eligible input credit: from GSTR-2B matched with your bills, or from bills marked matched by hand if no GSTR-2B is imported.',
      },
      {
        name: 'Payable in cash',
        text: 'Tax left to pay after setting credit off (Rule 88A), reverse charge included.',
      },
      {
        name: 'Outward Invoices · GSTR-1 · GSTR-2B Input Credit · GSTR-3B',
        text: 'The four tabs of the page.',
      },
      {
        name: 'Add register entry',
        text: 'Adds a document raised outside the app to the GST register. Invoices issued here are added on their own.',
      },
      {
        name: 'Invoice # · Date · Counterparty & GSTIN · Section',
        text: 'Each issued sales invoice, the buyer with GSTIN and place of supply, and its GSTR-1 section.',
      },
      {
        name: 'Taxable (₹) · Tax (₹) · Total (₹)',
        text: 'Taxable value, IGST + CGST + SGST, and the invoice value.',
      },
      {
        name: 'E-Invoice (IRN)',
        text: 'Whether the IRN is generated, with its number or the error from the portal.',
      },
      { name: 'E-Way Bill', text: 'Whether an e-way bill is needed or made, with its number.' },
      {
        name: 'Generate IRN / Retry IRN',
        text: 'Sends the invoice to the portal for an IRN, or tries again after a failure.',
      },
      { name: 'Generate E-Way', text: 'Opens the e-way bill page for the invoice.' },
      {
        name: 'Cancel IRN',
        text: 'Cancels the e-invoice with a reason. On Live it can’t be undone and is allowed only within 24 hours.',
      },
      {
        name: 'Table 4: B2B · Tables 5 & 7: B2C · Table 9B: Credit & Debit Notes',
        text: 'GSTR-1 counts and taxable values for registered buyers, unregistered buyers, and credit and debit notes.',
      },
      {
        name: 'Tax Liability Breakdown',
        text: 'IGST, CGST, SGST and cess for GSTR-1, and the total.',
      },
      {
        name: 'Upload GSTR-2B JSON',
        text: 'Imports the GSTR-2B file downloaded from the GST portal’s Returns dashboard.',
      },
      {
        name: 'Pull GSTR-2B from the GST portal',
        text: 'Downloads it straight from the portal after signing in with your portal user name and OTP. API access must be on for that user.',
      },
      {
        name: 'Matched · Tax differs · Not in books',
        text: 'GSTR-2B lines that match a bill, lines whose tax differs from the bill, and lines with no bill in your books.',
      },
      {
        name: 'Supplier · Document · Date · Reported tax (₹) · Tax in books (₹) · Status',
        text: 'Each GSTR-2B line against the matching bill.',
      },
      {
        name: 'Bills no GSTR-2B carries yet',
        text: 'Your bills the supplier hasn’t filed. Their credit can’t be taken until they file GSTR-1.',
      },
      {
        name: 'GSTR-3B Statutory Reconciliation',
        text: 'Each GSTR-3B table with taxable value, IGST, CGST, SGST, cess and total tax.',
      },
      {
        name: 'Set-off (Section 49, Rule 88A)',
        text: 'How the input credit is set off against each tax head, and what is left to pay in cash.',
      },
      {
        name: 'Credit ledger opening balance',
        text: 'Credit left in the electronic credit ledger at the start of the month, per head, from the GST portal. It is set off before any cash is paid.',
      },
      {
        name: 'Use last month’s carried-forward credit',
        text: 'Fills the opening balance from what was left after last month’s set-off.',
      },
    ],
  },
  'finance/gst-compliance/connection': {
    benefits: [
      'Choose whether e-invoices and e-way bills are rehearsed or registered for real.',
      'Test the Masters India account before going live.',
    ],
    steps: [
      'Complete the GSTIN, legal name, address, city and PIN code on the business profile.',
      'Choose the mode, enter the Masters India user name and password, and click Test connection.',
      'Click Save.',
    ],
    tips: ['Only Live numbers are legally valid and printed on invoices.'],
    fields: [
      { name: 'Back to GST compliance', text: 'Returns to the GST compliance page.' },
      {
        name: 'Documents are registered under',
        text: 'The GSTIN from your business profile that e-invoices and e-way bills are made under.',
      },
      { name: 'Status', text: 'Whether the Masters India account is connected.' },
      {
        name: 'Test',
        text: 'No account needed. Numbers start with TEST and are registered nowhere.',
      },
      {
        name: 'Sandbox',
        text: 'Real calls to the Masters India sandbox. Nothing is registered with the government.',
      },
      {
        name: 'Live',
        text: 'Registers with the government portals. These numbers are legally valid.',
      },
      { name: 'Off', text: 'E-invoices and e-way bills are not generated.' },
      {
        name: 'Username · Password',
        text: 'Your Masters India account. Your GSTIN must be added there with its e-invoice and e-way bill API credentials.',
      },
      {
        name: 'Test connection',
        text: 'Checks the account with Masters India and shows the result.',
      },
      {
        name: 'Save',
        text: 'Saves the mode and account. Without the right to change it you can only see the connection.',
      },
    ],
  },
  'finance/gst-compliance/eway/:id': {
    benefits: [
      'Generate the e-way bill from the invoice, without retyping it on the portal.',
      'Anything missing is listed before you send it.',
    ],
    steps: [
      'Fix anything listed under “Fix these first”.',
      'Choose the mode of transport, enter the vehicle or transporter, the distance and the transport document, then click Generate e-way bill.',
    ],
    tips: [
      'An e-way bill is needed for goods worth more than ₹50,000 (CGST Rule 138).',
      'The portal sets the validity from the distance: one day for every 200 km.',
      'In Test or Sandbox mode the number is a rehearsal and not a valid e-way bill.',
    ],
    fields: [
      { name: 'Back to GST compliance', text: 'Returns to the GST compliance page.' },
      {
        name: 'Invoice',
        text: 'The invoice number, date, buyer, consignee GSTIN (or Unregistered), place of supply, taxable value and invoice value.',
      },
      {
        name: 'E-way bill number',
        text: 'Once generated: the number, how long it is valid, the vehicle, transporter and distance.',
      },
      {
        name: 'Cancel e-way bill',
        text: 'Cancels it with a reason. On Live this can’t be undone and is allowed only within 24 hours; a new one can then be generated.',
      },
      { name: 'Mode of transport', text: 'Road, Rail, Air or Ship.' },
      {
        name: 'Vehicle number',
        text: 'e.g. MH14BT4590. For road, give a vehicle number or a transporter.',
      },
      {
        name: 'Distance (km)',
        text: 'Distance from dispatch to delivery. Sets how long the e-way bill is valid.',
      },
      {
        name: 'Transporter GSTIN or ID',
        text: 'The transporter’s 15-character GSTIN or transporter ID.',
      },
      { name: 'Transporter name', text: 'The transporter’s name.' },
      {
        name: 'Transport document number',
        text: 'LR number for road, RR for rail, airway bill for air, bill of lading for ship. Optional for road.',
      },
      { name: 'Document date', text: 'The date on the transport document.' },
      {
        name: 'Generate e-way bill',
        text: 'Sends the details to the portal. If it refuses, the reason is shown above.',
      },
    ],
  },
  reports: {
    benefits: [
      'Every report in one place, grouped by the question it answers.',
      'Only the reports you have access to are listed.',
    ],
    steps: [
      'Pick the report that answers your question.',
      'Choose a period at its top; the same period carries over to the other reports.',
    ],
    fields: [
      {
        name: 'Sales and marketing',
        text: 'Analytics, campaign results, ad attribution, the forecast, OEM pricing reports and the AI impact report.',
      },
      {
        name: 'Stock and money',
        text: 'Business reports, stock planning, AMC renewals and billing reports.',
      },
      { name: 'Your own views', text: 'Custom dashboards, scheduled reports and My exports.' },
      {
        name: 'Report card',
        text: 'The report’s name and what it answers. Click it to open the report.',
      },
    ],
  },
  'reports/exports': {
    summary:
      'Large exports — analytics and the audit log — run in the background and land here, with a download link that also goes to your email.',
    benefits: [
      'Ask for a year of data without waiting on the page; carry on working while it builds.',
      'Download it again from here for 7 days, from any device you sign in on.',
    ],
    steps: [
      'Start an export from Analytics or Audit logs; it appears here as Preparing, then ready to download.',
      'Select Download when it is ready, or use the link in the email.',
    ],
    tips: ['Links stop working after 7 days and the file is deleted; ask for a fresh export then.'],
    fields: [
      {
        name: 'Exports',
        text: 'Your analytics and audit log exports: the file, what it holds, its format, when you asked, until when it is kept, and its size.',
      },
      {
        name: 'Preparing…',
        text: 'The file is still being built. You are told in the app and by email when it is ready.',
      },
      { name: 'Download', text: 'Downloads the finished file. Available until the date shown.' },
      {
        name: 'Contact exports',
        text: 'Contact exports made by anyone in your workspace who can export contacts, with the number of contacts and the status.',
      },
    ],
  },
  'reports/business': {
    summary:
      'The owner’s view of stock and money: what stock is worth, how it turns over and which parts carry the business; what customers owe, how old it is and how fast payment links get paid.',
    benefits: [
      'Know the value of stock on the shelves and how many days of sales it represents.',
      'See which few parts carry most of the value (ABC), and which have not moved in 90 days.',
      'Follow collections: what was collected, how quickly links are paid, who owes the most and for how long.',
    ],
    steps: [
      'Choose the period at the top; every figure and chart follows it.',
      'Switch between the Stock and Payments tabs.',
      'Export any table to Excel or CSV from its toolbar to share it.',
    ],
    tips: [
      'Stock reports come with the re-order portal add-on; the Payments tab works without it.',
      'What customers owe comes from your connected ERP (Tally, Zoho Books…).',
    ],
    fields: [
      { name: 'Stock value', text: 'What the stock on hand is worth at cost today.' },
      {
        name: 'Issued (at cost) · Received (at cost)',
        text: 'Stock that went out and came in during the period, at cost.',
      },
      {
        name: 'Turnover',
        text: 'How many times a year the stock turns over, with the days of stock on hand.',
      },
      {
        name: 'Adjustments',
        text: 'Stock counts and write-offs in the period. Red when they reduced the value.',
      },
      {
        name: 'Stock in and out, by month (at cost)',
        text: 'A chart of issues and receipts per month.',
      },
      {
        name: 'Where the value sits (ABC by value issued)',
        text: 'A, B and C classes of parts by share of value issued. Keep A always in stock and count it often; B on a steady reorder; C ordered as needed.',
      },
      { name: 'By location', text: 'Parts, units and value held at each location.' },
      {
        name: 'Top parts by value issued',
        text: 'The parts that carried most value out of stock, with their class.',
      },
      {
        name: 'Idle stock — not issued in 90 days',
        text: 'Parts in stock with no issue for 90 days, the value tied up and when last issued. Plan stock opens stock planning.',
      },
      { name: 'Collected', text: 'Money collected in the period.' },
      {
        name: 'Links paid · Links paid, change',
        text: 'How many payment links were paid, and the change against the period before.',
      },
      { name: 'Time to pay', text: 'The median time from sending a link to it being paid.' },
      { name: 'Waiting on links', text: 'Value of payment links still open, and how many.' },
      {
        name: 'Owed by customers · Overdue',
        text: 'What customers owe from your ERP, and how much of it is past due.',
      },
      {
        name: 'Requested and collected, by month',
        text: 'A chart of the money asked for and collected per month.',
      },
      {
        name: 'Receivables ageing',
        text: 'What is owed in age buckets, with the number of invoices in each.',
      },
      {
        name: 'Who owes the most',
        text: 'Customers with the most owed and the oldest overdue days. Chase on WhatsApp opens collections.',
      },
      {
        name: 'Top paying customers',
        text: 'Customers who paid the most through links in the period.',
      },
      { name: 'Why payments failed', text: 'The reasons payments failed and how many times.' },
    ],
  },
  analytics: {
    benefits: [
      'See message volume, spend, and how templates and agents perform.',
      'See how your pipeline converts, by stage, source, owner or pipeline.',
      'Export for meetings and management reports.',
    ],
    steps: [
      'Choose a period at the top. Leave Compare on to see each figure against the period just before.',
      'Under Enquiry conversion, switch between By source, By owner, By stage and By pipeline.',
      'Click a won, lost or open number to see the enquiries behind it.',
      'Export as CSV, Excel or PDF.',
    ],
    tips: [
      'The period you pick is shared by every report screen, so it follows you from page to page.',
      'Days are counted in India Standard Time, so a message sent at 1 a.m. counts on that day.',
      'Large exports are built in the background and land in My exports.',
    ],
    fields: [
      { name: 'Period', text: 'The reporting period: a preset or your own From and To dates.' },
      { name: 'Compare', text: 'Sets each figure against the period just before.' },
      { name: 'CSV · Excel · PDF', text: 'Exports the page’s figures in that format.' },
      {
        name: 'Figures',
        text: 'The headline numbers for the period, such as messages, spend and free-of-charge messages, with the change when Compare is on.',
      },
      {
        name: 'Summarise this period',
        text: 'The assistant writes a few sentences on what moved most and where to look next, from this page’s figures only. Check anything you act on.',
      },
      { name: 'Volume by day', text: 'Messages per day, by category.' },
      {
        name: 'Spend by category',
        text: 'Each message category’s share and spend; free categories show Free.',
      },
      {
        name: 'Template performance',
        text: 'Per template: sent, delivered, read and reply rates.',
      },
      {
        name: 'Agent performance',
        text: 'Per agent: conversations, median first reply, enquiries and CSAT.',
      },
      {
        name: 'Customer satisfaction by team',
        text: 'Answers to the question sent when a conversation is resolved: Good, Okay, Poor. CSAT is the share of Good.',
      },
      {
        name: 'Enquiry conversion',
        text: 'Won, lost and open enquiries, win rate and won value, grouped by source, owner, stage or pipeline. Filter to one pipeline or All pipelines.',
      },
      {
        name: 'Why deals were lost',
        text: 'The lost reasons given, with how often each was used.',
      },
      {
        name: 'MM Lite vs standard',
        text: 'Marketing messages sent by each path, with delivery, read and reply rates and spend.',
      },
      {
        name: 'Enquiries behind this figure',
        text: 'The enquiries counted in a number you clicked: customer, outcome, value, owner and date (the most recent 200).',
      },
    ],
  },
  'analytics/campaigns': {
    benefits: [
      'See what each campaign brought in, not just how many messages were delivered.',
      'Compare campaigns on reply rate, enquiries and cost per enquiry.',
      'Know which campaigns to repeat and which to stop.',
    ],
    steps: [
      'Choose a period at the top.',
      'Read the funnel from Sent to Won to see where people drop off.',
      'Sort the table by Enquiries or Cost / enquiry; click a campaign to open it.',
    ],
    tips: [
      'An enquiry is credited to a campaign when the recipient opened it within the attribution window (shown under the funnel) of the campaign message.',
    ],
    fields: [
      {
        name: 'Campaign funnel',
        text: 'Sent, read, replied, enquiries and won across all campaigns in the period. Percentages are of messages sent.',
      },
      { name: 'Campaign · Started', text: 'The campaign and when it started.' },
      {
        name: 'Sent · Read · Replied · Reply rate',
        text: 'How many messages went out, were read and got a reply.',
      },
      {
        name: 'Enquiries · Won · Won value (₹)',
        text: 'Enquiries opened by recipients within the attribution window, how many were won, and their value.',
      },
      {
        name: 'Spend (₹) · Cost / enquiry (₹)',
        text: 'What the campaign’s messages cost, and that cost divided by its enquiries.',
      },
    ],
  },
  'analytics/ads': {
    benefits: [
      'See which Click-to-WhatsApp and lead-form ads bring conversations that turn into enquiries and orders.',
      'Connect your Meta ad account and each ad shows what it cost, per chat or lead and per enquiry.',
      'Ads that spent money and brought nothing are listed too, so you know what to switch off.',
    ],
    steps: [
      'Choose a period at the top.',
      'Select Connect an ad account and sign in with someone who can see the ad account in Meta Business Manager.',
      'Sort by Per enquiry or Won value to find the ads worth more budget.',
    ],
    tips: [
      'MNI Assist only reads spend (Meta’s ads_read permission). It cannot create, change or pause ads.',
      'Spend updates every six hours. Facebook’s sign-in lasts about 60 days; you are warned a week before it runs out.',
    ],
    fields: [
      {
        name: 'Connect an ad account',
        text: 'Signs in to Facebook to read spend from the ad accounts you choose.',
      },
      {
        name: 'Ad account',
        text: 'Each connected account with its spend in the last 30 days and when it was last updated.',
      },
      { name: 'Update now', text: 'Fetches the latest spend straight away.' },
      {
        name: 'Connect again',
        text: 'Shown when the Facebook sign-in has run out: sign in again to keep spend updating.',
      },
      {
        name: 'Disconnect',
        text: 'Stops spend updating. Spend already imported stays in the report.',
      },
      { name: 'Ad or post', text: 'The Meta ad or boosted post.' },
      {
        name: 'Chats started · Form leads',
        text: 'Chats opened from the ad, and leads from its lead form.',
      },
      { name: 'Reply rate', text: 'Share of those chats your team replied to.' },
      {
        name: 'Enquiries · Won · Won value (₹)',
        text: 'Enquiries that followed, how many were won and their value.',
      },
      {
        name: 'Spend · Per chat or lead · Per enquiry',
        text: 'What the ad cost in the period, and that cost per chat or lead and per enquiry. Needs a connected ad account.',
      },
      { name: 'Last activity', text: 'When the ad last brought a chat or lead.' },
    ],
  },
  'analytics/ads/callback': {
    summary: 'Finishing the Facebook sign-in for ad spend. Choose the ad accounts to connect.',
    benefits: [
      'The Facebook sign-in stays on the server; your browser never holds it.',
      'The last 90 days of spend are imported as soon as you connect.',
    ],
    steps: [
      'Tick the ad accounts your ads run from.',
      'Select Connect. Spend appears beside each ad in the report.',
    ],
    fields: [
      {
        name: 'Choose the ad accounts to connect',
        text: 'Each ad account the Facebook user can see, with its ID, currency and business. Accounts not active on Meta or already connected are marked.',
      },
      {
        name: 'Connect',
        text: 'Connects the ticked accounts and imports their last 90 days of spend. Connecting one already connected refreshes it.',
      },
    ],
  },
  'analytics/dashboards': {
    benefits: [
      'Your own view of just the numbers you care about.',
      'Share a dashboard with the whole team.',
      'No need to rebuild a report each week.',
    ],
    steps: [
      'Click New dashboard and give it a name.',
      'Click + Add tile, choose the metric, how to show it, its period and width.',
      'Arrange the tiles, tick Share with everyone in the workspace if the team should see it, then Save.',
    ],
    tips: ['A dashboard holds up to 12 tiles. A trend tile needs at least half the width.'],
    fields: [
      { name: 'New dashboard', text: 'Starts a new dashboard.' },
      {
        name: 'Dashboards',
        text: 'Your dashboards and the shared ones, with how many tiles each has. Click one to view it.',
      },
      {
        name: 'Edit · Delete',
        text: 'Changes the dashboard’s tiles, or deletes it. Shown to whoever can arrange it.',
      },
      { name: 'Tile', text: 'One metric with its period and value, or a day-by-day trend line.' },
      {
        name: 'Drag to reorder',
        text: 'Drag a tile to move it, or focus it and press Alt + ← / →.',
      },
      { name: 'Title', text: 'The dashboard’s name.' },
      {
        name: 'Share with everyone in the workspace',
        text: 'Makes the dashboard visible to your whole team.',
      },
      { name: 'Metric', text: 'The figure the tile shows, from the catalogue.' },
      {
        name: 'Show as',
        text: 'A number, a percentage bar or a day-by-day trend (for metrics that have one).',
      },
      {
        name: 'Period',
        text: 'Today, last 7 days, last 30 days, this month or last 90 days; some metrics are as of now.',
      },
      { name: 'Width', text: '¼, ½, ¾ or full width.' },
      { name: 'Title (optional)', text: 'Your own name for the tile instead of the metric’s.' },
      {
        name: 'Move up · Move down · Remove tile',
        text: 'Reorders a tile in the list, or removes it.',
      },
      { name: '+ Add tile · Save', text: 'Adds a tile, or saves the dashboard.' },
    ],
  },
  billing: {
    benefits: [
      'A prepaid wallet means no surprise bills.',
      'See usage against your plan’s limits at any time.',
      'Limits are applied as you go, not on the invoice.',
    ],
    steps: [
      'Check the wallet balance and your plan’s usage.',
      'Click Top up wallet before large campaigns, enter the amount and continue to payment.',
      'Click a plan under Your plan to switch. See invoices under Invoices.',
    ],
    tips: [
      'If the wallet runs out, sending carries on up to a small amount below zero, then stops until you top up.',
      'Switch on auto top-up so campaigns keep sending.',
    ],
    fields: [
      { name: 'Top up wallet', text: 'Opens the form to add money to the wallet.' },
      {
        name: 'Activate · Not now',
        text: 'Shown when you chose a plan at sign-up: activate it to unlock its features and limits.',
      },
      {
        name: 'How billing works',
        text: 'You pay a monthly plan fee plus GST, and WhatsApp message charges from a prepaid wallet. Reaching a plan limit stops that action until you upgrade.',
      },
      {
        name: 'Wallet balance',
        text: 'Money left for message charges, and about how many days it lasts at your current spend.',
      },
      { name: 'Current plan', text: 'Your plan, its agent seats and monthly fee.' },
      {
        name: 'Billed this period',
        text: 'Charged so far this period, the GST on it and when the period ends.',
      },
      { name: 'Free messages', text: 'Messages Meta didn’t charge for, and what that saved you.' },
      {
        name: 'Your wallet',
        text: 'The balance, how far below zero sending can go, and whether auto top-up is on. Add money tops it up.',
      },
      {
        name: 'Your plan',
        text: 'The plans you can move to, with what each includes. Click a plan to switch.',
      },
      {
        name: 'What you have used',
        text: 'Use of each plan limit: green is fine, amber nearly full, red reached and blocked until you upgrade.',
      },
      {
        name: 'What each message costs',
        text: 'The price taken from your wallet for each WhatsApp message category.',
      },
      {
        name: 'Wallet history',
        text: 'Every top-up (positive) and charge (red), with date, type, details, amount and the balance after.',
      },
      { name: 'Amount (₹)', text: 'How much to add to the wallet.' },
      {
        name: 'Pay with',
        text: 'The payment gateway to pay through. You pay on its secure page and the wallet is credited once payment succeeds.',
      },
      {
        name: 'No gateway yet',
        text: 'Money is added only by paying through Razorpay or PayU. Until a platform administrator turns one on, the wallet cannot be topped up.',
      },
      { name: 'Continue to payment', text: 'Takes you to the gateway to pay.' },
      {
        name: 'Low-balance threshold (₹)',
        text: 'You are alerted when the balance falls to this; with automatic top-up on, the saved card is charged then.',
      },
      {
        name: 'Pay and save card',
        text: 'Pays a first top-up by card through Razorpay and saves the card for automatic top-ups of up to ₹15,000 each.',
      },
      {
        name: 'Top-up amount (₹)',
        text: 'What each automatic top-up charges the saved card: ₹100 to ₹15,000. Above ₹15,000 RBI rules need the cardholder to approve each charge.',
      },
      {
        name: 'Top up automatically when the balance reaches the threshold',
        text: 'Charges the saved card when the balance is at or under the threshold. The wallet is credited once Razorpay confirms the charge, which can take up to a day. After three failed charges in a row it switches itself off.',
      },
      {
        name: 'Remove card',
        text: 'Deletes the saved card at Razorpay and here. Automatic top-up stops.',
      },
    ],
  },
  'billing/invoices': {
    benefits: [
      'GST invoices in one place.',
      'Check Meta’s charges against what you were billed.',
      'Mismatches that nobody has confirmed are flagged separately.',
    ],
    steps: [
      'Click Generate invoice for the period you need, then issue it.',
      'Use Check Meta’s invoice to compare the charges for one number and one month.',
      'Review any variance, then click Mark as checked.',
    ],
    tips: [
      'Free messages (service, and utility inside the 24-hour window) aren’t on Meta’s invoice and aren’t entered.',
      'Inter-state supply is charged IGST; within the state, CGST + SGST.',
    ],
    fields: [
      {
        name: 'Check Meta’s invoice',
        text: 'Compares the WhatsApp lines from Meta’s invoice with what was metered here.',
      },
      { name: 'Generate invoice', text: 'Makes a draft GST invoice for wallet usage in a period.' },
      { name: 'Invoice list', text: 'Each invoice with its number, state, period and total.' },
      { name: 'Pay now', text: 'Pays an unpaid invoice through the payment gateway.' },
      { name: 'Download PDF', text: 'Downloads the tax invoice.' },
      { name: 'Issue invoice · Cancel draft', text: 'Issues a checked draft, or cancels it.' },
      {
        name: 'Mark paid · Raise credit note',
        text: 'Records payment of an issued invoice, or raises a credit note against it.',
      },
      {
        name: 'Billed to · Place of supply',
        text: 'The customer, their GSTIN and the place of supply, which decides IGST or CGST + SGST.',
      },
      {
        name: 'Invoice lines',
        text: 'Description, SAC, quantity, GST rate and taxable value of each line, then taxable value, IGST/CGST/SGST, round off and total.',
      },
      {
        name: 'Latest month per number',
        text: 'For each WhatsApp number, whether the latest month matched Meta, was checked, or is off by a percentage.',
      },
      {
        name: 'Meter vs Meta',
        text: 'Paid messages metered here against Meta’s count, and the cost difference.',
      },
      {
        name: 'Variance by pricing category',
        text: 'Per category: messages (ours / Meta), our cost, Meta’s cost, the difference and the likely cause.',
      },
      {
        name: 'Mark as checked',
        text: 'Confirms a variance has been looked at so it stops being flagged.',
      },
      {
        name: 'WhatsApp number · Invoice number',
        text: 'In the check: the number and Meta’s invoice number, e.g. FBADS-IN-2026-0917.',
      },
      {
        name: 'Paid messages · Amount, ₹',
        text: 'Per line from Meta’s invoice: the paid messages and the amount in rupees before GST.',
      },
      {
        name: 'Check against the meter',
        text: 'Runs the comparison and shows whether it matches within tolerance.',
      },
      {
        name: 'Period start · Period end',
        text: 'In Generate: the period the invoice bills wallet usage for.',
      },
      { name: 'Customer legal name', text: 'The name printed on the invoice.' },
      { name: 'Place of supply (state code)', text: 'Two digits, e.g. 27 for Maharashtra.' },
    ],
  },
  network: {
    summary:
      'For OEMs and their dealers. The OEM invites dealers, gives each a territory and routes enquiries to them. A dealer accepts or declines the leads it is sent.',
    benefits: [
      'Every enquiry reaches the dealer who covers that customer, quickly.',
      'The OEM still sees each lead’s stage, quotes and activity after handing it over.',
      'Leads that stall can be taken back or routed again, so none are lost.',
    ],
    steps: [
      'As the OEM: click Invite a dealer, give the territory and share the code, then Edit territory for each dealer as needed.',
      'Route an enquiry to a dealer from the board. Track it under Your queue, Waiting, With dealers, Won and Lost.',
      'Use Take back or Route again if a dealer is not acting on a lead.',
      'As a dealer: enter the OEM’s invite code, then accept or decline each lead under Enquiries for us.',
    ],
    tips: [
      'Joining an OEM’s network is free on every plan; running your own network is part of Enterprise.',
      'The most specific territory match wins: a PIN prefix beats a city, a city beats a state.',
    ],
    fields: [
      { name: 'Settings · Invite a dealer', text: 'Network settings, and a new dealer invite.' },
      {
        name: 'Routed enquiries · Dealers · Enquiries for us',
        text: 'Leads you sent, your dealers, and leads OEMs have offered you.',
      },
      {
        name: 'All · Your queue · Waiting · With dealers · Won · Lost',
        text: 'Filters routed leads: not yet routed, offered and waiting, accepted, won or lost.',
      },
      {
        name: 'Routed lead',
        text: 'Your enquiry reference, the place, product line, estimated value, the dealer, time left to answer, and the dealer’s stage and quote.',
      },
      { name: 'Dealer', text: 'Each dealer’s state, open, won and lost leads, and territory.' },
      {
        name: 'Invite code · Copy code · New code',
        text: 'The code the dealer enters in their own workspace. It works once, for 14 days.',
      },
      {
        name: 'Edit territory · Pause new enquiries · End link',
        text: 'Change where a dealer gets leads, stop sending them new ones, or end the link.',
      },
      { name: 'Dealer’s name', text: 'In the invite: the dealer company.' },
      {
        name: 'PIN code prefixes · Cities · States',
        text: 'The dealer’s territory, separated by commas. Dealers matching equally take turns.',
      },
      {
        name: 'Product lines',
        text: 'Optional; blank means everything. Matched with the enquiry’s product line.',
      },
      {
        name: 'Create invite · Save territory',
        text: 'Makes the invite code, or saves the territory.',
      },
      {
        name: 'Join an OEM’s network with its invite code',
        text: 'As a dealer: type the code the OEM gave you and click Join.',
      },
      {
        name: 'Networks you belong to',
        text: 'The OEMs you are a dealer for, and your territory with each.',
      },
      {
        name: 'Offered lead',
        text: 'The enquiry, where it is, value, requirement and time left to answer. The customer’s name and number are shared once you accept.',
      },
      {
        name: 'Accept lead · Decline',
        text: 'Takes the lead into your workspace, or declines it with a reason; it goes back to the OEM.',
      },
      {
        name: 'Hand back · Open the enquiry',
        text: 'Returns an accepted lead to the OEM with a reason, or opens it in your workspace.',
      },
      {
        name: 'Messages',
        text: 'The OEM’s WhatsApp conversation with the customer, as a read-only copy, when the OEM shares it.',
      },
      {
        name: 'Offer to the next match',
        text: 'Network setting: when a dealer declines or doesn’t answer in time, the next matching dealer is offered the lead. Off, it comes back to your queue.',
      },
      {
        name: 'Hours a dealer has to accept (1–168)',
        text: 'How long a dealer has to accept before it moves on.',
      },
      {
        name: 'Consent wording',
        text: 'How customers learn a dealer may contact them. Recorded on every lead and shown to the dealer; blank uses the standard wording.',
      },
      {
        name: 'Give the dealer … WhatsApp conversation',
        text: 'Shares the last 100 messages read-only with the dealer who accepts. Switch on only if your consent wording says so.',
      },
      {
        name: 'Lead detail',
        text: 'The dealer’s reference, stage, owner, first response, quotes with their items, and activity. Refreshed hourly.',
      },
      {
        name: 'Refresh now · Take back · Close without a dealer · Route again',
        text: 'Update the dealer’s figures, pull the lead back, close it, or send it to another dealer.',
      },
    ],
  },
  'network/incoming': {
    summary:
      'For OEMs and their dealers. The OEM invites dealers, gives each a territory and routes enquiries to them. A dealer accepts or declines the leads it is sent.',
    benefits: [
      'Leads from the OEMs you deal for arrive here, matched to your territory.',
      'Accept a lead and it becomes an enquiry in your own workspace.',
    ],
    steps: [
      'Enter the OEM’s invite code and click Join.',
      'Accept or decline each lead before the time to answer runs out.',
      'Open the enquiry to work it; hand it back if you can’t.',
    ],
    tips: ['Joining an OEM’s network and receiving its leads is free on every plan.'],
    fields: [
      {
        name: 'Join an OEM’s network with its invite code',
        text: 'Type the code the OEM gave you and click Join. Codes work once, for 14 days.',
      },
      {
        name: 'Networks you belong to',
        text: 'The OEMs you are a dealer for, their state and your territory.',
      },
      {
        name: 'Offered lead',
        text: 'The enquiry, where it is, product line, estimated value, requirement and the time left to answer.',
      },
      {
        name: 'Accept lead',
        text: 'Takes the lead into your workspace. The customer’s name and number are shared once you accept.',
      },
      { name: 'Decline', text: 'Turns the lead down with a reason; it goes back to the OEM.' },
      {
        name: 'Messages',
        text: 'The OEM’s WhatsApp conversation with the customer, as a read-only copy, if the OEM shares it. Reply from your own inbox.',
      },
      { name: 'Open the enquiry', text: 'Opens the enquiry made in your workspace from the lead.' },
      { name: 'Hand back', text: 'Returns an accepted lead to the OEM, with the reason.' },
    ],
  },
  resellers: {
    benefits: [
      'Agencies and distributors sell AutoReach under their own brand and domain.',
      'Commission is worked out from each client invoice and paid out on request.',
      'The platform team approves every partner, tier and payout.',
    ],
    steps: [
      'Register as a partner; the platform team approves you.',
      'Set your branding, then set up a custom domain and add the two DNS records shown.',
      'Add your client workspaces with their plan and wholesale rate.',
      'Request a payout from Payouts when commission has built up.',
    ],
    tips: ['The platform team sees every partner here and approves tiers, domains and payouts.'],
    fields: [
      {
        name: 'Partners',
        text: 'Platform team only: every partner with status, tier, commission rate and commission accrued. Add partner adds one directly.',
      },
      {
        name: 'Register as a partner',
        text: 'Asks to join the programme. Needs the Reseller programme permission.',
      },
      {
        name: 'Status',
        text: 'Awaiting approval, Active, Suspended or Terminated. Clients and payouts open once approved.',
      },
      { name: 'Approve · Suspend · Reactivate', text: 'Platform team actions on a partner.' },
      {
        name: 'Overview · Branding & domain · Client workspaces · Commissions · Payouts',
        text: 'The partner’s tabs.',
      },
      {
        name: 'Active clients · Commission to pay out · Paid out to date · Tier',
        text: 'The partner’s headline figures.',
      },
      {
        name: 'Billing model',
        text: 'Revenue share (commission), wholesale with markup, or hybrid.',
      },
      {
        name: 'Commission rate · Wholesale discount',
        text: 'What the partner earns on client invoices, and its discount on wholesale rates.',
      },
      {
        name: 'Change tier',
        text: 'Platform team: sets the tier (Registered to Enterprise), billing model, rates and most client workspaces.',
      },
      {
        name: 'Edit contact details',
        text: 'Company, contact, website, GSTIN and the bank account commission is paid to (holder, account number, IFSC, bank).',
      },
      {
        name: 'Edit branding',
        text: 'Brand name, primary and secondary colours, logos for light and dark backgrounds, support email, help desk and email sender.',
      },
      {
        name: 'Custom domain',
        text: 'Your own address for clients. Add a CNAME record and a TXT record as shown; the certificate is issued and the domain goes live by itself.',
      },
      {
        name: 'Set up a domain · Check domain · Remove domain',
        text: 'Add or change the domain, check the DNS records now, or remove it.',
      },
      {
        name: 'Add client workspace',
        text: 'Adds a client with its plan, billing cycle, wholesale rate per month and, optionally, your price to them.',
      },
      {
        name: 'Client · Plan · Wholesale / month · Commission · Status',
        text: 'Each client workspace you manage. Change plan moves it to another plan.',
      },
      {
        name: 'Record commission',
        text: 'Records commission on a client invoice: invoice number, amount and description, credited at the partner’s rate.',
      },
      { name: 'Invoice · Invoice amount · Rate · Earned · Date', text: 'Each commission earned.' },
      {
        name: 'Request payout',
        text: 'Asks for accrued commission to be paid to your bank account on file.',
      },
      {
        name: 'Payout · Amount · Requested · Status · Reference / reason',
        text: 'Each payout with its payment reference or rejection reason. The platform team approves, rejects or marks it paid.',
      },
    ],
  },
};
