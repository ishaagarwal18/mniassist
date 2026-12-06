import type { HelpTopic } from '../help-topics';

const TEMPLATE_COMPOSER: HelpTopic = {
  benefits: [
    'Catches the issues Meta most often rejects before you submit, so approval is faster.',
    'Variables personalise one template for every customer, with sample values for the reviewer.',
    'Buttons (quick replies, a website, a phone number) turn a message into a one-tap action.',
  ],
  steps: [
    'Pick the category honestly: Marketing for promotions, Utility for updates about an order or service, Authentication for codes.',
    'Choose a header type if you want one (text, image, video or document), then write the body.',
    'Use + Add variable for anything that changes per customer, and give each a realistic sample.',
    'Add buttons if the customer should reply or act in one tap.',
    'Click Check, fix anything it flags, then Save & submit. Save draft keeps it without sending to Meta.',
  ],
  tips: [
    'Meta decides approval. Check the status on the Templates screen before building a campaign on it.',
    'Only drafts and rejected templates can be edited; an approved one has to be made again under a new name.',
  ],
  fields: [
    { name: '← All templates', text: 'Goes back to the Templates list without saving.' },
    {
      name: 'Check',
      text: 'Runs the checks for things Meta usually rejects. Results show under the editor, and the preview chip shows how many are left to fix.',
    },
    { name: 'Save draft', text: 'Saves the template in MNI Assist only. Nothing goes to Meta.' },
    { name: 'Save & submit', text: 'Saves the template and sends it to Meta for review.' },
    {
      name: 'Name',
      text: 'The template’s name at Meta, such as amc_renewal_30d. Lowercase letters, digits and underscores only.',
    },
    {
      name: 'Language',
      text: 'The language code of this version, such as en or hi. Make one template per language.',
    },
    {
      name: 'Category',
      text: 'Marketing, Utility or Authentication. A promotion is marketing however it is phrased; filing it as Utility is the fastest way to a restriction.',
    },
    {
      name: 'Header: Type',
      text: 'None, text, image, video or document. For media headers the file is chosen per send, so the preview shows a placeholder.',
    },
    { name: 'Header text', text: 'A short line above the body, up to 60 characters.' },
    {
      name: 'Draft with AI',
      text: 'Describe what the message should say and pick a tone; Draft returns a few versions to pick from, plus suggested buttons you can add with one click.',
    },
    {
      name: 'Body',
      text: 'The main message, up to 1,024 characters. The counter below shows how many you have used.',
    },
    {
      name: '+ Add variable',
      text: 'Adds the next numbered variable, such as {{1}}, at the end of the body. It is filled per customer when the template is sent.',
    },
    {
      name: 'Sample values',
      text: 'An example for each variable, such as Rajesh Kumar. Used in the preview and shown to Meta’s reviewer.',
    },
    {
      name: 'Footer',
      text: 'Optional small text under the body, up to 60 characters, such as Reply STOP to opt out.',
    },
    {
      name: 'Buttons',
      text: 'Up to 3 quick replies, one website and one call button. Labels are up to 25 characters; × removes a button.',
    },
    {
      name: '+ Quick reply / + Visit website / + Call phone number',
      text: 'Adds that kind of button. A website link can end in a variable; a phone number needs the country code, such as +912040001234.',
    },
    {
      name: 'Check results',
      text: 'Each issue found, or “Nothing flagged” when the checks pass. Meta can still reject on review.',
    },
    {
      name: 'Live preview',
      text: 'How the message will look in WhatsApp, with sample values filled in, plus chips for category, number of variables and check result.',
    },
  ],
};

const AUTOMATION_BUILDER: HelpTopic = {
  benefits: [
    'Replies, follow-ups and hand-offs happen on time without anyone watching the inbox.',
    'Branches (If…, Wait for a reply) let one automation treat each customer differently.',
    'Canvas and List show the same automation, so use whichever is clearer to you.',
  ],
  steps: [
    'Use Add step (List) or drag from the palette (Canvas) to add what should happen first.',
    'Join steps in order. On the canvas, drag from the dot on a step’s bottom edge to the next step.',
    'For If… and Wait for a reply, connect both ways out, or leave one empty to end the journey there.',
    'Add AI voice call to have the voice agent ring the contact; its two ways out are goal met and otherwise. An If… step after it can check the call’s answer, sentiment or extracted fields.',
    'Click Save, then go back to Automations and use Dry-run to check it before turning it on.',
  ],
  tips: [
    'Loops are not allowed: a step can’t lead back to an earlier one.',
    'If an automation can’t be drawn as a list, edit it on the Canvas; Save is turned off in List view so nothing is rewritten.',
  ],
  fields: [
    { name: '← All automations', text: 'Goes back to the automation list.' },
    {
      name: 'List / Canvas',
      text: 'Two views of the same automation: steps one under another, or boxes joined by arrows.',
    },
    { name: 'Save', text: 'Saves the trigger and every step. “Saved” shows next to it once done.' },
    { name: 'Automation name', text: 'The name shown on the automation list.' },
    {
      name: 'Keywords',
      text: 'For an inbound keyword trigger: the words that start it, separated by commas, such as PRICE, RATE, QUOTE.',
    },
    {
      name: 'Pipeline / When a deal reaches',
      text: 'For an enquiry stage trigger: optionally pick a pipeline and the stage that starts the automation.',
    },
    {
      name: 'Which calls / With this result',
      text: 'For AI call triggers: calls in either direction, ones the customer made or ones the agent made, and (for completed calls) whether the goal was met.',
    },
    {
      name: 'Add step',
      text: 'Adds a step at that point: Send a message, Send a template, Wait, If…, Assign to an agent, Set an attribute, Create an enquiry, Call a webhook, Start a flow, Wait for a reply, AI voice call, Send an email, Send an SMS or Create a task.',
    },
    {
      name: 'Step in / out',
      text: 'How many contacts reached the step and how many moved on from it.',
    },
    { name: '↑ ↓ ×', text: 'Move a step up or down in the list, or delete it.' },
    {
      name: 'Send a message: Message',
      text: 'Free-form text. It only goes out while the customer’s 24-hour window is open.',
    },
    {
      name: 'Reply buttons',
      text: 'Optional buttons the customer taps instead of typing. Follow with Wait for a reply to save the tapped button as an attribute.',
    },
    {
      name: 'Send a template: Template',
      text: 'An approved template for this number. Works outside the 24-hour window.',
    },
    { name: 'Wait for', text: 'How long to pause before the next step, in the unit you choose.' },
    {
      name: 'Wait for a reply (hours)',
      text: 'How long to wait for the customer to answer. If they reply, the steps below run; if not, the otherwise path runs.',
    },
    {
      name: 'Save their reply as attribute',
      text: 'Keeps what they typed or tapped on the contact under this name, so a later If… step can check it.',
    },
    {
      name: 'If the contact’s … ',
      text: 'The check for an If… step: a contact field (name, company, city, consent…), a custom attribute, or an AI call result, compared with is, is not, contains, is filled in, is empty, greater or less than.',
    },
    { name: 'Assign to', text: 'The agent the conversation is given to.' },
    {
      name: 'Set an attribute: Attribute key / Set it to',
      text: 'Writes a value on the contact under that name.',
    },
    {
      name: 'Create an enquiry: Enquiry title / Owner',
      text: 'Opens an enquiry in the pipeline with this title, optionally owned by a chosen person.',
    },
    {
      name: 'Notify endpoint',
      text: 'A webhook endpoint added under Integrations. It is sent an “automation step” event.',
    },
    {
      name: 'AI voice call: Call on, Reason, Variables',
      text: 'The line used, what the call is about and name=value pairs for the agent. Calls run 09:00–21:00 India time, only to contacts who gave call permission and haven’t opted out.',
    },
    {
      name: 'Start a flow: Flow, Message with the form, Button text',
      text: 'Sends one of your published WhatsApp Flows: your message with a button that opens the form inside WhatsApp. It only goes out while the customer’s 24-hour window is open. Their answers update the contact and, for an RFQ or service form, create the enquiry or service ticket.',
    },
    {
      name: 'Send an email: Subject, Email text',
      text: 'Emails the contact. Write {contact.name}, {contact.company}, {contact.city} or, for date triggers, {due.number}, {due.amount}, {due.date} to fill them in. Tick “marketing email” for offers: then only contacts who agreed to marketing email get it. Contacts with no email address are skipped and the journey goes on.',
    },
    {
      name: 'Send an SMS: SMS template, Values',
      text: 'Sends one of your DLT-approved SMS templates. Give each template variable a field such as contact.name, or fixed text (30 characters at most). Skipped when SMS isn’t set up, the template isn’t approved, or the contact opted out of SMS.',
    },
    {
      name: 'Create a task: Title, Notes, Due in, Priority, Assign to',
      text: 'Creates a follow-up task linked to the contact, due that many hours after this step runs. With no one chosen it goes to the contact’s owner; with no owner either, no task is made.',
    },
    {
      name: 'Wait for the result (hours)',
      text: 'How long to wait for the AI call to finish, from 1 to 168 hours.',
    },
    {
      name: 'Save extracted fields with prefix',
      text: 'Optional prefix, such as call_, for the fields the call’s analysis pulls out.',
    },
    {
      name: 'Both paths carry on with the steps below',
      text: 'For branching steps: after either path, the journey meets again and continues. Empty the otherwise path to turn it off.',
    },
    {
      name: 'Flow map',
      text: 'The automation drawn as the engine runs it: solid arrows are the main path, dashed arrows the otherwise path.',
    },
    {
      name: 'Canvas: Tidy up / Undo / Zoom / Fit',
      text: 'Lay the steps out from the trigger down, undo the last change (Ctrl+Z), zoom, or fit the whole automation on screen.',
    },
    {
      name: 'Selected step panel',
      text: 'Settings for the step picked on the canvas, where each way out goes (or nothing, to end there), and Delete step.',
    },
  ],
};

const FLOW_DESIGNER: HelpTopic = {
  benefits: [
    'Structured answers (dates, choices, quantities) instead of free text you have to read and retype.',
    'No hand-written Flow JSON: it is generated as you design.',
    'Required fields make sure you always get the details you need.',
  ],
  steps: [
    'Use + Add screen for each step of the form, in the order the customer sees them.',
    'On each screen, use + Add field and choose a type: Text, Paragraph, Dropdown, Radio buttons, Checkboxes, Date or Opt-in.',
    'Mark which fields are required, then click Save.',
    'Return to Flows to publish it and watch the Funnel once customers start using it.',
  ],
  fields: [
    { name: '← All flows', text: 'Goes back to the Flows list.' },
    {
      name: 'Save',
      text: 'Saves the screens and fields as a draft. Publishing is done from the Flows list.',
    },
    { name: 'Flow name', text: 'The name shown on the Flows list.' },
    {
      name: 'Screen title',
      text: 'The heading the customer sees on this screen. × removes the screen.',
    },
    {
      name: 'Screen webhook',
      text: 'Optional address that receives the answers from this screen when it is submitted.',
    },
    { name: 'Field name', text: 'The short key the answer is saved under, such as name.' },
    { name: 'Label', text: 'The question shown to the customer.' },
    {
      name: 'Field type',
      text: 'Text, Paragraph, Dropdown, Radio buttons, Checkboxes, Date or Opt-in.',
    },
    { name: 'Required', text: 'The customer can’t move on without answering it.' },
    { name: 'Options', text: 'For Dropdown, Radio buttons and Checkboxes: one option per line.' },
    {
      name: '+ Add field / + Add screen',
      text: 'Adds a field to this screen, or a new screen at the end.',
    },
    {
      name: 'Generated Flow JSON',
      text: 'The Flow definition WhatsApp receives, updated as you edit. You don’t need to change it.',
    },
  ],
};

const IVR_PROMPT: HelpTopic = {
  summary: 'One message in your phone menu: what callers hear, and how many keys it waits for.',
  benefits: [
    'Change what callers hear by typing it; it is spoken by text-to-speech, with no recording needed.',
    'The next call uses the change straight away.',
  ],
  steps: [
    'Give the prompt a name you will recognise in the branch lists, such as Main Menu.',
    'Type what the caller should hear, including the keys to press.',
    'Set how many digits to collect and how long to wait for a key.',
    'Tick entry point if this is the first message on an incoming call, then Create Prompt (or Update Prompt).',
    'Back on Voice / IVR, use Add branch on the prompt to say what each key does.',
  ],
  fields: [
    { name: 'Back to Voice / IVR', text: 'Goes back without saving.' },
    {
      name: 'Internal Prompt Name',
      text: 'Used in the prompt list and in the Target prompt choice when adding branches. Callers never hear it.',
    },
    {
      name: 'Spoken Text (Text-to-Speech)',
      text: 'What the caller hears, up to 1,024 characters. Say the options out loud, such as “Press 1 for Sales”.',
    },
    {
      name: 'Max Digits to Collect',
      text: 'How many keys to wait for, 1 to 10. Usually 1 for a menu.',
    },
    {
      name: 'Input Timeout (Seconds)',
      text: 'How long to wait for a key press before repeating, 1 to 60 seconds.',
    },
    {
      name: 'Make this prompt the entry point',
      text: 'Plays this prompt first on every incoming call. Only one prompt is the entry point.',
    },
    { name: 'Create Prompt / Update Prompt', text: 'Saves the prompt and returns to Voice / IVR.' },
  ],
};

const SOCIAL_CALLBACK_FIELDS = [
  {
    name: 'Finishing the sign-in with Meta…',
    text: 'Shown while the sign-in is completed. If it fails, the reason is shown; connect again from this screen.',
  },
  {
    name: 'Pick the Facebook Page to connect',
    text: 'The Pages your Facebook account manages. Click Connect on one to bring its Messenger messages into the inbox. If none are listed, sign in again and tick the Page.',
  },
  {
    name: 'Facebook Messenger / Instagram lists',
    text: 'Every connected Page or account, with its status: Setting up, Connected, Suspended or Restricted.',
  },
] as const;

/** Help topics with field details for the messaging screens. Merged over the base topics in help-topics.ts. */
export const MESSAGING_TOPICS: Readonly<Record<string, HelpTopic>> = {
  inbox: {
    benefits: [
      'One place for every customer conversation, across all connected channels.',
      'Assign conversations so each customer has one clear owner.',
      'Quote, send a payment or re-order link, or call without leaving the chat.',
    ],
    steps: [
      'Pick a conversation from the list. Use Filters to show only open, unread or your own.',
      'Click Assign to give it to a teammate, or reply yourself with Send.',
      'If the 24-hour window has closed, use Choose a template to start the conversation again.',
      'Use Call, Call on WhatsApp, Quote from this photo or Re-order link when the customer needs more than a message.',
      'Click Resolve when the conversation is done.',
    ],
    tips: [
      '“Window closed” means the customer has not messaged in 24 hours. Only approved templates can be sent then.',
      'Type / in the reply box or use Saved replies to insert a canned reply.',
      'Team notes are never sent to the customer. Type @ in a note to mention a teammate.',
    ],
    fields: [
      { name: 'Unassigned', text: 'How many conversations have no owner yet.' },
      {
        name: 'Assigned to …  ×',
        text: 'Shown when the list is limited to one person’s conversations. Click it to show everyone’s again.',
      },
      {
        name: 'Channel health strip',
        text: 'Quality and today’s sending use for the WhatsApp number, so you know if sends are at risk.',
      },
      {
        name: 'My @mentions',
        text: 'Notes where a teammate mentioned you. Click one to open its conversation.',
      },
      { name: 'Filters: Status', text: 'All, Open, Snoozed or Closed conversations.' },
      {
        name: 'Filters: Assigned to me / Unread only',
        text: 'Limit the list to your own conversations, or ones with messages nobody has read. The number shows how many match.',
      },
      {
        name: 'Filters: Reply window closing soon',
        text: 'Conversations whose free 24-hour reply window is about to close. Answer these first.',
      },
      { name: 'Clear filters', text: 'Removes every filter and the search.' },
      {
        name: 'Search conversations',
        text: 'Finds conversations by contact name, company or message text.',
      },
      {
        name: 'Collapse the conversation list',
        text: 'Narrows the list to avatars to give the chat more room.',
      },
      {
        name: 'Conversation row',
        text: 'Contact, company, channel, last message and time, with chips for work status and how long the reply window has left.',
      },
      {
        name: 'Labels',
        text: 'Tags on the conversation, such as Spares or AMC. Pick from your workspace’s labels.',
      },
      {
        name: 'Status / Priority',
        text: 'Open, Waiting on customer or Resolved, and Normal, High or Urgent priority. Used for sorting and team views.',
      },
      {
        name: 'Service window',
        text: 'Time left in the 24-hour window for free-form replies, or “closed”. Some channels have no reply window.',
      },
      {
        name: 'Call',
        text: 'Phones the contact on a normal line. Shown for SMS, email and phone contacts.',
      },
      {
        name: 'Snooze',
        text: 'Hides the conversation for 1 hour, 4 hours, until tomorrow 9:00 or until Monday 9:00. It comes back if the customer writes.',
      },
      {
        name: 'Auto-assign',
        text: 'Gives the conversation to the next agent under your assignment rules.',
      },
      {
        name: 'Summarise',
        text: 'An AI summary in a few lines for whoever picks this up next. Check it before relying on it.',
      },
      {
        name: 'Ask to call',
        text: 'Sends a WhatsApp request for permission to call. The chip shows whether the customer allowed it.',
      },
      {
        name: 'Call on WhatsApp',
        text: 'Rings the customer on WhatsApp from the browser. They must have allowed calls.',
      },
      {
        name: 'Call with AI agent',
        text: 'The channel’s published AI agent calls the customer on WhatsApp, a phone line or a SIP trunk. Add an optional reason, then Place AI call.',
      },
      {
        name: 'Call into phone menu',
        text: 'Rings the customer from the workspace’s phone number straight into its IVR menu, with no one on the line.',
      },
      { name: 'Re-order link', text: 'Sends the customer their spares re-order link.' },
      {
        name: 'Assign',
        text: 'Gives the conversation to a teammate, or Unassign it. Shows the current owner’s name once assigned.',
      },
      {
        name: 'Resolve / Reopen',
        text: 'Closes a finished conversation, or opens a closed one again.',
      },
      {
        name: 'Team notes',
        text: 'Notes only your team sees. Type @ to mention a teammate; Ctrl + Enter saves.',
      },
      {
        name: 'Message status',
        text: 'Under each message: sent, delivered, read, how many times an email was opened, or why it was not delivered.',
      },
      {
        name: 'Quote from this photo / document',
        text: 'AI reads a nameplate or RFQ the customer sent and drafts a quotation. Lines are matched to your catalogue; unmatched ones go in at ₹0 for you to price.',
      },
      {
        name: 'Draft a quote dialog',
        text: 'Shows what was read. Tick other files to read into the same quotation, then Draft quotation, or Review line by line to check every line first.',
      },
      {
        name: 'SMS template',
        text: 'An SMS reply has to be an approved DLT template. Pick one, fill in its values, check the preview and Send SMS.',
      },
      {
        name: 'Reply box',
        text: 'Type the reply; Ctrl + Enter sends. Free inside the open window; text only on some channels.',
      },
      {
        name: 'Saved replies',
        text: 'Pick a canned reply by folder or search; it goes into the reply box for a last look.',
      },
      {
        name: 'AI suggested replies',
        text: 'The sparkle button suggests replies from the conversation. Click one to put it in the reply box.',
      },
      { name: 'Attach a file', text: 'Sends an image, video, audio file or PDF. WhatsApp only.' },
      {
        name: 'Attach a document from the library',
        text: 'Sends a brochure, datasheet or other saved document.',
      },
      { name: 'Share a location', text: 'Sends a map pin, such as your works or service centre.' },
      {
        name: 'Add reply buttons',
        text: 'Sends a message with up to 3 buttons (20 characters each) and an optional footer.',
      },
      {
        name: 'Request a payment',
        text: 'Sends a secure link to pay by UPI, card or net banking. Enter the amount and what it is for.',
      },
      { name: 'Send', text: 'Sends the reply and any attached document.' },
      {
        name: 'Choose a template',
        text: 'Shown when the window has closed: free-form replies are not delivered, so start again with an approved template.',
      },
    ],
  },
  campaigns: {
    benefits: [
      'Send an approved message to a whole audience at a set time.',
      'Pre-flight checks stop sends that would breach limits or consent.',
      'Pause and resume a running campaign at any time.',
    ],
    steps: [
      'Click New campaign.',
      'Choose the channel, an approved template and an audience.',
      'Fill in any variables and set the schedule.',
      'Review the pre-flight checks and fix anything that fails, then launch.',
      'Use Pause or Resume while it runs. Results appear in Analytics.',
      'Open a campaign to reach everything about it: its template, its audience, results, wallet and follow-up automations. The breadcrumb on those screens leads back to the campaign.',
    ],
    tips: [
      'A campaign that would go over today’s sending limit is spread over several days; the pre-flight line says how many.',
      'A campaign can be auto-suspended, for example when the number’s quality drops. The reason shows on its card.',
    ],
    fields: [
      { name: 'New campaign', text: 'Opens the new campaign page.' },
      {
        name: 'Campaign card',
        text: 'Name, template, audience, sent so far against estimated recipients, and state (draft, scheduled, running, paused, suspended, completed). Click to open it.',
      },
      {
        name: 'Set up an A/B test / A/B test results',
        text: 'Try two or more templates on part of the audience first, or see how the test went.',
      },
      {
        name: 'Audience',
        text: 'The segment the campaign goes to. Only customers with the required consent receive it.',
      },
      {
        name: 'Template variables',
        text: 'For each variable, a customer field (name, company, city, state, a custom field) or fixed text, with a fallback for when the field is empty.',
      },
      { name: 'Send rate (messages a second)', text: 'How fast messages go out.' },
      {
        name: 'Send at each recipient’s best time',
        text: 'Holds each message until the hour that person usually writes to you, learned from 90 days of replies. People without enough history go at the normal time; nobody is held more than a day.',
      },
      {
        name: 'Pre-flight checks',
        text: 'Each check with ✓ (passed), ! (warning) or ✕ (blocks the send), plus recipients, estimated cost and how many days the send needs.',
      },
      {
        name: 'Schedule…',
        text: 'Sets the first send date and time (India time), repeats (once, daily, weekly, monthly), an end date, quiet hours and no marketing on Sundays.',
      },
      {
        name: 'Send now / Send (spread)',
        text: 'Starts sending. Spread means it goes over several days to stay inside the daily limit.',
      },
      { name: 'Delete', text: 'Removes a campaign that isn’t running.' },
      {
        name: 'Results',
        text: 'Sent, delivered, read, replied and clicked rates, cost per reply, failed, withheld (no consent or limits), opted out and spend.',
      },
      {
        name: 'Recipients',
        text: 'Each contact with their status and, for failures, why. Filter by status.',
      },
      { name: 'Errors', text: 'Failures grouped by Meta error, with what to do about each.' },
      {
        name: 'Pause / Resume / Cancel',
        text: 'Stop a running campaign for now, carry on with a paused or suspended one, or stop it for good.',
      },
      {
        name: 'Everything about this campaign',
        text: 'Links to its template, audience, results, wallet and follow-up automations.',
      },
    ],
  },
  'campaigns/:id/ab-test': {
    benefits: [
      'Find out which template customers respond to before sending to everyone.',
      'The winner goes to the rest of the audience automatically.',
    ],
    steps: [
      'Pick the metric and how much of the audience to test on.',
      'Add two or more variants, each with its own approved template.',
      'Save, then send the campaign and watch the results here.',
    ],
    tips: [
      'The test can only be changed while the campaign is a draft.',
      'Each variant needs a different template, and every weight must be more than 0.',
    ],
    fields: [
      { name: '← Campaigns', text: 'Goes back to the campaign list.' },
      {
        name: 'Pick the winner by',
        text: 'Read rate, reply rate or click rate: the variant with the best rate goes to the rest of the audience.',
      },
      {
        name: 'Test audience (% of recipients)',
        text: 'How much of the audience gets the test, 1 to 100%. The default is 20%.',
      },
      {
        name: 'Label',
        text: 'A short name for the variant, up to 32 characters, such as A or Short text.',
      },
      { name: 'Template', text: 'An approved template on the campaign’s number.' },
      {
        name: 'Weight',
        text: 'How the test audience is split. Two variants with weight 1 each get half each.',
      },
      {
        name: 'Remove / Add variant',
        text: 'Take a variant out, or add another. At least two are needed.',
      },
      { name: 'Save A/B test', text: 'Saves the test on the campaign.' },
      {
        name: 'Results',
        text: 'Per variant: sent, delivered, read, replied and the rate for your metric. The winner is marked, with when it was picked.',
      },
    ],
  },
  'campaigns/new': {
    benefits: [
      'Create a campaign draft on WhatsApp, email, SMS or Instagram from one page.',
      'Only approved templates for the chosen number are offered, so the send isn’t blocked later.',
      'Audience, variables and schedule are set next, with pre-flight checks before anything goes out.',
    ],
    steps: [
      'Give the campaign a descriptive internal name.',
      'Choose how it is sent, then the WhatsApp number, sender or account.',
      'Choose an approved template (or write the email or Instagram message).',
      'Set the send rate and options, then click Create Draft & Continue.',
      'On the campaign’s card, choose the audience, fill the variables, check pre-flight and schedule or send.',
    ],
    fields: [
      {
        name: 'Campaign Name',
        text: 'Internal title, up to 128 characters, such as AMC Expiry Reminder — West. Customers don’t see it.',
      },
      { name: 'Send by', text: 'WhatsApp, email, SMS or Instagram.' },
      {
        name: 'WhatsApp Business Channel',
        text: 'The number the messages go from. Templates belong to a number.',
      },
      {
        name: 'Sent from / Sender ID',
        text: 'For email or SMS: the sender set up under Settings → Email sending or Channels → SMS.',
      },
      {
        name: 'Instagram account',
        text: 'The connected account. Instagram only lets you message people who wrote to you in the last 24 hours.',
      },
      {
        name: 'Template',
        text: 'An approved WhatsApp template on that number, with its language and category.',
      },
      {
        name: 'Email: Subject / Message',
        text: 'Leave a blank line between paragraphs. Merge tags such as {{name}} are filled per recipient; an unsubscribe link is added for you.',
      },
      { name: 'DLT template', text: 'For SMS: a template approved on DLT for your sender.' },
      { name: 'Instagram message', text: 'The text sent to each person.' },
      { name: 'Send rate', text: 'Messages a second, from 1 to 1,000.' },
      {
        name: 'Send in each person’s language',
        text: 'Uses the template’s version in the contact’s language when there is one.',
      },
      {
        name: 'Send through Marketing Messages Lite',
        text: 'Meta’s marketing route, which can reach more people. Needs Marketing Lite set up on the number.',
      },
      {
        name: 'Create Draft',
        text: 'Saves the draft and opens it on the Campaigns list to set the audience. Cancel leaves without saving.',
      },
    ],
  },
  templates: {
    benefits: [
      'Message customers outside the 24-hour reply window.',
      'Approved templates are ready to reuse in campaigns and automations.',
      'Library templates give you a tested starting point.',
    ],
    steps: [
      'Pick the WhatsApp number, then click New template, or Add library templates to start from ready-made ones.',
      'Submit it for Meta review from the composer, or Submit all drafts at once.',
      'Click Sync from Meta to refresh approval status.',
      'Use an approved template in a campaign, an automation or the inbox.',
    ],
    tips: [
      'If Meta re-categorises a template (for example Utility to Marketing), it is billed at the new rate. The card says so.',
      'Only drafts and rejected templates can be edited or submitted.',
    ],
    fields: [
      {
        name: 'Languages',
        text: 'Shows each template with the languages it exists in, and which version a customer speaking a given language would get.',
      },
      { name: 'New template', text: 'Opens the composer for a new template.' },
      { name: 'WhatsApp number', text: 'Templates belong to a number. Pick the one to view.' },
      {
        name: 'Sync from Meta',
        text: 'Fetches the latest status, quality and category of every template from Meta.',
      },
      {
        name: 'Browse host templates',
        text: 'Templates your provider has approved. Copy as draft adds one to this number for you to review and submit.',
      },
      {
        name: 'Add library templates',
        text: 'Adds industrial templates this number doesn’t have yet, such as quotation_ready, as drafts.',
      },
      { name: 'Submit all drafts', text: 'Sends every draft on this number to Meta for review.' },
      {
        name: 'Templates · Awaiting review · Rejected · Re-categorised by Meta',
        text: 'Counts for this number.',
      },
      { name: 'Search name or text', text: 'Finds templates by name or body text.' },
      {
        name: 'Status',
        text: 'Draft, pending, approved, rejected or paused. A rejected card shows Meta’s reason.',
      },
      {
        name: 'Quality',
        text: 'Meta’s rating for an approved template, based on how customers react.',
      },
      {
        name: 'Category',
        text: 'Marketing, Utility or Authentication; “Meta bills as …” when Meta has changed it.',
      },
      { name: 'Preview', text: 'Shows the template with values you type in for its variables.' },
      { name: 'Edit', text: 'Opens a draft or rejected template in the composer.' },
      { name: 'Submit to Meta / Resubmit to Meta', text: 'Sends the template for review.' },
      { name: 'Delete', text: 'Removes the template from MNI Assist.' },
    ],
  },
  'templates/new': TEMPLATE_COMPOSER,
  'templates/:id/edit': TEMPLATE_COMPOSER,
  automations: {
    benefits: [
      'Answer keywords, run drip sequences and follow up automatically.',
      'React to events such as a new contact, a stage change, a completed Flow or an AI call.',
      'Dry-run shows what would happen before any customer is affected.',
    ],
    steps: [
      'Click New automation and choose a trigger, for example Inbound keyword or Enquiry stage changed.',
      'Click Edit steps and build the steps in the builder.',
      'Click Dry-run, pick a contact and check the result.',
      'Click Activate. New automations start paused.',
    ],
    tips: [
      'Calls placed by an automation’s own AI voice call step don’t start AI call triggers, so automations can’t call someone in a loop.',
    ],
    fields: [
      { name: 'New automation', text: 'Creates a paused draft with a name, channel and trigger.' },
      { name: 'Name', text: 'Shown on the list, up to 128 characters.' },
      { name: 'Channel', text: 'The WhatsApp number the automation works on.' },
      {
        name: 'Trigger',
        text: 'What starts it: inbound keyword, button reply, new contact, attribute changed, enquiry stage changed, scheduled date, Flow completed, campaign reply, contact enters a segment, an AI voice call completed or not answered, an invoice overdue by a number of days, an AMC contract ending or a service visit due.',
      },
      {
        name: 'Keyword',
        text: 'For an inbound keyword trigger: the word customers send, such as PRICE.',
      },
      {
        name: 'Pipeline / When a deal reaches',
        text: 'For a stage trigger: optionally the pipeline and stage.',
      },
      {
        name: 'Which calls / With this result',
        text: 'For AI call triggers: call direction and, for completed calls, whether the goal was met.',
      },
      {
        name: 'Automation card',
        text: 'Trigger, number of steps, last run and state, with enrolled, completed and completion rate.',
      },
      { name: 'Edit steps', text: 'Opens the builder.' },
      {
        name: 'Dry-run',
        text: 'Shows the steps it would take for a chosen contact and where it would stop. Nothing is sent.',
      },
      { name: 'Activate / Pause', text: 'Turns the automation on or off.' },
      { name: 'Delete', text: 'Removes the automation.' },
    ],
  },
  'automations/:id': AUTOMATION_BUILDER,
  'auto-replies': {
    benefits: [
      'Greet every new customer the moment they write, on any plan.',
      'Tell customers when you are closed, without an agent on duty.',
      'Set a closure such as Diwali week once, and it switches itself off after.',
    ],
    steps: [
      'Write the welcome message and tick Send a welcome.',
      'Set your business hours and time zone, and list your holidays.',
      'Write the away message and choose how long to wait before replying to the same customer again.',
      'For a closure, tick Out of office, choose the first and last closed day, and write the message.',
      'Click Save. The line at the top says what a customer writing now would get.',
    ],
    tips: ['Nothing is sent to a conversation an agent has taken, to button taps, or to STOP.'],
    fields: [
      {
        name: 'Now line',
        text: 'Whether you are open right now, and which reply a customer writing now would get.',
      },
      {
        name: 'Welcome message',
        text: 'Sent to someone’s first message. Tick the box to turn it on; up to 1,024 characters.',
      },
      {
        name: 'Away message',
        text: 'Sent outside business hours and on holidays. Tick the box to turn it on.',
      },
      {
        name: 'Wait before replying to the same customer again (hours)',
        text: '1 to 168 hours. Stops the same person getting the away or acknowledgement message again and again.',
      },
      {
        name: 'Instant acknowledgement (24x7)',
        text: 'A reply to every message at any hour, sent only when no welcome or away message answers it.',
      },
      {
        name: 'Open 24 hours, 7 days',
        text: 'Always open, so the away message only goes on holidays and during out of office.',
      },
      { name: 'Time zone', text: 'The time zone your hours are in.' },
      {
        name: 'Days and hours',
        text: 'Open and close times for each day, or Closed. A closing time earlier than opening runs past midnight.',
      },
      {
        name: 'Holidays',
        text: 'Dates you are closed all day, with a name. Add holiday or Remove.',
      },
      {
        name: 'Out of office',
        text: 'A closed period, such as a plant shutdown, with its first and last day and its own message, sent instead of the away message.',
      },
      {
        name: 'Satisfaction survey',
        text: 'Asks Good, Okay or Poor when a WhatsApp conversation is resolved, inside the free window. Answers show as CSAT in Analytics.',
      },
      {
        name: 'Question / Thank-you after they answer',
        text: 'The survey question and the reply after they tap.',
      },
      {
        name: 'Ask the same conversation again after (days)',
        text: '1 to 90 days before the same conversation is surveyed again.',
      },
      { name: 'Save', text: 'Saves every card. You need permission to change automations.' },
    ],
  },
  'canned-replies': {
    benefits: [
      'Answer the questions you get every day in two keystrokes, the same way every time.',
      'Fill in the customer name and other details automatically before sending.',
      'See which replies the team actually uses.',
    ],
    steps: [
      'Click New reply and give it a title, such as Spares price list.',
      'Choose a short shortcut; in the inbox, type / and the shortcut to insert it.',
      'Write the reply. Put words to fill in between double braces, such as customer_name.',
      'Group replies into folders such as Spares or AMC so they are easy to find.',
      'Click Save. Edit or delete it here at any time.',
    ],
    fields: [
      { name: 'New reply', text: 'Opens the form for a new saved reply.' },
      { name: 'Search', text: 'Finds replies by title, shortcut or text.' },
      { name: 'Folder heading', text: 'Replies are grouped by folder.' },
      { name: '/shortcut', text: 'What to type in the inbox to insert the reply.' },
      { name: 'Used …×', text: 'How many times the team has used the reply.' },
      { name: 'Edit / Delete', text: 'Change or remove the reply.' },
      { name: 'Title', text: 'The name shown in the picker, up to 128 characters.' },
      { name: 'Shortcut', text: 'A short word, up to 64 characters, typed after / in the inbox.' },
      {
        name: 'Folder',
        text: 'Optional group such as Spares or AMC. Pick an existing one or type a new one.',
      },
      {
        name: 'Reply',
        text: 'The text, up to 4,000 characters. Words in double braces are filled in; the form lists which ones.',
      },
    ],
  },
  flows: {
    benefits: [
      'Collect structured details (an RFQ, a booking, a service ticket) inside WhatsApp.',
      'Fewer back-and-forth messages and fewer mistakes.',
      'Funnel shows exactly which question makes people stop.',
    ],
    steps: [
      'Click New flow, then Design to build its screens.',
      'Click Publish to Meta and use it from a template button or an automation.',
      'Click Funnel to see where people drop off, and improve that question.',
      'Click Deprecate when a Flow should no longer be used.',
    ],
    fields: [
      {
        name: 'Data exchange & Flow pack',
        text: 'Per WhatsApp number: the encryption key Meta uses for Flows that fetch live data (Create or Rotate key, view the public key), and Add industrial Flow pack for ready-made Flows.',
      },
      { name: 'New flow', text: 'Creates a draft with one empty screen on a chosen number.' },
      {
        name: 'Flow card',
        text: 'Name, state (draft, published, deprecated, blocked), version, number of screens and when it was published. A blocked Flow shows Meta’s reason.',
      },
      { name: 'Design', text: 'Opens the screen and field designer.' },
      {
        name: 'Funnel',
        text: 'For each screen: how many came in and went on, and the drop-off rate.',
      },
      { name: 'Responses', text: 'Each customer’s answers, with a link to the enquiry it opened.' },
      {
        name: 'Publish to Meta / Re-publish',
        text: 'Sends the Flow to Meta so it can be used. A published Flow can no longer be changed.',
      },
      { name: 'Deprecate', text: 'Stops the Flow being sent from now on.' },
      { name: 'Delete', text: 'Removes the Flow.' },
    ],
  },
  'flows/:id': FLOW_DESIGNER,
  forms: {
    benefits: [
      'Capture enquiries from your website straight into the pipeline.',
      'Each submission finds or creates the contact and records their consent.',
      'Share it as a link or embed it in a page.',
    ],
    steps: [
      'Click New form and use Add a question for each field you need.',
      'Use ↑ ↓ to set the order of questions.',
      'Click Copy link to share it, or Embed on a website and Copy embed code for your web developer.',
      'Open Submissions to see what has come in.',
    ],
    tips: [
      'Ticking a box records the visitor’s word, not proof that the number or address is theirs.',
    ],
    fields: [
      {
        name: 'New form',
        text: 'Starts a form with name, email, phone and a question about what they need.',
      },
      {
        name: 'Form card',
        text: 'Live or Off, views, submissions, conversion rate and the last submission.',
      },
      { name: 'Copy link', text: 'Copies the form’s public address.' },
      {
        name: 'Embed on a website',
        text: 'Shows the link and the frame code to paste into a web page. The frame grows to fit.',
      },
      {
        name: 'Submissions',
        text: 'Who filled it in, when, the enquiry it opened, the UTM source and every answer.',
      },
      {
        name: 'Edit / Turn off / Turn on / Delete',
        text: 'Change the form, stop or restart taking submissions, or remove it.',
      },
      { name: 'Name', text: 'Only you see this.' },
      {
        name: 'Heading / Introduction',
        text: 'The title and optional text visitors see at the top.',
      },
      { name: 'Question', text: 'The label of the field.' },
      {
        name: 'Answer is',
        text: 'Short text, email address, phone number, long text, choice (pick one), number or tick box.',
      },
      {
        name: 'Goes to',
        text: 'Which contact field the answer fills, or kept only on the submission.',
      },
      { name: 'Options', text: 'For a choice question: one option per line.' },
      { name: 'Required', text: 'The form can’t be sent without it.' },
      { name: '↑ ↓ Remove', text: 'Move a question or take it out.' },
      { name: 'The box they must tick', text: 'The agreement every visitor has to accept.' },
      {
        name: 'A second, optional box for news and offers',
        text: 'Marketing consent. Leave blank to not show it.',
      },
      {
        name: 'Open an enquiry in the pipeline for each submission',
        text: 'Each submission becomes an enquiry, titled as you set or with the heading.',
      },
      {
        name: 'Button text / Thank-you message',
        text: 'The submit button and what visitors see after.',
      },
      {
        name: 'Or send them to your own thank-you page',
        text: 'An https address to go to after submitting, instead of the message.',
      },
    ],
  },
  channels: {
    benefits: [
      'See every connected WhatsApp number and its health.',
      'The usage meter warns you before you hit today’s sending limit.',
      'Connect new numbers in a guided flow.',
    ],
    steps: [
      'Click Connect a number and follow the Meta sign-up steps.',
      'Watch the usage meter: amber past 60%, red past 80%.',
      'If it is high, spread sends over more of the day.',
    ],
    fields: [
      { name: 'Voice / IVR', text: 'Set up the phone menu callers hear and its prompts.' },
      { name: 'Display name & PIN', text: 'Manage the name customers see and the two-step PIN.' },
      {
        name: 'Connect a number',
        text: 'Sign in with Meta and select your existing business portfolio, WhatsApp account and number, or connect an existing Cloud API account with its IDs and access token. If another provider currently has access, the business admin may need to share the WhatsApp account with AutoReach first. Starter templates are added as drafts.',
      },
      {
        name: 'Keep my WhatsApp Business app',
        text: 'Use the same number in the WhatsApp Business app and here. The number is not moved and there is no PIN: Meta asks you to confirm in the app, then shares your recent chats and contacts. Keep the app open while they sync, up to 24 hours.',
      },
      {
        name: 'Retry sync',
        text: 'Shown on a WhatsApp Business app number whose contact and chat sync has not finished. It asks Meta again, and only works for 24 hours after connecting.',
      },
      {
        name: 'WhatsApp security PIN',
        text: 'Asked for when finishing the connection: the number’s 6-digit two-step PIN.',
      },
      {
        name: 'Number card',
        text: 'Phone number, display name, quality rating, messaging tier and Restricted if Meta has limited it.',
      },
      {
        name: 'Usage meter',
        text: 'Recipients reached in the last 24 hours against the tier’s limit. Amber past 60%, red past 80%.',
      },
      {
        name: 'Throughput / WABA / Display name',
        text: 'Messages a second, the WhatsApp Business Account ID, and the display name’s review state.',
      },
      { name: 'Voice agent', text: 'Opens the AI voice agent set-up for that number.' },
      {
        name: 'SMS replies',
        text: 'The virtual number customers text back to. Save it so their SMS reach the inbox.',
      },
    ],
  },
  'channels/social': {
    benefits: [
      'Answer Facebook Page and Instagram messages from the same inbox as WhatsApp.',
      'See at a glance whether each Page or account is still connected.',
    ],
    steps: [
      'Click Connect a Page and sign in with the Facebook account that manages it.',
      'Pick the Page to connect.',
      'For Instagram, click Connect an account and sign in with the professional account.',
    ],
    fields: [
      {
        name: 'Connect a Page',
        text: 'Opens Facebook sign-in. Use the account that manages your business Page.',
      },
      {
        name: 'Page row',
        text: 'Page name and ID, and since when messages are received, or “not receiving messages yet”.',
      },
      {
        name: 'Connect an account',
        text: 'Opens Instagram sign-in. Needs a professional (business or creator) account.',
      },
      {
        name: 'Instagram row',
        text: 'The username and when the sign-in runs out. It lasts 60 days and is renewed automatically.',
      },
      {
        name: 'State',
        text: 'Setting up, Connected, Suspended or Restricted, with the reason when restricted.',
      },
    ],
  },
  'messenger/oauth-callback': {
    benefits: [
      'Finishes connecting your Facebook Page after you sign in with Meta.',
      'Lists the Pages your account manages so you can choose one.',
    ],
    steps: ['Wait while the sign-in finishes.', 'Pick the Page to connect.'],
    fields: SOCIAL_CALLBACK_FIELDS,
  },
  'instagram/oauth-callback': {
    benefits: [
      'Finishes connecting your Instagram account after you sign in.',
      'The sign-in is renewed automatically before it expires.',
    ],
    steps: ['Wait while the sign-in finishes.', 'Check the account shows as Connected.'],
    fields: SOCIAL_CALLBACK_FIELDS,
  },
  'channels/sms': {
    benefits: [
      'Send SMS that meet India’s DLT rules.',
      'Only approved templates can be sent, so nothing is blocked by operators.',
    ],
    steps: [
      'Choose Exotel (the default) or MSG91, enter the sender ID registered on DLT and that provider’s API details, then Save.',
      'Add each DLT template exactly as approved, naming every variable.',
      'Mark a template approved or rejected once the DLT portal decides.',
    ],
    fields: [
      { name: 'Sender ID', text: 'The 6-character header registered on DLT, such as MNIAUT.' },
      {
        name: 'SMS provider',
        text: 'Who sends your SMS: Exotel (the default) or MSG91. Switching clears the saved API credential.',
      },
      {
        name: 'DLT entity ID',
        text: 'The Principal Entity ID from the DLT portal. Exotel needs it on every SMS.',
      },
      {
        name: 'Exotel account SID / region',
        text: 'From Exotel’s API settings page. Mumbai accounts use api.in.exotel.com.',
      },
      {
        name: 'Exotel API key and token',
        text: 'Both from Exotel’s API settings. Leave both blank to keep the saved pair; they are never shown.',
      },
      {
        name: 'MSG91 auth key',
        text: 'Your MSG91 key. Leave blank to keep the saved one; it is never shown.',
      },
      { name: 'Save', text: 'Saves the provider, sender ID and API details.' },
      { name: 'Name', text: 'Your name for the template.' },
      {
        name: 'DLT template ID / MSG91 flow ID',
        text: 'The ID the DLT portal gave the template. The flow ID is asked for only on MSG91.',
      },
      {
        name: 'Category',
        text: 'Transactional, Service (implicit), Service (explicit) or Promotional, as registered.',
      },
      {
        name: 'Body',
        text: 'The text exactly as approved, with a variable marker for each value.',
      },
      {
        name: 'Variable names',
        text: 'One name per variable, in order, separated by commas, such as name, order_no. The label says how many are needed.',
      },
      { name: 'Add template', text: 'Adds it, waiting for DLT.' },
      {
        name: 'Templates list',
        text: 'Each template with its DLT ID, category and status: Waiting for DLT, Approved or Rejected.',
      },
      {
        name: 'Mark approved / Mark rejected',
        text: 'Record the DLT portal’s decision. Rejecting asks for the reason (optional).',
      },
    ],
  },
  'channels/:id/health': {
    benefits: [
      'See Meta’s quality rating and daily limit for this number.',
      'Spot quality drops after big campaigns before the limit falls.',
      'Keep the business profile customers see up to date.',
    ],
    steps: [
      'Check the rating and how much of today’s limit is used.',
      'Read the 30-day history for drops.',
      'Change the profile fields and click Update profile.',
    ],
    fields: [
      { name: '← Numbers', text: 'Goes back to Display name & PIN.' },
      {
        name: 'Quality rating',
        text: 'Meta’s rating from how customers react to your messages. A low rating lowers the daily limit.',
      },
      {
        name: 'Messaging limit',
        text: 'The number’s tier: how many customers it can start conversations with in 24 hours.',
      },
      { name: 'Used in the last 24 hours', text: 'Customers reached so far, against the limit.' },
      {
        name: 'Left for marketing',
        text: 'How many more marketing messages can go today after the reserve.',
      },
      {
        name: 'Keep back from campaigns (%)',
        text: 'Part of the daily limit kept for service and utility messages, 0 to 90%, so a campaign never stops an AMC reminder or a reply.',
      },
      {
        name: 'Messages per second',
        text: 'Send speed for this number, 1 to 1,000. Save limits saves both.',
      },
      {
        name: 'Quality over the last 30 days',
        text: 'Each change with its date, rating, limit, customers reached and note.',
      },
      { name: 'About', text: 'Shown under the name, up to 139 characters.' },
      {
        name: 'Description / Email / Website / Address / Category',
        text: 'The business profile customers see in WhatsApp.',
      },
      { name: 'Update profile', text: 'Sends only the fields you changed to WhatsApp.' },
    ],
  },
  'channels/numbers': {
    benefits: [
      'Manage the display name customers see.',
      'Protect the number with a two-step verification PIN.',
      'Keep details in step with Meta.',
    ],
    steps: [
      'Click Refresh to load current details from Meta.',
      'Click Request a change, type the display name and click Submit for review.',
      'Set the two-step PIN and store it safely. It is shown only once.',
    ],
    tips: [
      'If the PIN is lost, Meta won’t let you reset it for seven days, and the number can’t be migrated during that time.',
      'Meta refuses names that don’t match your verified business, and generic names such as Sales or Support.',
    ],
    fields: [
      { name: 'Refresh', text: 'Reloads every number’s details from Meta.' },
      { name: 'Telecom entity & pool', text: 'Opens the telecom numbers screen.' },
      { name: 'Connect a number', text: 'Starts the WhatsApp sign-up for another number.' },
      {
        name: 'Number card',
        text: 'Phone number, verified name, quality, tier, and Not registered if Cloud API set-up isn’t finished.',
      },
      {
        name: 'Health & profile',
        text: 'Opens quality, limits and business profile for the number.',
      },
      {
        name: 'Customers see / Under review',
        text: 'The approved display name, and any requested name waiting for Meta, usually decided within a few days.',
      },
      {
        name: 'Request a change',
        text: 'Type the new name and Submit for review. Nothing changes for customers until Meta approves.',
      },
      {
        name: 'Two-step verification PIN',
        text: 'Shows when the PIN was last set; it is never shown again.',
      },
      {
        name: 'Set PIN / Change PIN',
        text: 'Enter the current PIN (if any) and a new six-digit PIN. Set PIN and register also finishes Cloud API registration.',
      },
      {
        name: 'Release number',
        text: 'Stops sending and receiving on the number in this workspace and deletes its token and PIN. History stays.',
      },
      {
        name: 'Also deregister it at Meta',
        text: 'Needed to move the number to another provider or back to the WhatsApp Business app. Leave off to connect it to another workspace later.',
      },
      { name: 'Type the number to confirm', text: 'Release only works once you type the number.' },
    ],
  },
  'channels/telecom': {
    benefits: [
      'Manages the phone numbers you hold and resell, with their KYC status.',
      'The compliance audit checks that every number meets the rules.',
    ],
    steps: [
      'Set up your telecom entity details first, on the Telecom Entity tab.',
      'Add numbers to the pool, then allocate them to workspaces.',
      'Keep each number’s KYC up to date, and run the compliance audit regularly.',
    ],
    fields: [
      { name: 'Refresh', text: 'Reloads the numbers and settings.' },
      {
        name: 'Run compliance audit',
        text: 'Checks every number’s SIM binding and KYC and shows the result with a checklist.',
      },
      {
        name: 'Add number to pool',
        text: 'Adds a 10-digit number with its carrier, type (virtual DID, SIM-bound mobile, toll-free, landline), monthly rental, setup fee and notes.',
      },
      {
        name: 'Choose a number from the pool',
        text: 'Free numbers this workspace can take, with carrier, rental and set-up fee. Take this number allocates it here.',
      },
      {
        name: 'Total Inventory Pool / Active Allocations / Available for Resale / Monthly Number Revenue',
        text: 'Numbers held, numbers in use by workspaces, numbers free to allocate, and rental billed each month.',
      },
      {
        name: 'Search / Status / Carrier',
        text: 'Find numbers by phone, workspace or carrier, and filter by available, allocated or in quarantine.',
      },
      {
        name: 'Number card',
        text: 'Carrier, type, status, workspace, display name, rental and KYC and SIM-binding standing.',
      },
      {
        name: 'Update KYC',
        text: 'Sets KYC to Pending, Verified, Rejected or Exempt, with the GST or CIN reference and notes.',
      },
      {
        name: 'Allocate to workspace',
        text: 'Gives the number to a workspace with its WhatsApp display name. The rental is added to that workspace’s invoice.',
      },
      {
        name: 'Release number',
        text: 'Takes the number back with a reason and puts it in quarantine (typically 30 days) before it can be reallocated.',
      },
      {
        name: 'Reactivate early',
        text: 'Puts a quarantined number back in the pool before the period ends.',
      },
      {
        name: 'Operating as Telecom Entity tab',
        text: 'Your legal entity, classification, DoT authorisation, DLT PE ID, TRAI TM ID, carriers and point of interconnect.',
      },
      {
        name: 'Chief Telecommunication Security Officer (CTSO)',
        text: 'The officer, designation, email and 24x7 contact, and the last compliance audit.',
      },
      {
        name: 'Edit profile',
        text: 'Change the registration details, CTSO and compliance declarations. Tick only what is true today: they show on the audit.',
      },
    ],
  },
  'channels/lead-forms': {
    summary:
      'Facebook and Instagram lead ads, straight into enquiries. Connect the Facebook Page your lead ads run on, and every lead-form submission becomes a contact and an enquiry shared out by lead rotation.',
    benefits: [
      'No downloading CSVs from Facebook: leads arrive within a minute of someone submitting the form.',
      'Each enquiry says which form and ad it came from, so you can see which ads bring real enquiries.',
      'Leads missed while the connection was down are fetched automatically every 15 minutes.',
    ],
    steps: [
      'Connect a Facebook Page, sign in with someone who is an admin of the Page, and allow every permission asked for.',
      'Choose the Pages to connect. Instagram lead ads come through the Facebook Page linked to the Instagram account.',
      'Leave "Open an enquiry for each lead" on to put leads in the pipeline, or turn it off to only make contacts.',
    ],
    tips: [
      'Someone who submits your form agrees to be contacted about what they asked for. They are added for marketing only if they tick one of your form’s own disclaimer boxes.',
      'A lead marked Failed shows why. Fix the cause (for example, connect the Page again), then use Try again.',
    ],
    fields: [
      {
        name: 'Connect a Facebook Page',
        text: 'Opens Facebook sign-in, then the list of Pages to choose from.',
      },
      {
        name: 'Connected Pages',
        text: 'Each Page with leads in the last 30 days, when it was last checked, and the last error if any.',
      },
      {
        name: 'Open an enquiry for each lead',
        text: 'On: every lead becomes a contact and an enquiry. Off: contacts only.',
      },
      {
        name: 'Fetch leads now',
        text: 'Checks the Page for new leads straight away instead of waiting.',
      },
      { name: 'Disconnect', text: 'Stops leads from that Page coming in.' },
      {
        name: 'Received / Person / Form and ad / From',
        text: 'When the lead came, the contact made, the form and ad, and whether it was Facebook or Instagram.',
      },
      { name: 'Status', text: 'Imported (with the enquiry), Waiting, or Failed with the reason.' },
      { name: 'Try again', text: 'Retries a failed lead.' },
    ],
  },
  'channels/lead-forms/callback': {
    summary: 'Finishing the Facebook sign-in for lead forms. Choose the Pages to connect.',
    benefits: [
      'The Page access stays on the server; your browser never holds it.',
      'Pages already connected are marked, so connecting again only refreshes them.',
    ],
    steps: [
      'Tick the Pages your lead ads run on.',
      'Select Connect. New leads from those Pages start arriving straight away.',
    ],
    fields: [
      {
        name: 'Choose the Pages to connect',
        text: 'Every Page Facebook shared, with its category; “already connected” ones are refreshed. If none show, sign in as a Page admin and allow every permission.',
      },
      { name: 'Connect', text: 'Connects the ticked Pages. Cancel closes without connecting.' },
    ],
  },
  'channels/widget': {
    benefits: [
      'Start WhatsApp chats from your website, print and exhibitions.',
      'Each link and QR code is tracked separately, so you know what works.',
      'Pause a link without breaking it.',
    ],
    steps: [
      'Click New link and name where it will be used, for example an exhibition stand.',
      'Click Get link & QR to download the code or copy the link.',
      'Put it on your site, brochure or stand, and watch the clicks come in.',
    ],
    fields: [
      { name: 'New link', text: 'Creates a tracked chat link on a WhatsApp number.' },
      {
        name: 'Link card',
        text: 'Name, source, Paused if paused, the pre-filled message, the tracking code and clicks so far.',
      },
      {
        name: 'Get link & QR',
        text: 'The wa.me link to copy, the QR code to download as PNG, and a website widget snippet to paste once before </body>.',
      },
      { name: 'Edit / Delete', text: 'Change the link’s details or remove it.' },
      { name: 'Channel', text: 'The WhatsApp number the chat opens with.' },
      { name: 'Name', text: 'Where the link is used, such as Website — contact page.' },
      { name: 'Source', text: 'Where the leads come from, recorded on the contact.' },
      {
        name: 'Pre-filled message',
        text: 'Optional text the customer’s first message starts with. The tracking code is added on its own line.',
      },
      { name: 'Active', text: 'A paused link still works but new clicks are not counted.' },
    ],
  },
  'channels/migrate': {
    benefits: [
      'Keep your existing business number when moving to MNI Assist.',
      'Move it from the WhatsApp Business app or from another provider (BSP).',
      'Use automation, campaigns and team inboxes on that number.',
      'A guided process, confirmed with you before anything starts.',
    ],
    steps: [
      'Choose Moving from: the WhatsApp Business app, or Another provider (BSP). For a provider, enter its name.',
      'Read Before you start. From the app, chat history does not carry over. From a provider, the number stops working there once it moves, so ask them to turn off its two-step PIN first.',
      'Tick to confirm, enter the country code, number and WABA ID, then Start migration. If you have no number on that WABA yet, paste an access token for it too.',
      'Choose SMS or Voice call for the code, then Request code.',
      'Enter the verification code and a 6-digit two-step PIN, then Verify & finish.',
      'For a provider, History shows Old provider off once Meta confirms the number is connected here, or Awaiting Meta confirmation until then.',
      'Read the Templates panel that opens when it finishes: it lists every template on the WhatsApp account, which were imported, and why any could not be. Use Check again, or Check templates in History, to repeat it.',
    ],
    fields: [
      {
        name: 'Moving from',
        text: 'The WhatsApp Business app, or another provider (BSP) on the Cloud API.',
      },
      {
        name: 'Current provider',
        text: 'Only for another provider: who serves the number today. If Meta refuses the move, this is who to ask to turn off the number’s two-step PIN.',
      },
      {
        name: 'I understand the chat history will be lost',
        text: 'Must be ticked to start from the app. Broadcast lists and labels don’t move either, and the app can’t be used with the number afterwards.',
      },
      {
        name: 'Two-step verification is off at the current provider',
        text: 'Must be ticked to start from a provider. A number is served by one WhatsApp account at a time, so it stops working at the old provider once it moves. Templates and chat history stay with them.',
      },
      {
        name: 'Country code / Number',
        text: 'The number to move, without the country code in the number box.',
      },
      {
        name: 'WABA ID',
        text: 'The WhatsApp Business Account the number is added to.',
      },
      {
        name: 'Access token',
        text: 'Only needed if you have no number connected on this WABA yet. Paste a system-user token for the MNI Assist Meta app that can reach it. It is checked before anything starts, used only for this move, and deleted when the migration finishes or fails.',
      },
      { name: 'Start migration', text: 'Begins the move.' },
      { name: 'Send code by', text: 'SMS or voice call for Meta’s verification code.' },
      {
        name: 'Verification code / Two-step PIN',
        text: 'The code Meta sent, and a 6-digit PIN to protect the number.',
      },
      {
        name: 'Templates that were with the old provider',
        text: 'If the old provider owned the WhatsApp account, ask them for a template export (Meta’s JSON listing) and choose it here. Each template that can be represented becomes a draft; named variables are numbered 1, 2 and so on, and the reason says what each became; the rest are listed with the reason (video headers, carousels, Flow buttons and one-tap or zero-tap passcode buttons are not supported yet). Submit drafts for review sends every draft on the number to Meta, which has to approve them on this account before they can be sent.',
      },
      {
        name: 'Templates panel',
        text: 'Shows each template on the WhatsApp account with its Meta status and what happened to it: imported, already here, updated, or not imported with the reason (for example named variables, carousels, Flow buttons and one-tap or zero-tap passcode buttons are not supported yet). Templates still with the old provider are not here and have to be created again and approved by Meta.',
      },
      {
        name: 'History',
        text: 'Earlier migrations and their status. Completed ones have Check templates.',
      },
    ],
  },
  'channels/catalogue': {
    benefits: [
      'Show products inside WhatsApp so customers can browse and ask.',
      'Build it from the products you already quote.',
      'Edits update the product in place, without creating duplicates.',
    ],
    steps: [
      'Click Add from products, or Add product for a new item.',
      'Use Edit or Remove to keep it current.',
      'Click Sync to send your changes to Meta.',
    ],
    fields: [
      {
        name: 'Sync state',
        text: 'How many changes are not yet synced, or In sync with WhatsApp.',
      },
      { name: 'Sync', text: 'Sends local changes to Meta.' },
      {
        name: 'Add from products',
        text: 'Pick products by part number or name. Listings follow the product’s name, description and price, and go out of stock if it’s taken off sale.',
      },
      { name: 'Add product', text: 'Type in a listing that isn’t in your product catalogue.' },
      {
        name: 'Listing card',
        text: 'Name, sync state, SKU and price, “From product catalogue” when linked, and any sync error.',
      },
      { name: 'Edit / Remove', text: 'Change or take off a listing.' },
      { name: 'SKU', text: 'The retailer ID Meta uses for the item.' },
      {
        name: 'Name / Description / Price (₹)',
        text: 'What customers see. For linked listings, change them on the Products page.',
      },
      { name: 'In stock', text: 'Untick to show it as out of stock.' },
      { name: 'Image URL', text: 'Optional picture address.' },
    ],
  },
  'channels/voice-ivr': {
    benefits: [
      'Callers reach the right team through a phone menu.',
      'Changes apply to the next call. No redeploy needed.',
      'Build the menu here instead of in Exotel’s dashboard.',
    ],
    steps: [
      'Complete Connect to Exotel once.',
      'Click New prompt for each menu message, then Add branch for each key press.',
      'Click Set as entry point on the first prompt callers hear.',
      'Use Try the menu to press keys as a caller would, then call the number to test it.',
    ],
    tips: [
      'Keep the menu to three levels. The third menu can only transfer or end the call.',
      'Use * as the digit of a branch to catch any key that doesn’t match.',
    ],
    fields: [
      { name: 'New prompt', text: 'Opens a new prompt page.' },
      {
        name: 'WhatsApp voice',
        text: 'Links to connect a WhatsApp number, see WhatsApp calls and recordings, or call from the inbox.',
      },
      {
        name: 'Configure Exotel account',
        text: 'Exotel phone number, account SID, API hostname (Mumbai or Singapore) and API key:token. Saving doesn’t check the account.',
      },
      {
        name: 'Connect to Exotel',
        text: 'The Gather, Passthru, Connect and status addresses to paste into a flow on your Exotel dashboard once, and the flow URL to save here.',
      },
      {
        name: 'AI call flow',
        text: 'Lets an AI voice agent call on this line through Exotel’s Voicebot applet. Paste that flow’s URL and save.',
      },
      {
        name: 'Agent for incoming calls on the main number',
        text: 'The AI agent that answers incoming calls, or nobody.',
      },
      {
        name: 'More numbers',
        text: 'Other ExoPhones on the account, each with its own agent. Add, Remove or Get numbers from Exotel.',
      },
      {
        name: 'SIP trunks',
        text: 'Your own carrier or PBX as a line for an AI agent: name, host, port, username, password, allowed addresses, caller ID, agent and On.',
      },
      {
        name: 'In-browser phone',
        text: 'Gives reps a phone bar in the app. Needs the SIP domain, WebSocket server, username and password.',
      },
      { name: 'Check your menu', text: 'Problems in the menu marked Fix, Check or Note.' },
      {
        name: 'Try the menu',
        text: 'Enter a key for each menu level and Run: shows what the caller hears and where they end up, using the live rules.',
      },
      {
        name: 'Prompt card',
        text: 'Name, what is said, digits collected and wait, with Entry point when it plays first.',
      },
      {
        name: 'Set as entry point / Edit / Delete',
        text: 'Make the prompt play first, open it, or remove it.',
      },
      {
        name: 'Digit / Action / Target',
        text: 'Each branch: the key, what happens (go to another prompt, transfer to an agent, hang up) and where.',
      },
      {
        name: 'Add branch',
        text: 'One key 0–9, * or #, the action, and a target prompt or the number to transfer to with country code.',
      },
    ],
  },
  'channels/voice-ivr/prompts/new': IVR_PROMPT,
  'channels/voice-ivr/prompts/:id': IVR_PROMPT,
};
