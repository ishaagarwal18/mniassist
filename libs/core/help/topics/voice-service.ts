import type { HelpTopic } from '../help-topics';

/** Help topics with field details for the voice-service screens. Merged over the base topics in help-topics.ts. */
export const VOICE_SERVICE_TOPICS: Readonly<Record<string, HelpTopic>> = {
  // ── Calls ──────────────────────────────────────────────────────────────
  calls: {
    benefits: [
      'Call customers from the app. Your phone rings first, then theirs.',
      'Calls from your own phone can be written up too, so the record is complete.',
      'Call outcomes are kept on the deal’s history.',
    ],
    steps: [
      'Start a call from a contact or deal.',
      'After the call, click Say how it went and choose the outcome.',
      'Switch between Mine and Everyone to review calls.',
      'Use Edit to correct a call’s details later.',
    ],
    tips: [
      'Tick Only calls waiting for an outcome to clear the calls nobody has written up yet.',
      'Tell the customer before you tick Record the call: recording without their agreement is not allowed.',
    ],
    fields: [
      {
        name: 'Total Logged',
        text: 'Every call in the list, made from the app or written up afterwards.',
      },
      {
        name: 'Inbound / Outbound',
        text: 'How many calls customers made to you and how many your team made.',
      },
      { name: 'Needs Outcome', text: 'Finished calls nobody has said how they went yet.' },
      { name: 'Live In-Progress', text: 'Calls ringing or being talked on right now.' },
      { name: 'Whose calls: Mine / Everyone', text: 'Shows only your calls, or the whole team’s.' },
      {
        name: 'Only calls waiting for an outcome',
        text: 'Hides calls that already have an outcome.',
      },
      { name: 'Search', text: 'Filters the list by contact name, phone number or deal reference.' },
      {
        name: 'Call row',
        text: 'Direction arrow, contact, number, status, the deal it belongs to, when it happened and who logged it, with the outcome and notes once given.',
      },
      { name: 'Call Recording', text: 'Plays the recording when the call was recorded.' },
      {
        name: 'View AI Call Transcript',
        text: 'For a finished AI voice call, shows what the agent and the customer said, the average reply time and the estimated cost.',
      },
      {
        name: 'Say how it went',
        text: 'Opens the outcome form for a finished call that has none yet.',
      },
      { name: 'Edit', text: 'Changes the outcome or notes of a call that already has one.' },
      { name: 'Show more', text: 'Loads the next page of calls.' },
      {
        name: 'How to call: Call in browser / Ring my phone',
        text: 'In the call window, choose the in-browser phone (the call opens in the phone bar) or have your own phone rung first. The customer sees the business number either way.',
      },
      {
        name: 'Ring me on',
        text: 'The number of your phone that is rung first. Tick Use this number from now on to keep a changed number.',
      },
      { name: 'Record the call', text: 'Records the call. Tell the customer first.' },
      {
        name: 'Call now',
        text: 'Places the call. If calling isn’t set up, an administrator must connect the Exotel account under Channels.',
      },
      { name: 'Outcome', text: 'How the call went. Saved on the call and on the deal’s history.' },
      { name: 'What was said', text: 'Optional notes on the conversation.' },
      {
        name: 'Direction',
        text: 'When logging a call from your own phone: I called them or They called me.',
      },
      {
        name: 'Started / Minutes on the call',
        text: 'When the logged call began and how long it lasted. Logging records a call that already happened; nothing is dialled.',
      },
    ],
  },
  'calls/whatsapp': {
    benefits: [
      'Customers can call your WhatsApp number from the app they already use.',
      'Your team can call customers who have allowed it.',
      'Recordings, when switched on, are saved with the call.',
      'A call menu sends callers to Sales, Purchase or Service, and can read out a ticket or order status they key in.',
    ],
    steps: [
      'Answer incoming calls from the call bar that appears near the bottom of the screen.',
      'Set up the menu and its sub-menus under Call menu (IVR), choosing the team each option rings.',
      'During a call, use Look up to see the caller’s tickets and orders, search records or ask technical support.',
      'Review past calls here and use Play to listen to recordings.',
      'Set the Recording notice so customers are told calls are recorded.',
    ],
    tips: [
      'Without a clip of your own, customers hear two short beeps when recording starts.',
      'Tick calls and click Delete selected to remove several at once.',
    ],
    fields: [
      {
        name: 'AI conversations',
        text: 'Opens the transcripts of calls answered by an AI voice agent.',
      },
      {
        name: 'Record calls',
        text: 'When on, the browser on the call records both sides and saves the recording when the call ends.',
      },
      {
        name: 'Recording notice',
        text: 'The clip customers hear when recording starts. Upload an audio file up to 1 MB, play the current one, or click Use the tone instead.',
      },
      {
        name: 'Call menu (IVR)',
        text: 'Opens the menu callers hear and the keys that send them to a team.',
      },
      { name: 'Missed only', text: 'Shows only calls nobody answered.' },
      { name: 'Total WhatsApp Calls', text: 'All calls in the log.' },
      { name: 'Answered & Completed', text: 'Calls that were answered, with the total talk time.' },
      { name: 'Missed Calls', text: 'Calls nobody answered: call these customers back.' },
      { name: 'Recordings Kept', text: 'Calls with a saved recording.' },
      {
        name: 'Customer',
        text: 'The caller’s name, or their WhatsApp number when they aren’t a contact.',
      },
      { name: 'When', text: 'When the call rang.' },
      {
        name: 'Call',
        text: 'Direction and result, the queue it went to and whether it was transferred. A live call shows Live transcript.',
      },
      { name: 'Length', text: 'How long the call lasted.' },
      { name: 'Recording', text: 'Play the recording, or see whether one is kept.' },
      { name: 'Delete', text: 'Deletes the call and its recording.' },
      { name: 'Delete selected / Clear selection', text: 'Acts on the calls ticked in the list.' },
      { name: 'Show more', text: 'Loads more calls.' },
    ],
  },
  'calls/whatsapp/conversations': {
    summary: 'Transcripts of calls an AI voice agent answered or placed, kept for 180 days.',
    benefits: [
      'Read what the AI agent and the caller said on every AI call, with the after-call summary, sentiment and goal.',
      'Mark answers as good or needing work and turn your notes into suggested instruction changes.',
      'Export the transcripts as CSV for reviews or audits.',
    ],
    steps: [
      'Search the transcripts, then click a call to open it.',
      'Read the turns and the After the call analysis.',
      'Mark an agent reply Good answer or Needs work, and save a note on what it should have done.',
      'Click Suggest instruction changes to get proposed edits to the agent’s instructions from your notes.',
    ],
    tips: [
      'Transcripts are made by speech recognition and may contain errors.',
      'Each transcript is deleted automatically 180 days after the call started; the date is shown on it.',
    ],
    fields: [
      { name: 'Back to WhatsApp calls', text: 'Returns to the WhatsApp call log.' },
      {
        name: 'Search transcripts',
        text: 'Finds calls whose transcript contains the words you type.',
      },
      { name: 'Export CSV', text: 'Downloads the transcripts in the list as a CSV file.' },
      {
        name: 'Conversation row',
        text: 'Caller, start time and a preview. Marked when it came on a phone line or the website call button, or when part of the transcript may be missing.',
      },
      { name: 'Previous / Next', text: 'Moves between pages of conversations.' },
      { name: 'Deleted on', text: 'The date this transcript is deleted.' },
      {
        name: 'Reply time',
        text: 'How quickly the agent typically replied after the caller stopped speaking, and how fast the greeting started.',
      },
      { name: 'Estimated cost', text: 'The call’s cost split into AI model, speech and line.' },
      {
        name: 'After the call',
        text: 'The summary, caller sentiment, whether the goal was met and why, and the fields the agent was set to record.',
      },
      {
        name: 'What the agent did',
        text: 'Each action on the call, such as a booking or a ticket, and whether it was read back, done, failed or refused.',
      },
      {
        name: 'Good answer / Needs work',
        text: 'Rates one agent reply. Needs work lets you write what the agent should have done and save the note.',
      },
      {
        name: 'Suggest instruction changes',
        text: 'Uses your saved notes to suggest changes to the agent’s instructions. Nothing changes until you edit the agent.',
      },
      { name: 'Close', text: 'Closes the transcript.' },
    ],
  },
  'calls/whatsapp/ivr': {
    summary: 'The keypad menu WhatsApp callers hear, and where each key sends them.',
    benefits: [
      'Callers reach the right team without someone answering every call first.',
      'Sub-menus and lookups let callers hear a ticket or order status they key in.',
      'The menu can be spoken for you in English, Hindi and Marathi, so no recording is needed.',
    ],
    steps: [
      'Create teams such as Sales, Purchase and Service under Settings → Teams.',
      'Click Use the recommended menu, or add options yourself: give each a key, a label and what pressing it does.',
      'Choose the team each option rings, or add a sub-menu or a lookup.',
      'Set the timing, tick Answer WhatsApp calls with this menu and click Save.',
    ],
    tips: [
      'The first option at each level is where a caller who presses nothing goes.',
      'If a problem is shown at the top, calls ring every agent until it is fixed.',
      'An uploaded recording plays instead of the spoken menu, so record the welcome in it.',
    ],
    fields: [
      { name: 'Back to WhatsApp calls', text: 'Returns to the WhatsApp call log.' },
      { name: 'Welcome greeting', text: 'Optional words spoken first, before the menu.' },
      {
        name: 'Main menu prompt',
        text: 'What callers hear. Spoken automatically from the options, or your uploaded recording.',
      },
      { name: 'Play the prompt', text: 'Plays the current menu prompt.' },
      {
        name: 'Upload / Replace with a recording',
        text: 'Uses your own recording as the prompt: WAV, MP3, M4A or Ogg, under 30 seconds.',
      },
      {
        name: 'Speak the prompt again / Use a spoken prompt instead',
        text: 'Goes back to a prompt spoken from the options.',
      },
      { name: 'Remove prompt', text: 'Deletes the uploaded recording.' },
      {
        name: 'Use the recommended menu',
        text: 'Fills in a language choice, then New purchase, Sales and billing, and Support and repair with part-number and fault-code lookups. Matching teams are chosen for you.',
      },
      { name: 'Key', text: 'The keypad digit the caller presses for this option.' },
      { name: 'Label', text: 'What the option is called in the spoken menu.' },
      {
        name: 'Pressing it',
        text: 'What happens: ring a team, open a sub-menu, or look up a record.',
      },
      {
        name: 'Looks up',
        text: 'For a lookup, what the caller’s number is checked against, such as a ticket or an order.',
      },
      {
        name: 'Opening words / Words asking for the number',
        text: 'Optional words spoken when the sub-menu opens or when the caller is asked to key in a number. Callers hear: shows the result.',
      },
      { name: 'Choose a team', text: 'The team rung by this option, with how many agents it has.' },
      { name: 'Add an option', text: 'Adds an option at this level or inside the sub-menu.' },
      { name: 'Remove', text: 'Removes the option.' },
      { name: 'Seconds to wait for a key', text: 'How long the menu waits for a key press.' },
      {
        name: 'Times the prompt plays',
        text: 'How often the prompt repeats before the default option is used.',
      },
      {
        name: 'Answer WhatsApp calls with this menu',
        text: 'Turns the menu on for incoming WhatsApp calls.',
      },
      {
        name: 'Save',
        text: 'Saves the menu and speaks the prompt again when it is spoken from the options.',
      },
    ],
  },
  'calls/ai-agents': {
    benefits: [
      'Build a voice agent once and let it answer on several WhatsApp numbers.',
      'Change it in one place: every number assigned to it uses the new published version on its next call.',
      'See which number used which agent, and when, in each agent’s assignment history.',
    ],
    steps: [
      'Create an agent, blank or starting from a number’s current agent.',
      'Click Edit agent to write, test and publish it, as for a number’s own agent.',
      'Choose Assign to a number; a number on another shared agent moves to this one.',
      'Click Unassign to give a number back its own agent; deleting an agent does this for all its numbers.',
      'A number assigned to an agent that isn’t published isn’t answered by AI.',
    ],
    fields: [
      { name: '+ Add agent', text: 'Opens the page to create a new shared voice agent.' },
      { name: 'Total Voice Agents', text: 'Shared agents in this workspace.' },
      { name: 'Published & Live', text: 'Agents with a published version that answers calls.' },
      {
        name: 'Pending Updates',
        text: 'Agents whose saved draft differs from the published version.',
      },
      { name: 'Assigned Lines', text: 'Numbers answered by a shared agent.' },
      {
        name: 'New agent’s name / Start from',
        text: 'Name a new agent and start it blank or from a number’s current agent.',
      },
      {
        name: 'Published / Not published / Unpublished changes',
        text: 'Whether the agent is live, never published, or has a saved draft not yet published.',
      },
      {
        name: 'Numbers using this agent',
        text: 'The numbers that answer with this agent. Unassign gives a number back its own agent.',
      },
      { name: 'Edit agent', text: 'Opens the Voice Agent Studio for this agent.' },
      {
        name: 'Assign to a number…',
        text: 'Moves a number onto this agent, even if it is on another shared agent now.',
      },
      {
        name: 'Assignment history',
        text: 'Each number’s Assigned and Unassigned times and who did it.',
      },
      {
        name: 'Delete agent',
        text: 'Deletes the agent; its numbers go back to their own agents. Past calls keep the version that handled them.',
      },
      {
        name: 'Custom functions',
        text: 'HTTPS requests to your own systems an agent may call during a call. Add function to create one; Edit, Test or Delete each.',
      },
      {
        name: 'Function: Name / Method / Address',
        text: 'The function’s name, GET or POST, and the https address; a parameter’s name in braces is filled in.',
      },
      {
        name: 'Function: What it does',
        text: 'Tells the agent what the function is for and when to use it.',
      },
      {
        name: 'Function: Parameters',
        text: 'Values the agent fills in: name, type, description, allowed values and whether it is required.',
      },
      {
        name: 'It changes something',
        text: 'Tick when the function changes data: the agent reads it back and runs it only after the caller agrees.',
      },
      { name: 'Send the caller’s phone number', text: 'Adds the caller’s number as caller_phone.' },
      {
        name: 'Time limit / Auth header',
        text: 'Seconds to wait for an answer, and an optional authorisation header kept in secret storage.',
      },
      {
        name: 'Test function',
        text: 'Sends a request with sample arguments and shows whether it worked, the HTTP status, time taken and response.',
      },
    ],
  },
  'calls/ai-agents/new': {
    summary: 'Name a new shared voice agent and open it in the Voice Agent Studio.',
    benefits: [
      'Start a new agent in seconds, blank or copied from one you already have.',
      'Copying keeps the voice, language, tools and rules you have tested.',
    ],
    steps: [
      'Enter the agent name.',
      'Optionally choose an existing agent under Clone Settings From Existing Agent.',
      'Click Create & Open Studio to write, test and publish it.',
    ],
    fields: [
      { name: 'Back to Voice Agents', text: 'Returns to the list without creating anything.' },
      {
        name: 'Agent Name',
        text: 'Used inside the app to identify this agent across numbers and batches. Required.',
      },
      {
        name: 'Clone Settings From Existing Agent',
        text: 'Copies voice, language, instructions, tools and rules from the chosen agent. Leave it on the standard template to start blank.',
      },
      {
        name: 'Create & Open Studio',
        text: 'Creates the agent and opens it for editing. It isn’t live until you publish it.',
      },
      { name: 'Cancel', text: 'Goes back without creating an agent.' },
    ],
  },
  'calls/ai-agents/:id': {
    summary:
      'Write, test and publish a voice agent: its persona, voice, actions and after-call analysis.',
    benefits: [
      'Everything the agent says and can do is set in one place.',
      'Save drafts safely: calls use only the published version.',
      'Test from your browser and review the agent before it talks to customers.',
    ],
    steps: [
      'Start from a template, a playbook or Draft with AI, then edit the name, instructions and greeting.',
      'Choose the speech engine, voice, language and call limits.',
      'Under Actions during calls, choose who the agent acts as and what it may do.',
      'Click Save, then place a test call from this browser.',
      'Click Review before publishing, then Publish saved draft.',
    ],
    tips: [
      'Unsaved edits are not published: save first.',
      'Restoring a version only changes the draft; publish it separately.',
      'Actions are all off until you choose someone under Act as.',
    ],
    fields: [
      { name: 'Back to Voice Agents', text: 'Returns to the agent list.' },
      {
        name: 'Publication status',
        text: 'Whether a published agent answers calls, none is published, or the saved draft differs from the published agent.',
      },
      {
        name: 'Shared agent. Answers on',
        text: 'The numbers this agent answers. A number on a shared agent keeps its own settings for when it is unassigned.',
      },
      {
        name: 'Starting template / Apply to draft',
        text: 'Replaces the draft name, instructions and greeting with a starter. Voice, language and call limit are kept; nothing changes until you save.',
      },
      {
        name: 'Playbooks',
        text: 'Tested agents for common jobs, with their actions, goal and what to try.',
      },
      {
        name: 'Draft with AI',
        text: 'Describe your business and what the agent should do; the AI writes the name, instructions, greeting, type, stages and analysis. Your actions are kept and nothing is saved.',
      },
      {
        name: 'Your templates',
        text: 'Apply, save or delete your workspace’s own agent templates, in folders. Templates don’t keep who the agent acts as, the follow-up template or transfer teams.',
      },
      {
        name: 'Export draft as JSON / Import a JSON file',
        text: 'Saves the draft to a file or fills the draft from one. People, templates and teams are left out.',
      },
      { name: 'Agent name', text: 'The name shown in the app.' },
      {
        name: 'Agent type',
        text: 'Single prompt follows its instructions freely; Conversation flow also works through stages in order.',
      },
      {
        name: 'Agent instructions',
        text: 'What the agent helps with, what it asks and what it must never promise.',
      },
      {
        name: 'Opening greeting',
        text: 'The first thing the agent says. Variables such as {{name|there}} are filled in.',
      },
      {
        name: 'Voicemail message (phone calls)',
        text: 'Said once when a phone call the agent places reaches voicemail; blank leaves a short message of its own.',
      },
      {
        name: 'Speech engine',
        text: 'Speech to speech (OpenAI realtime) or the speech pipeline (speech to text, a chat model, text to speech), which replies a little slower.',
      },
      {
        name: 'Speech provider',
        text: 'Which speech service is used on phone and WhatsApp calls. Automatic picks by language.',
      },
      {
        name: 'Voice',
        text: 'The agent’s voice. Preview gives a close idea; a test call gives the exact sound.',
      },
      {
        name: 'Model tier',
        text: 'Best quality, Lower cost or the platform default. Test lower cost before publishing.',
      },
      { name: 'Preferred language', text: 'The language the agent speaks first.' },
      { name: 'Maximum call length (seconds)', text: 'The call ends at this length.' },
      {
        name: 'Silence reminder / End after silence (seconds)',
        text: 'When the agent prompts a silent caller, and when it hangs up. 0 turns it off; reminder 5–120 s, end 10–300 s and at least 5 s after the reminder.',
      },
      {
        name: 'Conversation stages',
        text: 'For a flow: each stage’s name, goal and conditions (When … Go to) that move to another stage or close the call. Flow map shows the route.',
      },
      {
        name: 'Act as',
        text: 'The person whose permissions the agent uses for actions. No one turns actions off.',
      },
      {
        name: 'Book meetings in the app calendar',
        text: 'Lets the agent book meetings of the set length between Bookable from and until. Busy times in the person’s Google Calendar aren’t offered.',
      },
      {
        name: 'Save caller details and open sales enquiries',
        text: 'Lets the agent create a contact and an enquiry from the call.',
      },
      {
        name: 'Raise support tickets',
        text: 'Lets the agent raise a ticket after reading it back to the caller.',
      },
      {
        name: 'Send WhatsApp follow-up messages / Follow-up template',
        text: 'Sends a message after the call. Plain text works only within 24 hours; an approved template reaches anyone.',
      },
      {
        name: 'Account look-ups',
        text: 'Tell callers their invoices and balance, orders and shipments, AMC contracts, alarm codes, or send a payment reminder with its pay link. Only the caller’s own records are read.',
      },
      {
        name: 'Helpdesk / Online store',
        text: 'An outside helpdesk or store the agent uses to find tickets and orders by the caller’s number.',
      },
      {
        name: 'Answer from the knowledge base / Look up products / Remember returning callers',
        text: 'Read-only tools. Memory gives the agent the caller’s name, open tickets, meetings and enquiries at the start of the call.',
      },
      {
        name: 'Hand the call to a person when needed',
        text: 'The agent rings the chosen teams (up to 5) with a summary; the first person to take over joins and the AI leaves. Ringing stops after 3 minutes.',
      },
      {
        name: 'Custom functions the agent may call',
        text: 'Your own functions this agent may use. Set them up on the AI voice agents page.',
      },
      {
        name: 'When the caller has finished',
        text: 'Quick, Normal or Patient: how long a pause ends the caller’s turn.',
      },
      { name: 'Speaking speed (%)', text: 'How fast the agent speaks.' },
      {
        name: 'Background noise reduction',
        text: 'Off, phone held to the ear, or speakerphone/noisy room. Speech to speech only.',
      },
      {
        name: 'The caller can interrupt the agent',
        text: 'When on, the agent stops talking when the caller speaks.',
      },
      {
        name: 'Words to recognise',
        text: 'Product names, brands, places and codes, one per line, up to 50, so they are heard and spelt right.',
      },
      { name: 'Add pronunciation', text: 'A word and how to say it, up to 30.' },
      {
        name: 'After-call analysis',
        text: 'What the analysis model records from each transcript: a summary, the caller’s sentiment, the goal and your own fields.',
      },
      {
        name: 'Goal of the call',
        text: 'What counts as success. Each call is judged met or not met.',
      },
      {
        name: 'Field name / Key / Type / Choices',
        text: 'A field to extract from each call, its key for exports, its type and, for a choice, the options separated by |.',
      },
      {
        name: 'Test call from this browser',
        text: 'Talk to the latest saved draft through your microphone. Searches use real data but nothing is booked, saved or sent. Mark recent tests passed or failed.',
      },
      {
        name: 'Version history',
        text: 'Saved versions. Tick two to compare them side by side, or restore one to the draft.',
      },
      { name: 'Save', text: 'Saves the draft. New calls still use the published version.' },
      {
        name: 'Review before publishing',
        text: 'Fixed checks, and an AI review when available, for gaps such as a greeting that doesn’t say it’s an AI. Advice only.',
      },
      {
        name: 'Publish saved draft',
        text: 'Makes the last saved draft live for new calls. Calls in progress keep their version.',
      },
      { name: 'Close', text: 'Returns to the agent list.' },
    ],
  },
  'calls/ai-impact': {
    benefits: [
      'See what your AI voice agents did: calls, goals met, meetings, leads, tickets and payment links.',
      'Compare what the calls cost with the staff time they would have taken.',
      'Download it as a PDF for a pilot review, or as CSV.',
    ],
    steps: [
      'Choose the period, and a number if you want just one.',
      'Enter how long a person takes per call and what an hour of their time costs.',
      'Click PDF or CSV to download.',
    ],
    tips: ['Staff savings count only calls the AI completed to the end.'],
    fields: [
      { name: 'Period', text: 'The report period, shared with the other reports.' },
      { name: 'Phone number or line', text: 'All numbers and lines, or one.' },
      { name: 'PDF / CSV', text: 'Downloads the report for the period and line.' },
      { name: 'AI calls', text: 'Calls an AI voice agent answered or placed.' },
      { name: 'Resolved by AI', text: 'Calls the AI completed without handing to a person.' },
      { name: 'Goal met', text: 'Share of judged calls where the agent’s goal was met.' },
      { name: 'Meetings and enquiries', text: 'Meetings booked and enquiries opened on AI calls.' },
      { name: 'AI cost', text: 'What the voice providers recorded for the calls.' },
      {
        name: 'Estimated saving',
        text: 'Cost of the staff time the AI took on, less the AI cost.',
      },
      {
        name: 'Person time per call (min)',
        text: 'How long a person would take per call. Used for the saving.',
      },
      {
        name: 'Staff cost per hour (₹)',
        text: 'What an hour of staff time costs. Used for the saving.',
      },
      {
        name: 'Where the calls came from',
        text: 'Calls by source, with how many the AI placed (campaigns and batches).',
      },
      {
        name: 'How the calls ended / Customer sentiment',
        text: 'Breakdown of call endings and of positive, neutral and negative callers.',
      },
      {
        name: 'What the AI did on calls',
        text: 'Counts of actions such as bookings, tickets and payment links.',
      },
      { name: 'Results by voice agent', text: 'Per agent: calls, minutes, goal met and AI cost.' },
    ],
  },
  'calls/web-widget': {
    benefits: [
      'Visitors to your website talk to your AI voice agent from the browser, with one click.',
      'Each call is kept like any AI call: transcript, analysis, actions and follow-ups.',
      'The visitor becomes a contact, with their name and mobile number.',
    ],
    steps: [
      'Add a call button, choose the number whose published agent answers, and list your websites.',
      'Copy the embed code and paste it before </body> on your website’s pages.',
      'Set a daily limit: AI minutes cost money, and calls stop for the day at the limit.',
      'Make a new embed code if the code was copied somewhere it shouldn’t be; the old one stops at once.',
    ],
    fields: [
      { name: 'Total Embed Buttons', text: 'Call buttons set up.' },
      { name: 'Active & Live', text: 'Buttons switched on.' },
      { name: 'Calls Placed Today', text: 'Website calls today across all buttons.' },
      { name: 'Daily Capacity Limit', text: 'The combined daily call limit.' },
      { name: 'Widget Name', text: 'Your name for the button.' },
      {
        name: 'Voice Agent Channel',
        text: 'The number whose published agent answers website calls.',
      },
      {
        name: 'Allowed Websites',
        text: 'The addresses the button may be used on, one per line. Other sites are refused.',
      },
      {
        name: 'Button Label / Brand Colour',
        text: 'The text and colour of the button. Live Button Preview shows it.',
      },
      { name: 'Max Calls Per Day', text: 'Calls stop for the day once this is reached.' },
      { name: 'Enable widget immediately', text: 'Switches the button on when saved.' },
      { name: 'Save Call Button', text: 'Saves the button.' },
      { name: 'Daily Call Quota', text: 'Calls today against the limit.' },
      { name: 'Permitted Domains', text: 'The websites this button works on.' },
      { name: 'Copy Script', text: 'Copies the embed code to paste before </body>.' },
      { name: 'Edit Settings', text: 'Changes the button.' },
      {
        name: 'Rotate API Key',
        text: 'Makes a new embed code; the old one stops working at once.',
      },
      { name: 'Delete', text: 'Removes the button.' },
    ],
  },
  'calls/ai-batches': {
    benefits: [
      'Your published voice agent calls a list of people for you: renewals, reminders, feedback or follow-ups.',
      'Each person’s own details from the file are used in the call.',
      'People who don’t pick up are tried again later, up to the number of attempts you set.',
    ],
    steps: [
      'Create a batch, choose the WhatsApp number and say why the agent is calling.',
      'Upload a CSV with a phone column; other columns become details the agent can use.',
      'Set the calling hours (09:00–21:00 at most), calls at once, attempts and the gap between them.',
      'Start calling, and watch who was reached; pause or cancel at any time.',
      'Only people who allowed WhatsApp calls and haven’t opted out are called.',
    ],
    tips: ['Calls already in progress finish if you pause or cancel.'],
    fields: [
      { name: '+ New batch', text: 'Opens the page to create a batch.' },
      { name: 'Total Call Batches / Active Running', text: 'All batches, and those calling now.' },
      {
        name: 'Total Contacts Target / Successfully Reached',
        text: 'People in all batches, and how many were reached.',
      },
      { name: 'Batch status', text: 'Draft, Running, Paused, Completed or Cancelled.' },
      { name: 'Reached', text: 'People reached out of the batch total.' },
      { name: 'Start calling / Pause / Cancel batch', text: 'Starts, pauses or stops the batch.' },
      { name: 'Edit', text: 'Changes the batch settings.' },
      { name: 'Refresh', text: 'Reloads progress.' },
      {
        name: 'Calling Window / Concurrency / Max Attempts',
        text: 'The India-time hours, calls at once, and attempts with the gap between them.',
      },
      {
        name: 'Add people from a CSV file',
        text: 'Needs a phone column; a name column fills the name; other columns become variables such as {{plan}}.',
      },
      {
        name: 'Add contacts from your list',
        text: 'Adds people already in Contacts; anyone already in the batch is skipped.',
      },
      {
        name: 'Person / Status',
        text: 'Who is called and whether they are Waiting, On a call, Reached, Not reached, Skipped, Failed or Cancelled.',
      },
      {
        name: 'Attempts / Next try / Last outcome',
        text: 'Calls made to the person, when the next one is due and how the last ended.',
      },
    ],
  },
  'calls/ai-batches/new': {
    summary: 'Set up a list of AI calls: the number, the reason, and when and how often to call.',
    benefits: [
      'Your agent explains the reason for the call in your words, with each person’s details.',
      'Calling hours, retries and calls at once stay within rules you set.',
    ],
    steps: [
      'Enter the batch name and choose the calling channel and line.',
      'Write the agent objective, using variables such as {{name}}.',
      'Set the start, the allowed hours, calls at once, attempts and retry gap.',
      'Click Create & Schedule Batch, then add people on the batch list.',
    ],
    tips: ['Calls happen only between 09:00 and 21:00 India time.'],
    fields: [
      { name: 'Back to Batches', text: 'Returns to the batch list.' },
      { name: 'Batch Campaign Name', text: 'Your name for the batch.' },
      { name: 'Calling Channel', text: 'The number whose published agent places the calls.' },
      {
        name: 'Line / Protocol',
        text: 'WhatsApp Voice (only people who allowed calls), Cellular / PSTN through your Exotel number, or SIP trunk.',
      },
      {
        name: 'Agent Objective / Prompt Context',
        text: 'Said by the agent after its greeting. Variables such as {{name}} or a CSV column like {{plan}} are filled in.',
      },
      { name: 'Starts At', text: 'Optional time to start calling.' },
      {
        name: 'Allowed From / Allowed To',
        text: 'The daily calling hours, within 09:00 to 21:00.',
      },
      { name: 'Max Concurrent Calls', text: 'How many calls run at once.' },
      { name: 'Max Attempts per Contact', text: 'How many times one person is tried.' },
      { name: 'Retry After (Minutes)', text: 'The gap before trying someone again.' },
      {
        name: 'Create & Schedule Batch',
        text: 'Creates the batch as a draft; start it from the list.',
      },
    ],
  },
  'calls/ai-batches/:id/edit': {
    summary: 'Change a batch’s name, line, objective, calling hours and retry rules.',
    benefits: [
      'Adjust hours or retries without starting the batch again.',
      'People already reached keep their results.',
    ],
    steps: ['Change the fields you need.', 'Click Save changes.'],
    tips: ['Calls happen only between 09:00 and 21:00 India time.'],
    fields: [
      { name: 'Batch Campaign Name', text: 'Your name for the batch.' },
      {
        name: 'Calling Channel / Line / Protocol',
        text: 'The number and the line the calls go out on.',
      },
      {
        name: 'Agent Objective / Prompt Context',
        text: 'Said by the agent after its greeting, with variables filled in.',
      },
      {
        name: 'Starts At / Allowed From / Allowed To',
        text: 'When calling starts and the daily hours.',
      },
      {
        name: 'Max Concurrent Calls / Max Attempts per Contact / Retry After',
        text: 'Calls at once, tries per person and the gap between tries.',
      },
      { name: 'Save changes', text: 'Saves the batch.' },
    ],
  },

  // ── Helpdesk ───────────────────────────────────────────────────────────
  helpdesk: {
    benefits: [
      'Every service ticket in one place, however it was raised.',
      'Replies go back on the channel the ticket came in on.',
      'Field engineers update tickets from the field app.',
    ],
    steps: [
      'Open a ticket to see the customer, the machine and the conversation.',
      'Assign it, reply to the customer, and update its status.',
      'Switch between Mine and Everyone to manage the queue.',
      'Use Settings to set response times by priority, turn on the public ticket portal, and set the field visit sign-off code.',
    ],
    fields: [
      {
        name: 'Settings',
        text: 'Opens the helpdesk settings: response times, ticket portal and sign-off code.',
      },
      { name: 'New ticket', text: 'Opens the form to raise a ticket by hand.' },
      { name: 'Open', text: 'Tickets not yet resolved.' },
      { name: 'Pending on customer', text: 'Tickets waiting for the customer to reply.' },
      { name: 'Overdue', text: 'Tickets past their response due time.' },
      { name: 'Unassigned', text: 'Tickets nobody has been given yet.' },
      { name: 'Escalated breakdowns', text: 'Breakdown tickets an escalation step has fired on.' },
      {
        name: 'Whose tickets: Mine / Everyone',
        text: 'Shows only tickets assigned to you, or all of them.',
      },
      { name: 'Status', text: 'Shows tickets in one status, or any.' },
      {
        name: 'Overdue only / Escalated only',
        text: 'Narrows the list to overdue or escalated tickets.',
      },
      { name: 'Search reference or subject', text: 'Finds tickets by number or subject.' },
      { name: 'Ticket #', text: 'The ticket reference. Click to open it.' },
      { name: 'Subject & Context', text: 'What the ticket is about and the deal it is linked to.' },
      { name: 'Customer / Contact', text: 'Who raised it.' },
      {
        name: 'Priority',
        text: 'Urgent, High, Normal or Low, with Escalated and Breakdown marks.',
      },
      { name: 'Assigned Agent', text: 'Who is handling it, or Unassigned.' },
      {
        name: 'SLA / Due',
        text: 'When a response is due, from the response time for its priority.',
      },
      { name: 'Edit ticket', text: 'Opens the ticket.' },
      { name: 'Show more', text: 'Loads more tickets.' },
    ],
  },
  'helpdesk/new': {
    summary: 'Raise a service ticket by hand for a customer.',
    benefits: [
      'Log a problem the moment a customer reports it, so its response time starts.',
      'Marking a breakdown starts the downtime clock and the escalation steps.',
    ],
    steps: [
      'Choose the customer contact and enter the subject.',
      'Set the priority and tick Breakdown if the machine has stopped.',
      'Describe the symptoms and error codes, then click Create Support Ticket.',
    ],
    fields: [
      { name: 'Back to Helpdesk', text: 'Returns to the ticket list without saving.' },
      { name: 'Customer Contact', text: 'The person and company reporting the problem.' },
      { name: 'Subject', text: 'A short line on the problem. Required.' },
      { name: 'Priority', text: 'Urgent, High, Normal or Low. Sets when a response is due.' },
      {
        name: 'Breakdown',
        text: 'Tick when the machine has stopped: the downtime clock starts now.',
      },
      {
        name: 'Detailed Description / Error Logs',
        text: 'Symptoms, error codes, line number, plant bay and what has been tried.',
      },
      { name: 'Create Support Ticket', text: 'Raises the ticket and opens it.' },
    ],
  },
  'helpdesk/settings': {
    summary:
      'Response times by priority, the public ticket portal and WhatsApp templates for sign-off and breakdowns.',
    benefits: [
      'Every ticket gets a due time from its priority, so overdue tickets stand out.',
      'Customers can raise tickets themselves from the portal, without signing in.',
    ],
    steps: [
      'Enter the hours to respond for each priority.',
      'Turn on the public ticket portal and copy its link once saved.',
      'Choose the authentication and utility templates for messages outside WhatsApp’s 24-hour window, then click Save.',
    ],
    fields: [
      {
        name: 'Breakdown escalation',
        text: 'Opens the escalation policies for breakdown tickets.',
      },
      { name: 'Back to Helpdesk', text: 'Returns to the ticket list.' },
      {
        name: 'SLA: Urgent / High / Normal / Low',
        text: 'Hours to respond. A ticket’s due time is set when it is raised or its priority changes.',
      },
      {
        name: 'Public ticket portal',
        text: 'Lets customers raise a ticket with no sign-in. Portal tickets are Normal priority and unassigned.',
      },
      {
        name: 'Portal address / Copy link',
        text: 'The portal’s web address, given once you save.',
      },
      {
        name: 'Authentication template',
        text: 'Used to send the six-digit visit sign-off code when the customer hasn’t messaged in 24 hours. None works only inside the window.',
      },
      {
        name: 'Utility template',
        text: 'Sends the ticket reference when a breakdown is reported from a machine’s QR sticker, outside the 24-hour window. Needs three values: name, reference and machine.',
      },
      { name: 'Save', text: 'Saves the settings.' },
    ],
  },
  'helpdesk/escalation': {
    benefits: [
      'A breakdown nobody acts on reaches the right people by itself: the coordinator, then the manager, then the admins.',
      'Every step is written on the ticket, so a breach report shows who was told and when.',
    ],
    steps: [
      'Pick the coordinator and manager for each policy (blank sends to the whole helpdesk).',
      'Set the hours the clock runs: round the clock for AMC customers, office hours for the rest.',
      'Adjust the steps: after how long, if what is still true, do what.',
    ],
    tips: [
      'The clock starts when the customer reports the breakdown and stops while the ticket waits for the customer.',
      'Assign by rotation uses the lead rotation of your default pipeline, counting open tickets as each person’s load.',
      '“Update the customer” goes only inside WhatsApp’s 24-hour window.',
    ],
    fields: [
      { name: 'Helpdesk settings', text: 'Opens the response times and portal settings.' },
      { name: 'Add policy', text: 'Adds a new escalation policy.' },
      { name: 'Name', text: 'Your name for the policy.' },
      {
        name: 'Covers',
        text: 'Which machines the policy applies to. Policies are tried in order and the first that covers the machine is used.',
      },
      { name: 'Order', text: 'Lower numbers are tried first.' },
      { name: 'On', text: 'Turns the policy on or off.' },
      {
        name: 'Service coordinator / Service manager',
        text: 'Who the steps notify. Blank means everyone on the helpdesk.',
      },
      {
        name: 'Clock runs',
        text: 'Round the clock every day, or office hours (India time) on chosen days From and To.',
      },
      { name: 'After, minutes', text: 'How long into the breakdown the step fires.' },
      {
        name: 'If still',
        text: 'The condition that must still be unmet, such as nobody assigned. If it is met, the step is skipped.',
      },
      { name: 'Then', text: 'What the step does, such as notify or assign.' },
      { name: 'Add step / Remove', text: 'Adds or removes an escalation step.' },
      { name: 'Save', text: 'Saves the policy. The open breakdowns it covers are counted below.' },
    ],
  },
  'helpdesk/:id': {
    summary:
      'One service ticket: the customer, the conversation, diagnosis, site visits and the fix.',
    benefits: [
      'Reply to the customer on the channel the ticket came in on, or add notes only your team sees.',
      'Look up the fault code, check spares and see past fixes on the same machine.',
      'The downtime clock and escalation steps show how long the machine has been down.',
    ],
    steps: [
      'Read the description and thread, then set the status, priority and assigned agent.',
      'Use Diagnosis to look up the code the machine shows.',
      'Choose Reply to Customer or Internal Note, type and send.',
      'Before closing, fill in Record the fix and click Save the fix.',
    ],
    fields: [
      { name: 'Back to Helpdesk', text: 'Returns to the ticket list.' },
      { name: 'Delete Ticket', text: 'Deletes the ticket after you confirm.' },
      {
        name: 'Badges',
        text: 'Status, priority, Breakdown, From machine sticker, and Number not on the account when the caller’s number isn’t on the customer.',
      },
      {
        name: 'Customer / Contact · Linked Deal · Created',
        text: 'Who raised the ticket, the deal it belongs to and when.',
      },
      { name: 'Initial Issue Description', text: 'The problem as first reported.' },
      {
        name: 'Edit details',
        text: 'Changes the subject, description and category, and whether it is a machine breakdown (starts the clock).',
      },
      {
        name: 'Conversation & Activity Thread',
        text: 'Customer messages, replies and internal notes, oldest first.',
      },
      {
        name: 'Internal Note / Reply to Customer',
        text: 'An internal note stays with your team; a reply goes to the customer on the ticket’s channel.',
      },
      { name: 'Send Reply / Add Internal Note', text: 'Posts what you typed.' },
      {
        name: 'Ticket Status',
        text: 'Where the ticket stands, such as open, pending on customer or resolved.',
      },
      { name: 'Priority Level', text: 'Changing it resets the due time.' },
      { name: 'Assigned Support Agent', text: 'Who handles the ticket.' },
      {
        name: 'Customer Satisfaction Rating',
        text: 'The customer’s rating out of 5 and their feedback.',
      },
      {
        name: 'Linked to: Enquiry / Machine',
        text: 'The sales enquiry and installed machine the ticket is about. Click Save links.',
      },
      {
        name: 'Downtime clock',
        text: 'How long the machine has been down, paused while waiting for the customer, and the escalation steps done and to come.',
      },
      {
        name: 'Diagnosis: Fault code / Look up',
        text: 'Type the code or attach a photo of the screen to find the approved library entry: causes, checks, safety note and when to call an engineer.',
      },
      {
        name: 'Spares / Send quote',
        text: 'Parts the code may need, with stock, and a quick quotation for them.',
      },
      {
        name: 'Same code on this machine before',
        text: 'Past tickets with the same code, their cause and fix.',
      },
      {
        name: 'Site visits',
        text: 'Engineer visits on the ticket: arrival, checklist results, notes and who signed off.',
      },
      {
        name: 'Record the fix',
        text: 'Code seen, real cause, what fixed it and spares used. Repeated fixes teach the fault-code library.',
      },
    ],
  },

  // ── Documents and catalogue ────────────────────────────────────────────
  documents: {
    benefits: [
      'Datasheets and drawings ready to send in a chat, found by part number.',
      'Control who can receive each document.',
      'Everyone sends the current version.',
    ],
    steps: [
      'Click Upload document and add its part numbers.',
      'Set Access: Public, Verified dealers only, or Named accounts only.',
      'Send documents from the inbox. Use Edit to replace or retag one.',
    ],
    fields: [
      { name: 'Upload document', text: 'Adds a file to the library.' },
      { name: 'Search title or part number', text: 'Finds documents by title or part number.' },
      {
        name: 'Document card',
        text: 'Title, category, version, size, how often it was sent and when last, and its part numbers.',
      },
      { name: 'Edit', text: 'Changes the title, category, part numbers or access.' },
      { name: 'Sent to', text: 'Shows each delivery: contact, version sent, when and its status.' },
      { name: 'Replace file', text: 'Uploads a new version; the next sends use it.' },
      { name: 'Download / Delete', text: 'Downloads or removes the document.' },
      { name: 'File', text: 'The file to upload.' },
      { name: 'Title', text: 'The name shown in the library and in chats.' },
      { name: 'Category', text: 'Optional, such as datasheet, drawing or contract.' },
      {
        name: 'Part numbers',
        text: 'Comma-separated parts the document is for, so it is found by part number.',
      },
      { name: 'Access', text: 'Public, Verified dealers only, or Named accounts only.' },
      {
        name: 'Allowed account IDs',
        text: 'For named accounts only: the accounts that may receive it.',
      },
    ],
  },
  'documents/products': {
    benefits: [
      'One list of the parts you quote, with units and list prices.',
      'Quotations fill in prices automatically.',
      'Import your existing catalogue in one go.',
    ],
    steps: [
      'Click New product, or Import to bring in a spreadsheet.',
      'Enter the part number, unit and list price.',
      'Use Edit to update prices. Set customer-specific prices in Price lists.',
    ],
    fields: [
      {
        name: 'Units',
        text: 'Manage units of measure. A unit can be removed once no product uses it.',
      },
      {
        name: 'Import',
        text: 'Paste rows from a spreadsheet: part number, name, sales price, unit, category, HSN, GST %, purchase price. Existing part numbers are updated.',
      },
      {
        name: 'Fill ratings',
        text: 'Stores the ratings each product’s name states (15 kW, 415 V, IP55…) for matching BOQ lines.',
      },
      { name: 'New product', text: 'Adds a product.' },
      { name: 'Part number or name', text: 'Searches the catalogue.' },
      { name: 'Category / Active only', text: 'Filters by category and hides inactive products.' },
      {
        name: 'Part number · Name · Category · Unit',
        text: 'The product’s identity and how it is sold.',
      },
      {
        name: 'Sales price',
        text: 'What quotations and invoices charge, before GST. A price list can override it.',
      },
      { name: 'Purchase price', text: 'What it costs you to buy; the form shows the margin.' },
      { name: 'GST % / HSN', text: 'Tax rate and HSN code. Blank GST uses the quotation’s rate.' },
      { name: 'Make / Series', text: 'Manufacturer and series, such as ABB ACS580.' },
      {
        name: 'Ratings',
        text: 'Ratings for matching BOQ lines without a part number, when the name doesn’t state them.',
      },
      { name: 'Active', text: 'Only active products can be added to quotations.' },
      { name: 'Edit product / Delete product', text: 'Changes or removes the product.' },
    ],
  },
  'documents/price-lists': {
    benefits: [
      'Different prices for different regions and distributor tiers.',
      'The right list is chosen for each customer automatically.',
      'Discounts are measured against the product’s list price.',
    ],
    steps: [
      'Click New price list and choose the region and distributor tier it applies to.',
      'Use + Add item to add products and their prices.',
      'Keep only one active list for each region and tier, so the right price is always clear.',
    ],
    fields: [
      { name: 'New price list', text: 'Adds a price list.' },
      {
        name: 'List card',
        text: 'Name, region, tier, number of SKUs and the date it applies from.',
      },
      { name: 'Name', text: 'Your name for the list.' },
      { name: 'Region / Distributor tier', text: 'Who the list applies to. Blank means any.' },
      { name: 'Effective from', text: 'The date the prices start.' },
      {
        name: 'SKU / Description / Price ₹',
        text: 'Each item and its price on this list. A catalogue SKU is renamed with its product.',
      },
      { name: '+ Add item', text: 'Adds a line to the list.' },
      {
        name: 'Active',
        text: 'Only active lists are used. The most specific active list is chosen.',
      },
      { name: 'Edit / Delete', text: 'Changes or removes the list.' },
    ],
  },
  'documents/fault-codes': {
    benefits: [
      'A customer with an alarm on the screen gets your approved answer, not a guess: causes, safe first checks, and when to call.',
      'What your engineers learn on site stays with the company: repeated fixes become library entries.',
    ],
    steps: [
      'Import a fault table (download the template), read the fault chapter of an OEM manual from the Library, or add codes by hand.',
      'Check each draft against its source page, add a safety note to codes that stop the machine, and approve it.',
      'Review what closed tickets have learned under Learned from tickets.',
    ],
    tips: [
      'Only checks marked Operator are ever sent to a customer; electrician and engineer checks stay with your team.',
      'Changing an approved entry makes a new version, so any advice given can be traced to what it said then.',
    ],
    fields: [
      { name: 'New code', text: 'Adds a fault code by hand.' },
      {
        name: 'Library / Learned from tickets / Read a manual / Import CSV',
        text: 'The tabs: the codes, suggestions from closed tickets, reading an OEM manual, and importing a table.',
      },
      { name: 'Search the library', text: 'Finds codes by code, alias, title, make or series.' },
      {
        name: 'State',
        text: 'Drafts, Approved or Retired. Only approved entries answer customers.',
      },
      {
        name: 'Approve (selected)',
        text: 'Approves the ticked drafts. A code that stops the machine needs a safety note first.',
      },
      {
        name: 'Code / Make / series / Title / Source',
        text: 'Columns of the library, with where the entry came from and its version.',
      },
      { name: 'Make / Series', text: 'The machine the code belongs to. Blank series means any.' },
      {
        name: 'Code / Also shown as',
        text: 'The code and other ways it is displayed, separated by ;.',
      },
      { name: 'Severity', text: 'Stops the machine or Warning only.' },
      { name: 'Likely causes', text: 'Causes in order, likeliest first.' },
      {
        name: 'First checks',
        text: 'Checks with who may do each. Only operator checks are sent to customers.',
      },
      {
        name: 'Safety note',
        text: 'Sent before the checks. Required for codes that stop the machine.',
      },
      { name: 'Related spares', text: 'Part numbers, separated by ;.' },
      { name: 'Call an engineer when', text: 'When the customer should stop and call you.' },
      {
        name: 'Save / Save and approve',
        text: 'Saves as draft, or saves and approves. Saving an approved entry makes a new version.',
      },
      { name: 'Retire / Delete', text: 'Retires a code that has versions, or deletes a draft.' },
      {
        name: 'Make a draft / Add this cause',
        text: 'Accepts a pattern from closed tickets: three or more breakdowns on the same make and series with the same code and cause.',
      },
      {
        name: 'Manual / From page / To page / Read the manual',
        text: 'Reads fault pages of a PDF from the Library into drafts, each with its page. Codes already in the library are left alone.',
      },
      {
        name: 'Recent reads',
        text: 'Past manual reads: pages read, drafts made, codes skipped and any error.',
      },
      {
        name: 'Template / CSV file / Import',
        text: 'Download the template, pick a file, check the preview and import. New codes are drafts.',
      },
    ],
  },

  // ── Field service ──────────────────────────────────────────────────────
  'field-service/amc': {
    benefits: [
      'Keeps every maintenance contract, its visits and its renewal date in one place.',
      'Shows which visits are due so none are missed.',
    ],
    steps: [
      'Click + Create AMC Contract and enter the customer, period and visits.',
      'Open a contract and click Record Visit on a visit, then Confirm & Close PM Visit.',
      'Use Renew Contract before it expires.',
    ],
    tips: ['Use the Expiring Soon filter each month to send renewal quotations in time.'],
    fields: [
      { name: '+ Create AMC Contract', text: 'Opens the form for a new contract.' },
      { name: 'Active Contracts', text: 'Contracts running now.' },
      { name: 'Annual Contract Value (ACV)', text: 'The yearly value of active contracts.' },
      { name: 'Expiring in 30 Days', text: 'Contracts that need a renewal quotation.' },
      { name: 'PM Visit Completion', text: 'Share of planned maintenance visits done.' },
      {
        name: 'Search',
        text: 'Finds contracts by number, customer, serial number or machine model.',
      },
      { name: 'All / Active / Expiring Soon / Expired', text: 'Filters the list by status.' },
      { name: 'Contract #', text: 'The contract number. Click a row to open its details.' },
      { name: 'Customer & Site', text: 'The customer and the site the machine is at.' },
      { name: 'Equipment', text: 'Serial number and model of the machine covered.' },
      { name: 'Type', text: 'Comprehensive, non-comprehensive, preventive only or on demand.' },
      {
        name: 'Visits / SLA',
        text: 'Visits done out of those planned a year, and the response time in hours.',
      },
      { name: 'ACV (₹) / Status', text: 'The contract’s annual value and status.' },
      { name: 'Renew Contract', text: 'Opens the renewal form for this contract.' },
      { name: 'Terminate', text: 'Ends the contract early.' },
      {
        name: 'SLA & Coverage',
        text: 'The on-site response time and whether spares are included.',
      },
      {
        name: 'Preventive Maintenance (PM) Visits Calendar',
        text: 'Each planned visit: scheduled and completed dates, engineer, status and findings.',
      },
      { name: 'Record Visit', text: 'Opens the page to log a finished visit.' },
    ],
  },
  'field-service/amc/new': {
    summary: 'An annual maintenance contract with planned visits and a guaranteed response time.',
    benefits: [
      'The visits are planned across the contract period for you.',
      'The response time and spares cover are on record for every breakdown.',
    ],
    steps: [
      'Choose the customer and the site.',
      'Enter the equipment model and serial number.',
      'Set the contract type, value, response time, dates and planned visits.',
      'Click Create contract.',
    ],
    fields: [
      { name: 'Back to AMC contracts', text: 'Returns without saving.' },
      { name: 'Customer', text: 'The account the contract is with.' },
      {
        name: 'Site / Site address',
        text: 'Pick one of the customer’s saved sites, or type another address.',
      },
      { name: 'Equipment model / Serial number', text: 'The machine the contract covers.' },
      {
        name: 'Contract type',
        text: 'Comprehensive (with spares), non-comprehensive (labour only), preventive maintenance only, or on demand.',
      },
      { name: 'Annual value (₹)', text: 'What the contract is worth a year.' },
      { name: 'Response time (hours)', text: 'How fast you promise to be on site.' },
      { name: 'Start date / End date', text: 'The contract period.' },
      { name: 'Planned visits a year', text: 'How many preventive visits are scheduled.' },
      {
        name: 'Spares and wear parts are included',
        text: 'Tick when parts are covered by the contract.',
      },
      {
        name: 'Scope and special terms',
        text: 'Optional notes such as a 24×7 line or included items.',
      },
      { name: 'Contract number', text: 'Assigned automatically.' },
      { name: 'Create contract', text: 'Saves the contract and its visit plan.' },
    ],
  },
  'field-service/amc/renew/:id': {
    summary: 'Renew a maintenance contract for a new period.',
    benefits: [
      'The customer and machine carry over, so renewing takes a minute.',
      'The new period, value and scope are kept on the contract.',
    ],
    steps: [
      'Check the customer, machine and current expiry.',
      'Enter the new start and end dates, the value and the scope.',
      'Click Confirm Contract Renewal.',
    ],
    fields: [
      {
        name: 'Customer / Machine / Serial No / Current Expiry',
        text: 'The contract being renewed.',
      },
      { name: 'New Renewal Start Date / End Date', text: 'The new contract period.' },
      { name: 'Renewal Contract Value (INR)', text: 'The value for the new period.' },
      {
        name: 'Contract Scope',
        text: 'Comprehensive, non-comprehensive, preventive only or on demand.',
      },
      { name: 'Confirm Contract Renewal', text: 'Saves the renewal.' },
    ],
  },
  'field-service/amc/record-visit/:contractId/:visitId': {
    summary: 'Close a planned maintenance visit and record what the engineer did.',
    benefits: [
      'The visit counts towards the contract’s completed visits.',
      'The notes go into the machine’s maintenance history and the customer’s service report.',
    ],
    steps: [
      'Enter the engineer who did the visit.',
      'Describe the inspection and the work done.',
      'Click Confirm & Close PM Visit.',
    ],
    fields: [
      { name: 'Assigned Service Engineer', text: 'Who did the visit.' },
      {
        name: 'Inspection Notes & Maintenance Carried Out',
        text: 'What was checked, adjusted or replaced.',
      },
      { name: 'Confirm & Close PM Visit', text: 'Marks the visit done with today’s date.' },
    ],
  },
  'field-service/tickets': {
    benefits: [
      'Every breakdown call is logged, assigned and tracked to closure.',
      'Spare parts used are recorded against the ticket.',
    ],
    steps: [
      'Click + Raise Service Ticket and describe the problem.',
      'Open the ticket and click Assign Engineer to dispatch someone.',
      'Record any spares with + Add Spare Part, then click Resolve Ticket and Resolve and close.',
    ],
    fields: [
      { name: '+ Raise Service Ticket', text: 'Opens the form for a new field ticket.' },
      { name: 'Total Open Tickets', text: 'Service requests not yet resolved.' },
      { name: 'Critical Emergencies', text: 'Tickets where production has stopped.' },
      { name: 'Resolved & Closed', text: 'Tickets with customer sign-off.' },
      { name: 'Total Spares Consumed', text: 'Value of spare parts used across tickets.' },
      { name: 'Search', text: 'Finds tickets by number, customer, serial number or engineer.' },
      {
        name: 'All / In Progress / Assigned / Transit / Resolved',
        text: 'Filters the list by status.',
      },
      {
        name: 'Ticket # / Customer & Site / Type & Priority / Machine & Serial',
        text: 'The ticket and what it is for. Click a row to open it.',
      },
      { name: 'Assigned Engineer / Status', text: 'Who is going and where the ticket stands.' },
      { name: 'Assign Engineer', text: 'Opens the dispatch page.' },
      {
        name: 'Resolve Ticket',
        text: 'Records the root cause, resolution, customer representative and satisfaction rating, then closes the ticket.',
      },
      { name: 'Close ticket', text: 'Closes a resolved ticket.' },
      { name: '+ Add Spare Part', text: 'Opens the page to record parts used.' },
      {
        name: 'Spare Parts Consumed',
        text: 'Part, quantity, unit price, whether billable to the client or under AMC/warranty, and line total.',
      },
      {
        name: 'Customer Representative Signoff / CSAT Rating',
        text: 'Who signed off and the rating out of 5.',
      },
    ],
  },
  'field-service/tickets/new': {
    summary: 'Send an engineer for a breakdown, maintenance visit, installation or calibration.',
    benefits: [
      'The customer, site, machine and fault are on one ticket for the engineer.',
      'Linking an AMC contract shows the visit is covered.',
    ],
    steps: [
      'Choose the customer and site; the contact phone fills in.',
      'Enter the equipment and, if covered, pick the AMC contract.',
      'Choose the type and priority, describe what is wrong and click Raise ticket.',
    ],
    fields: [
      {
        name: 'Customer / Site / Site address',
        text: 'Who and where. Pick a saved site or type an address.',
      },
      {
        name: 'Contact phone',
        text: 'Filled from the contact’s WhatsApp number; change it if needed.',
      },
      { name: 'Equipment model / Serial number', text: 'The machine to be serviced.' },
      { name: 'Under AMC contract', text: 'Optional: the contract that covers this machine.' },
      {
        name: 'Type',
        text: 'Breakdown, preventive maintenance, installation and commissioning, or calibration.',
      },
      { name: 'Priority', text: 'Critical (production stopped), High, Medium or Low.' },
      { name: 'What is wrong', text: 'Error codes, alarms and symptoms.' },
      { name: 'Ticket number', text: 'Assigned automatically.' },
      { name: 'Raise ticket', text: 'Creates the ticket.' },
    ],
  },
  'field-service/tickets/:id/assign': {
    summary: 'Dispatch an engineer and set the visit time.',
    benefits: [
      'Everyone can see who is going and when.',
      'The ticket moves to assigned as soon as you dispatch.',
    ],
    steps: ['Enter the engineer’s name and the visit date and time.', 'Click Dispatch Engineer.'],
    fields: [
      { name: 'Field engineer name', text: 'Full name and designation of the engineer going.' },
      {
        name: 'Scheduled on-site visit date & time',
        text: 'When the engineer will arrive at the plant.',
      },
      { name: 'Dispatch Engineer', text: 'Assigns the engineer to the ticket.' },
    ],
  },
  'field-service/tickets/:id/spares': {
    summary: 'Record spare parts used on a field ticket from your inventory.',
    benefits: [
      'Parts used are kept on the ticket with their cost.',
      'Mark which parts the customer pays for and which are under AMC or warranty.',
    ],
    steps: [
      'Search the parts catalogue and click parts to add them.',
      'Set the quantity and unit price, and tick Billable to customer where it applies.',
      'Click Record part(s).',
    ],
    fields: [
      {
        name: 'Parts catalogue',
        text: 'Your inventory with part number, name, stock available and average cost. Click a part to select it.',
      },
      { name: 'Qty / Unit price (₹)', text: 'How many were used and the price per unit.' },
      {
        name: 'Billable to customer',
        text: 'Tick when the customer pays; clear for AMC or warranty.',
      },
      { name: 'Total spare cost', text: 'The value of the selected parts.' },
      { name: 'Record part(s)', text: 'Saves the parts against the ticket.' },
    ],
  },
  'field-service/remote-maintenance': {
    benefits: [
      'Customers can often fix a problem over WhatsApp or a call, without a site visit.',
      'The AI suggests diagnostic steps based on the machine and the symptoms.',
      'Becomes a field ticket automatically when an engineer is needed.',
    ],
    steps: [
      'Click New session for the customer’s machine on WhatsApp or IVR.',
      'Work through the suggested steps with the customer, typing or quick-replying their answers.',
      'Click Mark resolved, or Escalate to a visit to raise a field ticket.',
    ],
    fields: [
      { name: 'Refresh / New session', text: 'Reloads the sessions, or starts a new one.' },
      {
        name: 'Resolved remotely / Field visits avoided / Escalated to a visit / Average time to resolve',
        text: 'How remote sessions are ending.',
      },
      { name: 'Session', text: 'Picks the session to show.' },
      { name: 'Channel for this session', text: 'WhatsApp or IVR phone.' },
      { name: 'Equipment', text: 'Customer, phone, model, serial number and fault code.' },
      { name: 'Machine readings', text: 'Readings sent with the session.' },
      { name: 'Reported symptoms', text: 'What the technician described.' },
      {
        name: 'Conversation',
        text: 'The technician’s messages or key presses and the AI’s guidance.',
      },
      {
        name: 'Technician’s reply / Send',
        text: 'Type the technician’s answer and send it to the AI.',
      },
      {
        name: 'Quick replies / Keypad',
        text: 'One-click answers such as Fixed and running or Needs an engineer.',
      },
      {
        name: 'AI diagnosis',
        text: 'Confidence, likely cause, steps to fix, spares that may be needed and expected downtime.',
      },
      { name: 'Mark resolved', text: 'Closes the session as fixed remotely.' },
      {
        name: 'Escalate to a visit',
        text: 'Raises a field ticket with the whole diagnostic history. Give why it can’t be fixed remotely and, optionally, who should go.',
      },
      { name: 'Channel / Status filters', text: 'Narrow the sessions list.' },
      {
        name: 'Remote maintenance sessions',
        text: 'Each session’s code, channel, severity, status and start time.',
      },
    ],
  },
  'field-service/remote-maintenance/new': {
    summary:
      'Start an AI-guided diagnosis with the customer’s plant engineer on WhatsApp or the IVR line.',
    benefits: [
      'The AI starts troubleshooting from the fault code and symptoms straight away.',
      'Many faults are fixed without sending an engineer.',
    ],
    steps: [
      'Choose the customer contact and check the company and phone.',
      'Pick the channel, and enter the machine, serial number, severity and fault code.',
      'Describe the symptoms and click Initiate AI Diagnostic Session.',
    ],
    fields: [
      { name: 'Customer Contact', text: 'The plant engineer or technician the AI talks to.' },
      {
        name: 'Customer Company Name / Phone',
        text: 'The customer and the number used for WhatsApp or the call.',
      },
      { name: 'Preferred Channel', text: 'WhatsApp or IVR phone.' },
      {
        name: 'Equipment Category / Machine Model / Serial Number',
        text: 'The machine with the fault.',
      },
      { name: 'Fault Severity', text: 'How serious the fault is.' },
      { name: 'Fault Code', text: 'The code shown on the display or HMI.' },
      {
        name: 'Reported Fault Symptoms & Error Description',
        text: 'What is happening. The AI uses it to start guided troubleshooting.',
      },
      { name: 'Initiate AI Diagnostic Session', text: 'Starts the session.' },
    ],
  },

  // ── Installed base and obsolescence ────────────────────────────────────
  'installed-base': {
    benefits: [
      'A register of every machine you have supplied, and where it is.',
      'AMC, calibration and warranty reminders go out on time, automatically.',
      'Service history stays with the machine.',
    ],
    steps: [
      'Click Register machine and enter the customer, model, serial number and key dates.',
      'Use Import AMC values to bring in contract values in bulk.',
      'Click Log service after each visit.',
      'Click Retire asset when a machine is no longer in use.',
    ],
    fields: [
      { name: 'Show retired', text: 'Includes retired machines in the list.' },
      { name: 'Print QR stickers', text: 'Prints breakdown-report stickers for machines.' },
      {
        name: 'Import AMC values',
        text: 'A CSV of serial, amc_value, amc_end, term_months, matched by serial number. Click Check to preview; nothing is saved until you apply.',
      },
      { name: 'Register machine', text: 'Adds a machine, or saves changes to one.' },
      {
        name: 'Description / Serial number / Part number',
        text: 'What the machine is and how to identify it.',
      },
      { name: 'Make / Model', text: 'Manufacturer and model.' },
      { name: 'Site name / Site city', text: 'Where the machine is installed.' },
      {
        name: 'Commissioned on / Warranty ends on',
        text: 'Key dates. Warranty reminders use the end date.',
      },
      {
        name: 'AMC ends on / AMC value / AMC term (months)',
        text: 'The maintenance contract’s end, value before GST and length (12 by default).',
      },
      {
        name: 'Calibration due on / Maintenance every (days)',
        text: 'When calibration is due and how often maintenance repeats.',
      },
      { name: 'AMC Renewal', text: 'Renewal status; opens the AMC Renewal Desk.' },
      { name: 'Upcoming Due', text: 'The next reminder due and when, or No reminder.' },
      { name: 'Log service', text: 'Records a service visit on the machine.' },
      {
        name: 'Edit asset / Retire asset / Delete asset',
        text: 'Change, retire or remove the machine.',
      },
    ],
  },
  'installed-base/new': {
    benefits: [
      'Add a machine to the installed base so its AMC, service and spares follow it.',
      'From an account, the owner is filled in and the machine counts on that account.',
    ],
    steps: [
      'Choose the owner contact (from an account it is already set), and describe the machine.',
      'Add its serial number, AMC end date and value, make, model and site, then Register.',
    ],
    fields: [
      { name: 'Owner contact', text: 'Optional: the customer contact who owns the machine.' },
      { name: 'Description', text: 'What the machine is, such as Line 3 VFD panel.' },
      { name: 'Serial no.', text: 'Optional serial number.' },
      {
        name: 'AMC ends / AMC value / AMC term (months)',
        text: 'The contract end date, value before GST and length (12 by default).',
      },
      { name: 'Make / Model', text: 'Manufacturer and model.' },
      { name: 'Site name / Site city', text: 'Where it is installed.' },
      { name: 'Register', text: 'Saves the machine.' },
    ],
  },
  'installed-base/:id': {
    benefits: [
      'See what is inside a machine: PLC, I/O cards, drives, HMI, with their make, series and firmware.',
      'When a maker phases a part out, every machine that holds it can be found, and its customer told before a breakdown.',
    ],
    steps: [
      'Set how critical the machine is to the customer.',
      'Add components by hand, read a nameplate photo, import a CSV (download the template), or copy a bill of materials.',
      'After a site visit, click Mark list checked.',
      'Under QR sticker, click Print sticker and fix it on the machine panel. A scan opens a page where the operator reports a breakdown with this machine already filled in.',
    ],
    tips: [
      'A part from your catalogue takes its name, make and series from it; leave those fields blank.',
      'A list not checked for a year is marked as possibly out of date.',
    ],
    fields: [
      { name: 'Machines at customers', text: 'Returns to the machine list.' },
      { name: 'Make / model · Site · Commissioned · AMC ends', text: 'The machine’s details.' },
      {
        name: 'Criticality',
        text: 'Low (others can cover), Medium or High (stops the plant). Adds to the obsolescence risk score.',
      },
      {
        name: 'Component list checked',
        text: 'When the list was last confirmed. Marked May be out of date after a year.',
      },
      {
        name: 'Add a component',
        text: 'Adds a part by hand: part number, description, make, series, quantity, position and firmware.',
      },
      {
        name: 'Read a nameplate photo',
        text: 'Reads the part details from a photo of its nameplate.',
      },
      {
        name: 'Import CSV / CSV template',
        text: 'Adds components from a file. Skipped rows are listed.',
      },
      {
        name: 'Copy from a bill of materials',
        text: 'Copies the parts of a bill of materials into the list.',
      },
      { name: 'Mark list checked', text: 'Records that the list was checked today.' },
      {
        name: 'Lifecycle',
        text: 'The component’s phase-out stage and date, risk score and replacement.',
      },
      {
        name: 'From',
        text: 'Where the component came from: by hand, CSV, photo or bill of materials.',
      },
      { name: 'Edit / Remove', text: 'Changes or deletes the component.' },
      {
        name: 'QR sticker',
        text: 'Customers scan it to report a breakdown or ask for service. Shows scans and what they did.',
      },
      { name: 'Copy / Print sticker', text: 'Copies the sticker link or prints it.' },
      {
        name: 'New sticker / Switch off',
        text: 'Makes a new sticker or stops the current one working.',
      },
    ],
  },
  obsolescence: {
    benefits: [
      'See every customer machine holding a part its maker is phasing out, by account and site, before it breaks down.',
      'The riskiest come first: the stage, the machine’s age and criticality, your stock of the old part and your AMC all count.',
    ],
    steps: [
      'Record the components inside machines (each machine’s page) and the makers’ notices (Lifecycle rules).',
      'Filter by make, series, stage, risk, city or owner; tick rows to assign them to a colleague.',
      'Tick rows and click Open migration enquiry for a draft quotation, or Send notice to tell the customer.',
      'Dismiss rows that need no work, with a reason; they come back only if the stage gets worse.',
    ],
    tips: [
      'Announced shows phase-outs dated ahead: they count from their date.',
      'The radar is re-scored on every save and each night at 2 am, so passing dates take effect on their own.',
    ],
    fields: [
      {
        name: 'Lifecycle rules / Settings',
        text: 'Open the makers’ phase-out rules, or the risk points and notice settings.',
      },
      { name: 'Scan now', text: 'Re-scores the whole radar now.' },
      {
        name: 'Phase-out / Last-buy / Discontinued / End of support',
        text: 'How many components are at each stage.',
      },
      {
        name: 'High risk / Migration value',
        text: 'Components with a high score, and the estimated value of replacing them.',
      },
      {
        name: 'At risk / Announced / Dismissed',
        text: 'Which rows to show: current, dated ahead, or dismissed.',
      },
      { name: 'Search the radar', text: 'Finds rows by part, machine, account or site.' },
      {
        name: 'Make / Series / Stage / Risk / City / Owner',
        text: 'Filters. Click Apply, or Clear to reset.',
      },
      {
        name: 'AMC customers only / Not yet notified',
        text: 'Narrow to AMC customers, or rows no notice has gone for.',
      },
      {
        name: 'One enquiry per site / account',
        text: 'How ticked rows are grouped into migration enquiries.',
      },
      {
        name: 'Open migration enquiry',
        text: 'Opens enquiries with draft quotations for the replacements. Check, price and issue each.',
      },
      {
        name: 'Send the notice by / Send notice',
        text: 'Tells the customers of ticked rows on WhatsApp or by email.',
      },
      {
        name: 'Reason for dismissing / Dismiss',
        text: 'Removes ticked rows from the radar with a reason.',
      },
      { name: 'Put back on the radar', text: 'Returns dismissed rows.' },
      { name: 'Give to / Assign', text: 'Makes a colleague the owner of the ticked rows.' },
      {
        name: 'Account and site groups',
        text: 'Rows grouped by account and site with the highest score.',
      },
      {
        name: 'Machine / Component / Make · series / Qty',
        text: 'Where the part is and how many.',
      },
      { name: 'Stage / Last buy', text: 'Its phase-out stage and date, and the last-buy date.' },
      { name: 'Risk', text: 'Score out of 100 and its band.' },
      {
        name: 'Replacement / Migration',
        text: 'What replaces it and the estimated value of the change.',
      },
      {
        name: 'Last service / Owner',
        text: 'When the machine was last serviced and who owns the row.',
      },
      { name: 'Show more', text: 'Loads more rows.' },
    ],
  },
  'obsolescence/settings': {
    benefits: [
      'Tune how risk is scored to how your customers work: the stage, the machine’s age and criticality, stock and AMC.',
      'Customers hear about a phase-out on WhatsApp, with Send me a quote and Call me buttons, before a breakdown.',
    ],
    steps: [
      'Change the points or the band limits and save: the whole radar is re-scored.',
      'Choose the approved WhatsApp template for the notice (body values: name, parts, machines, site, last-buy date).',
      'Set the follow-up, and switch automatic sending on only if notices should go without anyone pressing Send.',
    ],
    tips: [
      'A contact gets at most one notice in 30 days, and none after opting out.',
      'Send me a quote opens the migration enquiry with a draft quotation; Call me gives the owner a call task.',
      'If Meta files the template as Marketing, only contacts with marketing consent receive it.',
    ],
    fields: [
      { name: 'Radar', text: 'Returns to the obsolescence radar.' },
      { name: 'Save', text: 'Saves and re-scores the whole radar.' },
      { name: 'Risk points', text: 'Points each factor adds to the score, capped at 100.' },
      { name: 'Last-buy window, months', text: 'How close a last-buy date must be to count.' },
      { name: 'A machine is old after, years', text: 'Age at which a machine adds age points.' },
      { name: 'High from / Medium from', text: 'Scores where the High and Medium bands start.' },
      { name: 'Approved WhatsApp template', text: 'The template used for the customer notice.' },
      {
        name: 'Send notices by themselves',
        text: 'Sends notices after the nightly scan for rows not yet notified.',
      },
      {
        name: 'Follow up after, days / At most, follow-ups',
        text: 'When and how often to follow up. 0 means none.',
      },
      {
        name: 'Follow-up template',
        text: 'Template for follow-ups; blank sends the notice again.',
      },
    ],
  },
  'documents/lifecycle': {
    benefits: [
      'One notice from a maker (S7-300 phased out) flags every installed component in that series at once.',
      'The preview shows how many components and sites a maker’s list touches before anything is saved.',
    ],
    steps: [
      'Download the CSV template and fill it from the maker’s phase-out list, or add a rule by hand.',
      'Import it, check the preview, then save.',
      'Give each rule its replacement: a part from your catalogue, or a successor series.',
    ],
    tips: [
      'A rule on a part number beats the rule on its series: mark a part Active to keep it off the radar.',
      'Rules marked “No current replacement” point at a part that is itself phased out, or loop: fix them here.',
    ],
    fields: [
      { name: 'Radar', text: 'Opens the obsolescence radar.' },
      {
        name: 'CSV template / Import maker’s list',
        text: 'Download the template, then import a filled list. A preview shows the components and sites touched before saving.',
      },
      {
        name: 'Import preview',
        text: 'Each row’s part or series, stage, dates, replacement, whether it updates a rule, and components and sites affected. Skipped rows are listed.',
      },
      { name: 'Add a rule', text: 'Adds a lifecycle rule by hand.' },
      { name: 'Make', text: 'The manufacturer, such as Siemens.' },
      { name: 'Applies to', text: 'A whole series or one part number.' },
      { name: 'Series / Part number', text: 'What the rule covers.' },
      { name: 'Stage / From', text: 'The phase-out stage and the date it applies from.' },
      { name: 'Last-buy date', text: 'Optional last date to order the old part.' },
      {
        name: 'Replaced by part / or by series',
        text: 'The replacement: a catalogue part or a successor series.',
      },
      {
        name: 'Fit',
        text: 'How the replacement relates to the old part, as listed on the maker’s notice.',
      },
      {
        name: 'Accessories per replaced unit',
        text: 'Catalogue parts needed with each replacement, such as a connector × 2.',
      },
      { name: 'Note / Maker’s notice', text: 'Your note, and the maker’s notice number or link.' },
      { name: 'Search lifecycle rules', text: 'Finds rules by make, series, part number or note.' },
      { name: 'Any stage / Only rules without a current replacement', text: 'Filters the list.' },
      { name: 'At risk', text: 'Installed components the rule puts on the radar.' },
      { name: 'Edit / Delete', text: 'Changes or removes the rule; the radar is re-scored.' },
    ],
  },
};
