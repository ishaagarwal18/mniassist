import type { HelpTopic } from '../help-topics';

/** Help topics with field details for the settings screens. Merged over the base topics in help-topics.ts. */
export const SETTINGS_TOPICS: Readonly<Record<string, HelpTopic>> = {
  settings: {
    benefits: [
      'Single sign-on, so your team uses their company login.',
      'See and end active sessions to keep the workspace secure.',
      'Search and open every other workspace settings screen from one place.',
    ],
    steps: [
      'To set up single sign-on, click Set up SSO and enter the provider’s details and email domains.',
      'Choose the role new users get, then Save & enable (or Save without enabling to test first).',
      'Under Devices, use Sign out everywhere else if a device is lost.',
      'Use All Settings to search for a setting and open it.',
    ],
    tips: ['Password length, lockout and expiry rules are under Configure sign-in rules.'],
    fields: [
      {
        name: 'SSO',
        text: 'Shows whether single sign-on is Enabled, Configured (off) or Not set up. Click it to open the SSO settings.',
      },
      {
        name: 'Devices',
        text: 'How many devices are signed in to your account. Click it to see and end them.',
      },
      {
        name: 'All Settings',
        text: 'Every settings section you have permission to open, grouped by category.',
      },
      {
        name: 'Search all settings',
        text: 'Type a word such as SSO, GST or members to narrow the list of settings.',
      },
      {
        name: 'Category filter',
        text: 'Shows only the settings in one category, with a count for each.',
      },
      {
        name: 'Quick view / Manage / Open',
        text: 'Quick view shows the setting on this page; Open or Manage takes you to its own screen.',
      },
      {
        name: 'Reset filter',
        text: 'Clears the search and category so every setting shows again.',
      },
      {
        name: 'Provider · Issuer · Client ID · Redirect URI',
        text: 'The SSO set-up as saved. Without a client ID, people cannot use Sign in with SSO yet.',
      },
      {
        name: 'Display name',
        text: 'The name of your identity provider, shown on the sign-in button, such as “Acme SSO”.',
      },
      {
        name: 'Issuer URL',
        text: 'The address of your identity provider (Okta, Microsoft Entra ID, Google Workspace).',
      },
      {
        name: 'Client ID',
        text: 'The application ID your identity provider gave MNI Assist. Register MNI Assist there as a single-page app with the redirect URI shown.',
      },
      {
        name: 'Authorisation endpoint / Metadata URL',
        text: 'Optional. Only needed if your provider does not publish them at the usual address.',
      },
      {
        name: 'Email domains',
        text: 'Comma-separated domains your provider owns. People signing in with these emails are sent to your provider.',
      },
      {
        name: 'New users get the role',
        text: 'The role given to someone signing in through SSO for the first time: Agent, Analyst, Manager or Administrator.',
      },
      {
        name: 'Hide password sign-in for these domains',
        text: 'Asks the sign-in screen to hide the password box for these domains, so people use SSO.',
      },
      {
        name: 'Save & enable / Save without enabling',
        text: 'Saves the set-up and turns SSO on, or saves it switched off so you can check it first.',
      },
      { name: 'Turn off', text: 'Switches SSO off. People sign in with their passwords again.' },
      {
        name: 'Sign out',
        text: 'Ends the session on that device. It must sign in again to carry on.',
      },
      {
        name: 'Sign out everywhere else',
        text: 'Ends every session on your account except this device.',
      },
      {
        name: 'View sign-in audit history',
        text: 'Opens the audit log with sign-ins, locations and the apps used.',
      },
    ],
  },
  'settings/profile': {
    benefits: [
      'Keep your name and contact details current for your team.',
      'Change your password at any time.',
      'Nothing here is visible to other workspaces.',
    ],
    steps: [
      'Update your first name, last name, email and phone, then click Save details.',
      'To change your password, enter the current one, then the new one twice, and click Change password.',
    ],
    tips: [
      'Changing your password signs you out on every device, this one included.',
      'If your organisation’s identity provider manages your account, some fields are read-only.',
    ],
    fields: [
      { name: 'Username', text: 'The name you sign in with.' },
      {
        name: 'First name / Last name',
        text: 'How your name shows to your team and on messages you send.',
      },
      { name: 'Email', text: 'Your email address, used for sign-in, invitations and reminders.' },
      {
        name: 'Phone',
        text: 'Optional. You can also sign in with it, and reminders reach you on it by WhatsApp or SMS.',
      },
      { name: 'Save details', text: 'Saves your name, email and phone.' },
      { name: 'Current password', text: 'Your password now, to prove it is you.' },
      {
        name: 'New password / Confirm new password',
        text: 'The new password, typed twice. It must meet the workspace’s password rules.',
      },
      {
        name: 'Change password',
        text: 'Sets the new password and signs you out everywhere. Sign in again with it.',
      },
      {
        name: 'Light / dark',
        text: 'Chooses light or dark for this browser only. Pages your customers open always stay light.',
      },
    ],
  },
  'settings/members': {
    benefits: [
      'Invite teammates in a few clicks.',
      'Deactivate leavers without losing their conversations.',
      'See who is active and who has not yet accepted.',
    ],
    steps: [
      'Click Invite someone and enter their email and role.',
      'Use Resend or Revoke for invites that have not been accepted.',
      'Click Deactivate when someone leaves. You will choose who inherits their open conversations.',
    ],
    tips: [
      'If the invite email does not arrive, copy the link shown after sending and share it directly.',
    ],
    fields: [
      { name: 'Invite someone', text: 'Opens the form to invite a new member by email.' },
      { name: 'Email', text: 'The address the one-time invite link is sent to.' },
      {
        name: 'Role',
        text: 'The role they get when they accept, which sets what they can see and do.',
      },
      { name: 'Note', text: 'Optional message shown in the invite email.' },
      { name: 'Link valid for', text: 'How many days the invite link works before it expires.' },
      {
        name: 'Send invite',
        text: 'Emails the invite. It shows under Outstanding invitations until accepted.',
      },
      {
        name: 'Person · Roles · Teams',
        text: 'Each member, their roles and the teams they belong to.',
      },
      { name: '2-step', text: 'Whether the member has two-step verification switched on.' },
      { name: 'Open', text: 'How many open conversations are assigned to them.' },
      {
        name: 'Reset 2-step verification',
        text: 'Turns off their two-step verification so they can set it up again, for example after losing a phone.',
      },
      {
        name: 'Active devices & sessions',
        text: 'Shows the devices they are signed in on, with Sign out for each and Sign out everywhere.',
      },
      {
        name: 'Deactivate member',
        text: 'Stops them signing in. If they have open conversations you choose who inherits them first.',
      },
      {
        name: 'Deactivated members',
        text: 'People who were deactivated, their last roles and how many sessions were ended. Reactivate member lets them back in.',
      },
      {
        name: 'Outstanding invitations',
        text: 'Invites not yet accepted, with role, team, sent date and expiry.',
      },
      {
        name: 'Resend / Revoke invitation',
        text: 'Sends the invite again, or cancels it so the link stops working.',
      },
      {
        name: 'Revoked and expired invitations',
        text: 'Invites that were cancelled or ran out, kept for reference.',
      },
    ],
  },
  'settings/labels': {
    benefits: [
      'Sort the inbox by what a conversation is about: hot lead, warranty, spares.',
      'Filter the inbox by a label to work through one kind of chat.',
    ],
    steps: [
      'Give the label a name and pick a colour, then click Add label.',
      'In the inbox, open a conversation and add the label from its header.',
    ],
    tips: ['Adding, renaming or deleting labels needs the Manage labels permission.'],
    fields: [
      { name: 'Name', text: 'What the label says, such as “Hot lead”.' },
      { name: 'Colour', text: 'The colour of the label in the inbox.' },
      { name: 'Add label / Save label', text: 'Creates the label, or saves your changes to it.' },
      { name: 'Conversation(s)', text: 'How many conversations carry this label.' },
      { name: 'Edit', text: 'Loads the label into the form to rename it or change its colour.' },
      {
        name: 'Delete',
        text: 'Removes the label from the list and from conversations that carry it.',
      },
    ],
  },
  'settings/pick-lists': {
    benefits: [
      'The drop-down lists on your forms (units, reasons, GST rates, payment terms, project sectors) are your own.',
      'Fixed options such as ticket statuses and lead sources can be called what your team calls them.',
      'Records that already use an option keep it when you hide or remove it.',
    ],
    steps: [
      'Pick a list on the left.',
      'Rename, reorder, add or hide options; for statuses and other fixed options, change the names only.',
      'Click Save. Reset to defaults brings back the standard list.',
    ],
    tips: [
      'Changing lists needs the “Edit drop-down lists” permission; without it you can only see them.',
    ],
    fields: [
      {
        name: 'List',
        text: 'Each drop-down list, grouped by area. “Changed” marks lists that differ from the standard one.',
      },
      {
        name: 'Editable list / Names only',
        text: 'An editable list can have options added and removed; a names-only list is fixed by the app, so you can only rename its options.',
      },
      { name: '↑ / ↓', text: 'Moves an option up or down in the drop-down.' },
      { name: 'Name', text: 'What the option is called on your forms.' },
      {
        name: 'Shown',
        text: 'Untick to hide the option from new records. Records that already use it keep it.',
      },
      { name: 'Remove', text: 'Takes the option off the list.' },
      { name: 'Add an option', text: 'Adds a new option at the end of the list.' },
      { name: 'Reset to defaults', text: 'Brings back the standard options for this list.' },
      { name: 'Save', text: 'Saves the list for everyone in the workspace.' },
    ],
  },
  'settings/teams': {
    benefits: [
      'Agents who share a desk (a language, a product line) share its conversations.',
      'A WhatsApp call menu option rings one team.',
      'New chats are shared out in turn, to the least busy, or picked by hand.',
    ],
    steps: [
      'Click New team and give it a name, such as "Hindi desk".',
      'Tick the members, and optionally a lead and the WhatsApp numbers it handles.',
      'Choose it as the team an option rings under Calls → WhatsApp → Call menu.',
    ],
    tips: ['Invite agents to the workspace before adding them to teams.'],
    fields: [
      { name: 'Team', text: 'The team name. “Inactive” shows when it is switched off.' },
      { name: 'Description', text: 'What the team handles, such as warranty enquiries.' },
      { name: 'Strategy', text: 'How new conversations are shared among the members.' },
      { name: 'Lead', text: 'The team lead, if one is set.' },
      { name: 'Members', text: 'How many agents are in the team.' },
      { name: 'Open Chats', text: 'How many open conversations the team has now.' },
      { name: 'Edit / Delete', text: 'Changes the team, or removes it.' },
      { name: 'Name', text: 'The team’s name, such as “Hindi desk”.' },
      { name: 'What this team handles', text: 'Optional description shown in the list.' },
      {
        name: 'How conversations are shared',
        text: 'Choose in turn, to the least busy member, or picked by hand.',
      },
      { name: 'Members (ticks)', text: 'The agents in the team. They share its conversations.' },
      { name: 'Team lead', text: 'Optional lead for the team, or No single lead.' },
      {
        name: 'Numbers routed to this team',
        text: 'WhatsApp numbers whose chats go to this team.',
      },
      { name: 'Create team / Save team', text: 'Saves the team.' },
    ],
  },
  'settings/document-templates': {
    benefits: [
      'Quotations, sales orders and invoices can each have the look you like.',
      'Modern uses your brand colour and logo; Compact fits more rows to a page.',
      'Any single document can still be downloaded in another look.',
    ],
    steps: [
      'Open "See a sample" on a look to view a real PDF with your details.',
      'Choose a look for each kind of document.',
      'Click Save. New PDFs use your choice.',
    ],
    tips: [
      'A quotation already sent to a customer keeps the look it was sent in.',
      'The brand colour and logo come from Settings → Branding.',
    ],
    fields: [
      {
        name: 'Classic',
        text: 'The plain look: black rules, light table lines. Prints well in black and white.',
      },
      {
        name: 'Modern',
        text: 'A header band in your brand colour with your logo, a filled table header and a highlighted total.',
      },
      { name: 'Compact', text: 'Smaller type and tighter spacing for long documents.' },
    ],
  },
  'settings/billing-documents': {
    benefits: [
      'Your bank account prints under the totals, so customers know where to pay.',
      'Your terms and conditions print on every quotation, proforma invoice and invoice.',
      'Add SWIFT and IBAN so customers abroad can pay you.',
    ],
    steps: [
      'Fill in your bank details.',
      'Write the terms for quotations, proforma invoices and invoices.',
      'Click Save. New documents start with these; you can change them on each document.',
    ],
    tips: [
      'Changing these does not change documents you already made.',
      'A credit or debit note prints neither the bank details nor the terms.',
    ],
    fields: [
      { name: 'Account number, IFSC', text: 'For payments within India.' },
      { name: 'SWIFT / BIC, IBAN', text: 'For payments from abroad.' },
    ],
  },
  'settings/currencies': {
    benefits: [
      'Quote and invoice in more than one currency.',
      'Totals and reports are shown in your base currency.',
      'Each document keeps the currency it was made in.',
    ],
    steps: [
      'Choose the base currency you report in.',
      'Tick the other currencies you work in.',
      'Enter what one unit of each is worth in the base currency, then click Save.',
    ],
    tips: [
      'Changing the base currency clears the saved rates, because they are all measured against it.',
      'A currency without a rate cannot be added into totals.',
    ],
    fields: [
      { name: 'Base currency', text: 'The currency totals and reports are shown in.' },
      {
        name: 'Rates',
        text: 'How many units of the base currency one unit of the other currency is worth, like 83.25.',
      },
    ],
  },
  'settings/business-profile': {
    benefits: [
      'Quotations and invoices show who they are from: legal name, address and GSTIN.',
      'The GSTIN state decides CGST + SGST or IGST on each sale.',
      'Completing it ticks "Complete your business profile" on Get started.',
    ],
    steps: [
      'Enter the legal name exactly as on your GST registration.',
      'Type your GSTIN; the state and PAN fill themselves in.',
      'Add the registered address and click Save.',
    ],
    tips: ['Only someone who manages the workspace can change these details.'],
    fields: [
      { name: 'Legal name', text: 'Required. Your company name as on your GST registration.' },
      { name: 'Trade name', text: 'Optional. The name customers know you by, if different.' },
      {
        name: 'GSTIN',
        text: 'Your GST number. Its state decides CGST + SGST or IGST. Leave blank if you are not registered.',
      },
      { name: 'PAN', text: 'Filled in from the GSTIN when you enter one.' },
      {
        name: 'Address line 1 / 2 · City · State · PIN code',
        text: 'Your registered address, printed on your documents.',
      },
      { name: 'Phone / Email', text: 'The contact details printed on quotations and invoices.' },
      {
        name: 'How it prints',
        text: 'A preview of the “From” block as it appears on your documents.',
      },
      { name: 'Save', text: 'Saves the profile for every document from now on.' },
    ],
  },
  'settings/branding': {
    benefits: [
      'MNI Assist looks like your own product to your team.',
      'Your logo and colours apply for everyone in the workspace.',
      'Return to the default look at any time.',
    ],
    steps: [
      'Click Upload logo.',
      'Pick two accent colours and click Save colours.',
      'Use Remove logo or Reset to default to undo.',
    ],
    tips: ['Changing branding needs the Manage branding permission.'],
    fields: [
      {
        name: 'Upload logo',
        text: 'Adds your logo to the sidebar. PNG, JPEG, WebP or SVG, 512 KB or smaller.',
      },
      { name: 'Remove logo', text: 'Takes the logo off and goes back to the brand mark.' },
      {
        name: 'Primary colour',
        text: 'The colour of the sidebar’s brand mark when no logo is set.',
      },
      { name: 'Accent colour', text: 'The colour that marks the active item in the sidebar.' },
      { name: 'Reset to default', text: 'Puts back the standard colours.' },
      { name: 'Save colours', text: 'Saves the colours for everyone in the workspace.' },
    ],
  },
  'admin/tenants': {
    benefits: [
      'See and manage every customer workspace on this installation.',
      'Create a workspace for a customer who cannot sign up themselves.',
      'Suspend a workspace, change its plan or its features from one place.',
    ],
    steps: [
      'Click New workspace to create one. Most customers should sign up for their own.',
      'Use Manage workspace to see its plan, enter it, or suspend it.',
      'Use Features, Rename or Delete to manage existing workspaces.',
    ],
    fields: [
      { name: 'Name', text: 'The workspace name.' },
      {
        name: 'Manage workspace',
        text: 'Shows its status, members and plan. From here you can enter it, suspend or reactivate it, and change its plan or billing.',
      },
      {
        name: 'Suspend workspace',
        text: 'Stops everyone in the workspace signing in or using the API at once. Nothing is deleted, and the reason is kept.',
      },
      {
        name: 'Plan',
        text: 'The plan, billing cycle, period end, monthly fee and agent seats for the workspace, including custom plans.',
      },
      {
        name: 'Features',
        text: 'Turns individual features on or off for this workspace. Reset to default goes back to its plan.',
      },
      { name: 'Rename workspace', text: 'Changes the workspace name.' },
      { name: 'Delete workspace', text: 'Removes the workspace.' },
      {
        name: 'Workspace name',
        text: 'The name of the new workspace. “Signs in as” shows the short name made from it.',
      },
      {
        name: 'Admin email / Admin password',
        text: 'The first administrator of the new workspace and their password.',
      },
    ],
  },
  'admin/users': {
    benefits: [
      'Manage every login on this MNI Assist installation.',
      'Fix access problems for any workspace.',
    ],
    steps: [
      'Click New user, or Edit an existing one.',
      'Assign roles to control what they can do.',
      'To invite someone to a single workspace, use Members & invites instead.',
    ],
    fields: [
      { name: 'User', text: 'Display name and username.' },
      { name: 'Email & Contact', text: 'Their email and phone number.' },
      { name: 'Roles', text: 'The roles they hold.' },
      { name: 'Status', text: 'Active, or Inactive if they cannot sign in.' },
      { name: 'Edit user', text: 'Changes their details and roles.' },
      { name: 'Permissions', text: 'Grants permissions to this one user, on top of their roles.' },
      {
        name: 'Security',
        text: 'Shows whether they are locked out, email confirmed and 2-step on. Lock, Unlock, or set a password; setting one signs them out of every device.',
      },
      { name: 'Delete user', text: 'Removes the login.' },
      {
        name: 'Username · First name · Last name · Email',
        text: 'The user’s sign-in name and details.',
      },
      { name: 'Phone', text: 'They can sign in with it. Each user needs their own number.' },
      { name: 'Password', text: 'Their password, for a new user.' },
      {
        name: 'Lockout enabled',
        text: 'When on, the account locks after too many wrong passwords.',
      },
      { name: 'Roles (ticks)', text: 'The roles to give them.' },
    ],
  },
  'admin/roles': {
    benefits: [
      'Give each person exactly the access their job needs.',
      'Changes apply immediately to everyone holding the role.',
    ],
    steps: [
      'Click New role, or expand an existing one.',
      'Tick the permissions the role should have.',
      'Click Save all changes, then assign the role to users.',
    ],
    fields: [
      {
        name: 'Role / Permission',
        text: 'Each role, expanding into permission groups and the permissions inside them.',
      },
      { name: 'system', text: 'A built-in role. Custom roles are your workspace’s own.' },
      { name: 'Default', text: 'New users get this role automatically.' },
      { name: 'Public', text: 'The role can be chosen when assigning roles.' },
      {
        name: 'What it allows',
        text: 'A plain description of what the permission lets someone do.',
      },
      { name: 'Granted', text: 'How many permissions the role has, or how many in a group.' },
      {
        name: 'Permission tick',
        text: 'Ticks or unticks the permission for the role. Ticking a group ticks everything in it.',
      },
      {
        name: 'Save all changes',
        text: 'Saves every role you changed. Everyone holding them is affected at once.',
      },
      { name: 'Name', text: 'The role name in the New role dialog.' },
      { name: 'Assign to new users by default', text: 'Makes it a default role.' },
      { name: 'Visible when assigning roles', text: 'Makes it a public role.' },
    ],
  },
  'settings/security-policy': {
    benefits: [
      'Stronger passwords and fewer guessed accounts across the workspace.',
      'Lock accounts after repeated wrong passwords, automatically.',
    ],
    steps: [
      'Set the minimum length and which kinds of characters a password needs.',
      'Choose how many wrong attempts lock an account, and for how long.',
      'Optionally ask for a new password every so many days.',
      'Turn on email confirmation once your team has confirmed their addresses.',
    ],
    tips: [
      'New rules apply to the next password set or sign-in; existing passwords keep working.',
      'An administrator can unlock someone early from Users → Security.',
    ],
    fields: [
      { name: 'Minimum length', text: 'The fewest characters a password can have.' },
      {
        name: 'Different characters, at least',
        text: 'How many distinct characters the password must contain.',
      },
      {
        name: 'Character types',
        text: 'Whether a password needs capitals, small letters, digits or symbols.',
      },
      {
        name: 'Ask for a new password every … days',
        text: 'Makes people change their password after this many days.',
      },
      { name: 'Example', text: 'A sample password that passes the rules as set.' },
      {
        name: 'Lock an account after too many wrong passwords',
        text: 'Turns automatic lockout on.',
      },
      {
        name: 'Wrong attempts before locking',
        text: 'How many wrong passwords in a row lock the account. Wrong two-step codes count too.',
      },
      { name: 'Locked for (minutes)', text: 'How long a locked account stays locked.' },
      {
        name: 'Only let people sign in once their email address is confirmed',
        text: 'People who have not confirmed cannot sign in; the sign-in screen offers them a confirmation link. The count shows who would be affected.',
      },
      {
        name: 'Allowed network addresses',
        text: 'Limits the whole workspace to these addresses, such as your office or VPN: one per line, a single address (203.0.113.7) or a range (203.0.113.0/24). Empty means anywhere. Add it fills in the address you are using now; you cannot save a list that leaves it out. If people get locked out, the platform team can turn the limit off.',
      },
      { name: 'Save', text: 'Saves the rules for the whole workspace.' },
    ],
  },
  'settings/email-templates': {
    benefits: [
      'Invitations, password resets and quotation emails in your own words.',
      'See exactly how each email will look before you save it.',
    ],
    steps: [
      'Pick an email on the left.',
      'Edit the subject and body. Click a variable to insert it where the cursor is.',
      'Watch the preview, which fills in sample values, then Save.',
      'Restore default puts the original wording back at any time.',
    ],
    tips: [
      'Keep | html.escape on names and anything else a person typed.',
      'The layout is the frame every email sits in; {{ content }} is where each email goes.',
    ],
    fields: [
      {
        name: 'Email list',
        text: 'Every email the platform sends. Custom, Customised or Platform wording shows where its text comes from.',
      },
      { name: 'Subject', text: 'The email’s subject line.' },
      {
        name: 'Body (HTML) / Layout (HTML)',
        text: 'The email’s content, or the frame all emails sit in.',
      },
      {
        name: 'Variables',
        text: 'Values filled in when the email is sent. Click one to insert it at the cursor.',
      },
      { name: 'Save / Discard changes', text: 'Saves your wording, or throws away unsaved edits.' },
      { name: 'Restore default', text: 'Puts the original wording back.' },
      { name: 'Delete template', text: 'Removes a template you created.' },
      {
        name: 'Email preview',
        text: 'The email with sample values. Links in the preview do not open.',
      },
      {
        name: 'New template',
        text: 'Creates a template of your own with a unique key, display name, description, subject and body.',
      },
    ],
  },
  'admin/audit-logs': {
    benefits: [
      'See who changed what, and when, across the workspace.',
      'Find the request behind an error a teammate reports.',
    ],
    steps: [
      'Pick a time window at the top.',
      'On Requests, filter by user, URL, method or status, or tick Errors only, then Apply.',
      'Click a row to see the call, its result, any error and what it changed.',
      'On Changes, open an entry and choose Full history to see every change to that record.',
    ],
    tips: [
      'Passwords, API keys and other credentials are masked.',
      'Field-level history is kept for users, roles and workspaces.',
    ],
    fields: [
      { name: 'Time window', text: 'The period the lists cover.' },
      { name: 'Refresh', text: 'Loads the latest entries.' },
      {
        name: 'Export to Excel',
        text: 'Downloads the matching requests, with the changes they made, as a workbook.',
      },
      { name: 'User · URL contains · Method · Status', text: 'Filters for the Requests tab.' },
      { name: 'Slower than (ms)', text: 'Shows only requests that took longer than this.' },
      { name: 'Errors only', text: 'Shows only requests that failed.' },
      { name: 'Apply / Clear', text: 'Applies the filters, or clears them.' },
      {
        name: 'Time · User · Request · Result · Took · IP address',
        text: 'Each request: when, who (and the support engineer if made via support), the call, its status, how long it took and where from.',
      },
      {
        name: 'Request detail',
        text: 'When, who, from where, browser, correlation id, any error, the calls made and the changes.',
      },
      {
        name: 'Changes tab',
        text: 'Field-by-field changes to users, roles and workspaces, filtered by entity type, entity ID and Created, Updated or Deleted.',
      },
      {
        name: 'Full history',
        text: 'Every recorded change to that record, oldest first, with the value before and after.',
      },
      {
        name: 'Sign-ins and security changes',
        text: 'Sign-ins, failed sign-ins and security changes, with the browser used. Filter by What happened.',
      },
      { name: 'Previous / Next', text: 'Moves between pages of results.' },
    ],
  },
  'settings/reports': {
    benefits: [
      'Key numbers arrive by themselves, daily, weekly or monthly.',
      'Managers stay informed without logging in.',
      'Choose from campaign, pipeline, agent and executive reports.',
    ],
    steps: [
      'Click New report and choose the report type.',
      'Pick how often it goes out (Daily, Weekly or Monthly), the hour and who receives it.',
      'Click Preview or Send now to check it looks right.',
    ],
    tips: [
      'A daily report covers yesterday, a weekly one the seven days before, a monthly one the month before.',
      'WhatsApp delivery needs the report_ready template approved, unless the number messaged you in the last 24 hours.',
    ],
    fields: [
      {
        name: 'Report card',
        text: 'The report type, how often and when it goes out, how it is delivered, and when it last and next runs. Paused shows when it is off.',
      },
      { name: 'Preview', text: 'Shows the report as it would be sent now.' },
      { name: 'Send now', text: 'Sends the report straight away to its recipients.' },
      { name: 'Edit / Delete', text: 'Changes the schedule, or removes it.' },
      { name: 'Name', text: 'What the report is called.' },
      { name: 'Report', text: 'Which report to send.' },
      { name: 'Cadence', text: 'Daily, Weekly or Monthly.' },
      { name: 'Send at (hour, IST)', text: 'The hour it goes out, India time.' },
      {
        name: 'Deliver by',
        text: 'Email (to the workspace admins, with a PDF), in-app notification, WhatsApp digest, or any mix.',
      },
      {
        name: 'Extra email recipients',
        text: 'Comma-separated addresses that also get the email.',
      },
      {
        name: 'WhatsApp number',
        text: 'The number the digest goes to, with country code and no +.',
      },
      { name: 'Active', text: 'Untick to pause the report without deleting it.' },
    ],
  },
  'settings/integrations': {
    benefits: [
      'Send MNI Assist events to your other systems automatically.',
      'Keep your CRM, Tally or SAP in step without retyping.',
      'A delivery log shows exactly what was sent and what failed.',
    ],
    steps: [
      'Click Add endpoint, enter the URL and choose which events to send.',
      'Click Send test to check the other system receives it.',
      'Set up CRM sync on the CRM sync tab, and Tally or SAP on the ERP tab.',
      'If an endpoint is disabled after repeated failures, fix it and click Re-enable.',
    ],
    tips: [
      'Use Rotate secret if a signing secret may have leaked.',
      'An endpoint that fails 20 times in a row switches itself off, and events are not queued while it is off.',
    ],
    fields: [
      {
        name: 'Webhooks tab',
        text: 'Your outbound endpoints, their status and recent deliveries.',
      },
      { name: 'Live / Disabled', text: 'Whether the endpoint is receiving events.' },
      { name: 'Send test', text: 'Sends a test event to the endpoint.' },
      { name: 'Re-enable', text: 'Switches an endpoint back on after it turned itself off.' },
      {
        name: 'Last success · Last failure · Consecutive failures',
        text: 'How the endpoint has been doing.',
      },
      {
        name: 'Signing',
        text: 'Each request is signed with HMAC-SHA256 using the endpoint’s secret, so your system can check it came from MNI Assist.',
      },
      {
        name: 'Rotate secret',
        text: 'Makes a new signing secret. It is shown once, so copy it then; the old one stops working.',
      },
      {
        name: 'Recent deliveries',
        text: 'Each event sent, its state, attempts, status and time. Retry sends a failed one again.',
      },
      {
        name: 'Endpoint URL · Description · Events',
        text: 'Where events go, a note, and which events to send.',
      },
      {
        name: 'CRM sync tab',
        text: 'Connect Zoho CRM, HubSpot or Salesforce. Enquiries and quotations go across as deals, with their contacts; stage and value changes come back.',
      },
      {
        name: 'Salesforce sandbox org',
        text: 'Signs in at test.salesforce.com instead of the live login.',
      },
      { name: 'Resync open enquiries', text: 'Pushes all open enquiries to the CRM again.' },
      {
        name: 'Field mapping & currency',
        text: 'Which CRM fields deals and contacts fill, the currency label, timeline logging and company account sync.',
      },
      { name: 'Reconnect', text: 'Signs in to the CRM again, for example to grant new access.' },
      {
        name: 'ERP (Tally / SAP) tab',
        text: 'Connect Tally or SAP Business One. Accounts go in as customers and won quotations as sales orders; invoices, balances and stock come back every six hours.',
      },
      { name: 'Sync now', text: 'Runs the ERP sync straight away.' },
      {
        name: 'Helpdesk & store tab',
        text: 'Connect Freshdesk, Zendesk or Shopify so AI voice agents can look up a caller’s tickets or orders. Save and test checks the connection.',
      },
      {
        name: 'API keys tab',
        text: 'Keys your own systems use to call the API. A key is shown once when made; Revoke stops it working.',
      },
    ],
  },
  'settings/ai-assistant': {
    benefits: [
      'Answer common questions instantly, day or night.',
      'Answers come from your own knowledge base.',
      'Hands over to a person whenever it is not sure.',
    ],
    steps: [
      'Click Add article for each topic customers ask about: products, service, delivery.',
      'Test it with Try a question until the answers are right.',
      'Choose the channels it should answer on, then switch it on.',
    ],
    tips: [
      'Library sync reads only Public documents, never ones restricted to dealers or named accounts.',
      'It hands off without asking the model when a customer asks for a person, complains, sends a photo or location, or a colleague has picked up the chat.',
    ],
    fields: [
      {
        name: 'Reply to customers’ messages automatically',
        text: 'Switches the assistant on. It answers only inside the 24-hour service window.',
      },
      {
        name: 'Answer on',
        text: 'The channels it answers on. Not SMS, which needs DLT-registered templates.',
      },
      {
        name: 'Confidence threshold',
        text: 'How well a passage must match before it answers. Higher is safer; lower answers more and is more often wrong.',
      },
      {
        name: 'Replies per conversation before handing off',
        text: 'The most replies it sends in one conversation before passing it to a person.',
      },
      {
        name: 'Tone and style',
        text: 'Optional guidance on tone. It cannot make the assistant answer from outside your knowledge base.',
      },
      {
        name: 'Message sent when it hands off',
        text: 'What the customer is told when a person takes over.',
      },
      { name: 'Save settings', text: 'Saves the settings above.' },
      {
        name: 'Try a question',
        text: 'Runs the same search and model on a question and shows whether it would answer, with the passages used. Nothing is sent.',
      },
      {
        name: 'Sync from Library',
        text: 'Brings Public documents from your Library into the knowledge base.',
      },
      {
        name: 'Re-index',
        text: 'Makes articles searchable again, for example after the search model changes.',
      },
      {
        name: 'Knowledge articles',
        text: 'Each article with its source, passages, whether it is indexed and in use.',
      },
      {
        name: 'Title / Text',
        text: 'The article’s topic and wording. One topic per article works best.',
      },
      {
        name: 'The assistant may answer from this article',
        text: 'Untick to keep the article but stop it being used.',
      },
      {
        name: 'Recent decisions',
        text: 'What it did with recent messages: the outcome, the question, its answer or why not, and the score.',
      },
    ],
  },
  'settings/tasks-meetings': {
    benefits: [
      'Task and meeting reminders, and shared tasks and meetings, reach people on WhatsApp and SMS as well as email.',
      'One place to see whether the WhatsApp templates are approved.',
    ],
    steps: [
      'Add task_reminder and meeting_reminder from Templates › Industrial library and submit them to Meta.',
      'Put each colleague’s mobile number on their user profile.',
      'For SMS, register a reminder template with DLT and add it under Channels › SMS, then choose it here and click Save.',
    ],
    fields: [
      {
        name: 'task_reminder / meeting_reminder',
        text: 'Whether each WhatsApp template is approved. Until then, WhatsApp only reaches people who messaged you in the last 24 hours.',
      },
      { name: 'Open templates', text: 'Opens Templates, to add and submit them.' },
      {
        name: 'SMS template for reminders and shares',
        text: 'The DLT-registered template used for SMS. Its variables are filled with the name, the title, when it is due and the link or place. None means no SMS.',
      },
      { name: 'Save', text: 'Saves the SMS template choice.' },
    ],
  },
  'settings/shipping': {
    benefits: [
      'Customers hear on WhatsApp the moment their order is dispatched.',
      'Shiprocket gives courier rates by PIN code and tracks shipments by itself.',
      'Transporters you book directly work without any set-up.',
    ],
    steps: [
      'Choose whether to tell customers on dispatch, and the template to use outside the 24-hour window.',
      'Optionally enter your Shiprocket API user and pickup PIN code.',
      'Dispatch won orders from Re-orders or Sales; delivery status follows on its own.',
    ],
    fields: [
      {
        name: 'Tell the customer on WhatsApp when an order is dispatched',
        text: 'Sends the transporter, docket and tracking link when you dispatch.',
      },
      {
        name: 'Dispatch template',
        text: 'The approved template used outside the 24-hour window. None means customers are told only inside it.',
      },
      {
        name: 'API user email / Password',
        text: 'The API user you created in Shiprocket. The password is kept once saved; leave it blank to keep it.',
      },
      { name: 'Pickup PIN code', text: 'Six digits: where couriers collect from, for rates.' },
      { name: 'Reset / Save', text: 'Undoes unsaved changes, or saves them.' },
    ],
  },
  'settings/email-sending': {
    benefits: [
      'Marketing email goes out under your own sender name.',
      'Use MNI Assist’s relay, or your own mail server.',
      'Customer replies land in your inbox, and every email gets a one-click unsubscribe.',
    ],
    steps: [
      'Set the sender name and address.',
      'Choose MNI Assist’s shared relay, or enter your own SMTP server.',
      'Connect the mailbox replies arrive in, then Send a test email.',
      'Use Pause, Resume or Disconnect when needed.',
    ],
    fields: [
      {
        name: 'From name / From address',
        text: 'Who your marketing email appears to come from. Campaigns cannot send without an address.',
      },
      { name: 'Reply-to', text: 'Optional address replies go to.' },
      {
        name: 'MNI Assist shared relay',
        text: 'Nothing to set up; mail shares a sending reputation with other workspaces.',
      },
      {
        name: 'My own SMTP server',
        text: 'Mail leaves under your own domain and SPF/DKIM, so deliverability and bounces are yours.',
      },
      {
        name: 'SMTP host · Port · Username · Password',
        text: 'Your mail server’s details. The connection is always encrypted; a saved password is kept if you leave it blank.',
      },
      {
        name: 'Show when an email is opened',
        text: 'Adds a tiny image to track opens. A hint, not proof: some programs block or preload images.',
      },
      {
        name: 'Connect Gmail / Connect Microsoft 365',
        text: 'Signs in to the mailbox replies arrive in, so replies from your contacts join their conversation.',
      },
      {
        name: 'IMAP host · Username · Password · Folder',
        text: 'Sets up the replies mailbox by hand. Nothing in it is changed, moved or deleted.',
      },
      {
        name: 'Check now · Pause · Resume · Disconnect',
        text: 'Reads the mailbox now, stops or restarts reading, or removes it.',
      },
      {
        name: 'Send a test email',
        text: 'Sends a test to the address you enter. Save a sender first.',
      },
    ],
  },
  'settings/support-access': {
    benefits: [
      'Let MNI Assist support see the problem without sharing your password.',
      'Access is temporary and every action is logged.',
      'You can end it at any moment.',
    ],
    steps: [
      'Click Grant access, choose how long it lasts and give a reason.',
      'Tell support the access is open.',
      'Click Revoke now as soon as the issue is solved.',
    ],
    tips: ['Leave Allow changes off unless support asked to fix something for you.'],
    fields: [
      {
        name: 'Active grant',
        text: 'Read only or Read and write, the reason, ticket, who granted it and when it expires.',
      },
      { name: 'Revoke now', text: 'Ends access immediately and closes any session in progress.' },
      {
        name: 'Support sessions',
        text: 'Every visit: engineer, start, duration, access, actions and how many changes were made.',
      },
      { name: 'Past grants', text: 'Expired and revoked grants, with the sessions under each.' },
      {
        name: 'Why support needs access',
        text: 'The reason, shown to support and kept with the grant.',
      },
      { name: 'For how long', text: 'When the grant expires on its own.' },
      { name: 'Ticket reference', text: 'Optional support ticket number.' },
      {
        name: 'Who can use it',
        text: 'Any support engineer, or one named engineer to keep everyone else out.',
      },
      { name: 'Allow changes', text: 'Without it, support can look but not change anything.' },
    ],
  },
  'settings/agency': {
    benefits: [
      'An agency can help manage your workspace without your passwords.',
      'Agencies switch between client workspaces easily.',
      'Access is read-only and can be revoked at any time.',
    ],
    steps: [
      'As a client: create an invite code and give it to your agency. Use Revoke to end access.',
      'As an agency: redeem the client’s code, then enter that client’s workspace.',
      'Click End session to return to your own workspace, or Leave to drop the client.',
    ],
    fields: [
      { name: 'Create invite code', text: 'Makes a code for your agency. It is shown only once.' },
      {
        name: 'Agencies with access',
        text: 'Each agency invite and its status. Revoke ends its access.',
      },
      {
        name: 'Agency visits',
        text: 'Every read-only session an agency opened here, newest first.',
      },
      {
        name: 'Redeem a client code',
        text: 'Enter a client’s AG- code to add them to your clients.',
      },
      { name: 'Enter workspace', text: 'Opens a read-only session in that client’s workspace.' },
      { name: 'End session', text: 'Returns you to your own workspace.' },
      { name: 'Leave', text: 'Drops the client from your list.' },
      {
        name: 'Client summary',
        text: 'Open conversations, running campaigns and spend this month for each client.',
      },
    ],
  },
  platform: {
    benefits: [
      'Operational health across every workspace, in one place.',
      'Spot and resolve issues before customers notice.',
    ],
    steps: [
      'Review the metrics and the at-risk queue.',
      'Use Take it to own an issue, and Resolve when it is fixed.',
      'Export data when you need it elsewhere.',
    ],
    tips: ['Tenant figures come from the nightly rollup, so they are as of the last run.'],
    fields: [
      { name: 'Monthly recurring', text: 'Recurring revenue from plans this month.' },
      {
        name: 'Message margin this month',
        text: 'What tenants paid for messages minus what Meta charged.',
      },
      { name: 'Average delivery rate', text: 'Share of messages delivered across tenants.' },
      {
        name: 'Tenants needing attention / To break even / Open DPDP requests',
        text: 'Counts to act on across the platform.',
      },
      {
        name: 'At-risk queue',
        text: 'Tenants flagged by the nightly sweep. The owner is told at the same time; this is the internal ticket.',
      },
      {
        name: 'Take it · Assign to · Resolve',
        text: 'Owns the item, gives it to a colleague, or closes it. Show resolved includes closed ones.',
      },
      {
        name: 'Tenants',
        text: 'Each tenant’s plan, quality, messages and spend in 30 days, wallet, users and last activity.',
      },
      { name: 'Only those needing attention', text: 'Hides tenants with no problems.' },
      {
        name: 'Rate history',
        text: 'What tenants pay per message by category, and when it changed. Old rates are kept.',
      },
      {
        name: 'Schedule a rate',
        text: 'Sets a new rate for a category from a date: what Meta charges and what tenants pay.',
      },
      { name: 'Export', text: 'Downloads the platform figures.' },
    ],
  },
  'platform/support': {
    benefits: [
      'Help a customer using access they granted, with every action recorded.',
      'The customer is told the moment a session starts.',
    ],
    steps: [
      'Find the customer’s grant and click Start.',
      'End the session when the work is done.',
      'Click Sessions to see the history for a workspace.',
    ],
    fields: [
      {
        name: 'Access granted by customers',
        text: 'Each grant: workspace, who granted it, to whom, until when, the reason and ticket.',
      },
      {
        name: 'Start (read only)',
        text: 'Enters the workspace without being able to change anything.',
      },
      {
        name: 'Start with changes',
        text: 'Enters with write access. Only offered when the customer allowed changes.',
      },
      { name: 'End session', text: 'Leaves the customer’s workspace.' },
      {
        name: 'Sessions',
        text: 'Past sessions for the workspace: engineer, start, end, mode, actions and changes.',
      },
    ],
  },
  'platform/feature-flags': {
    benefits: [
      'Try a feature with a few workspaces before everyone.',
      'Switch a feature off quickly if something goes wrong.',
    ],
    steps: [
      'Click New rule and choose the feature and the workspaces it applies to.',
      'Watch how it behaves, then widen the rollout.',
      'Use Edit or Delete to change or remove a rule.',
    ],
    tips: ['A workspace override always wins over a global percentage rollout.'],
    fields: [
      {
        name: 'Total Rules · Fully enabled · Staged rollout · Workspace Overrides',
        text: 'Counts of rules by kind.',
      },
      {
        name: 'Test Workspace Flag / Run Simulator',
        text: 'Shows whether a feature is on for a chosen workspace and why, without affecting anyone.',
      },
      {
        name: 'Filter by feature / Filter rules',
        text: 'Narrows the list to one feature, or to global, override, on, staged or disabled rules.',
      },
      { name: 'Feature', text: 'The feature the rule controls. Click its key to copy it.' },
      {
        name: 'Scope / Target',
        text: 'Global Default for all workspaces, or a Workspace Override for one.',
      },
      { name: 'Rollout & Status', text: 'On for all, a staged percentage, or disabled.' },
      { name: 'Quick Toggle', text: 'Turns the rule on or off straight away.' },
      {
        name: 'Rule Scope',
        text: 'Global Platform Rule, or a rule pinning the feature on or off for one workspace.',
      },
      {
        name: 'Rollout Strategy / Coverage',
        text: 'On for everyone, a staged percentage, or off. The same workspaces always fall in a given percentage.',
      },
      { name: 'Audit Note', text: 'Why the rule exists, kept with it.' },
    ],
  },
  'platform/newsletter': {
    summary:
      'The platform newsletter: write an issue, test it, and send it to everyone who signed up in the website footer and confirmed by email. The Subscribers tab lists who is on it.',
    benefits: [
      'Only people who confirmed by email (double opt-in) are sent it, so the list stays clean and consent is on record.',
      'Every email carries its own unsubscribe link, in the footer and in the mail app’s Unsubscribe button.',
      'Sending runs in the background in batches; a restarted send never mails anyone twice.',
    ],
    steps: [
      'Click New newsletter, write the subject line and the body, and watch the preview.',
      'Click Send a test to send it to yourself only; check it on your phone too.',
      'Click Send to …, then confirm. Progress shows on the list until it is done.',
      'Use the Subscribers tab to search the list, export it as CSV, or erase an address on request.',
    ],
    tips: [
      'Once sending starts an issue can’t be changed or stopped. Send a test first.',
      'Erase is for data-erasure requests. Someone who just wants no more emails unsubscribes, so their opt-out is remembered.',
      'Emails go out through the platform’s mail settings; if tests don’t arrive, check those first.',
    ],
    fields: [
      {
        name: 'Confirmed',
        text: 'Subscribers who clicked the confirmation link. Only they are sent issues.',
      },
      {
        name: 'Waiting to confirm',
        text: 'Signed up but haven’t clicked the emailed link yet. The link works for 7 days.',
      },
      {
        name: 'Unsubscribed',
        text: 'Used an unsubscribe link. Kept so the opt-out is remembered.',
      },
      {
        name: 'Newsletters',
        text: 'Every issue: drafts, one sending (with progress), and sent ones with delivered and failed counts.',
      },
      {
        name: 'Subscribers',
        text: 'The list, with search, a status filter and paging. Notice is the consent wording version they agreed to.',
      },
      {
        name: 'Export CSV',
        text: 'Downloads the whole list with dates and status, for a spreadsheet or another mailing tool.',
      },
      { name: 'Erase', text: 'Deletes the address and its consent record for good.' },
    ],
  },
  'platform/plans': {
    summary:
      'The plans workspaces subscribe to: price, limits, the modules each switches on and the selling points shown on Billing. Public plans appear on every workspace’s Billing page; private ones are assigned by the platform team.',
    benefits: [
      'Change prices, limits and modules without a release.',
      'Offer a new plan to every workspace, or keep it for chosen ones.',
      'Each plan’s card on Billing shows exactly what it includes.',
    ],
    steps: [
      'Click New plan, or Edit on an existing one.',
      'Set the name, monthly fee, members, numbers and contacts.',
      'Tick the modules it switches on and add its selling points, one per line.',
      'Turn on Show on Billing to offer it to every workspace, then click Save plan.',
    ],
    tips: [
      'Editing a plan changes it for every workspace on it straight away.',
      'Archive a plan to stop offering it; workspaces already on it keep it. The four built-in plans cannot be archived.',
      'Assign a private plan from a workspace’s Manage dialog (Platform › Workspaces).',
    ],
    fields: [
      { name: 'Name · Monthly fee', text: 'What workspaces see and pay each month, before GST.' },
      {
        name: 'Members · Connected numbers · Contacts',
        text: 'The plan’s limits. Tick Unlimited for no limit.',
      },
      {
        name: 'Modules it switches on',
        text: 'The parts of the app the plan opens up (Voice, Payments, Finance…). Roles follow them.',
      },
      {
        name: 'Selling points on Billing',
        text: 'Text shown on the plan’s card, such as Priority support. They do not switch anything on.',
      },
      {
        name: 'Recorded as',
        text: 'For a plan you add: the built-in plan invoices and reports file it under.',
      },
      {
        name: 'Order on Billing',
        text: 'Where the plan sits in the comparison; lower comes first.',
      },
      {
        name: 'Show on Billing',
        text: 'Public: every workspace can pick it. Private: only the platform team assigns it.',
      },
      {
        name: 'Archive / Restore',
        text: 'Stops or resumes offering a plan you added. Workspaces on it keep it.',
      },
    ],
  },
  'platform/payment-gateways': {
    summary:
      'The Razorpay and PayU accounts workspaces pay the platform through when they top up their wallet or pay an invoice. Key secrets and salts go to secret storage and are never shown again.',
    benefits: [
      'Change or rotate gateway keys without a server redeploy.',
      'Switch a gateway off at checkout without losing its keys.',
      'Check the keys work before a customer tries to pay.',
    ],
    steps: [
      'For Razorpay, enter the test key pair and the live key pair, choose Test or Live, then click Save Razorpay.',
      'For PayU, enter the merchant key and salt, then click Save PayU.',
      'Click Test Razorpay keys or Test PayU keys to ask that gateway whether it accepts the keys in use.',
      "For Razorpay, add the webhook URL shown on Razorpay's dashboard (in each mode) with the events payment.captured and order.paid and that mode's webhook secret.",
    ],
    tips: [
      'Leave a secret empty to keep the one already saved.',
      'A field left empty uses the server configuration (Payments settings), if it has a value.',
      'Both Razorpay key pairs are kept: switch to Test to try checkout without real money, and back to Live without typing keys again.',
      'Workspaces connect their own Razorpay account for collecting from their customers under Settings › Payments.',
    ],
    fields: [
      {
        name: 'Offer Razorpay / PayU at checkout',
        text: 'Switches the gateway on or off for workspaces paying. Its keys are kept.',
      },
      {
        name: 'Test / Live',
        text: 'Which Razorpay key pair checkout uses. Test simulates payments; no real money moves.',
      },
      {
        name: 'Test keys / Live keys',
        text: 'Razorpay’s key id (rzp_test_… or rzp_live_…), key secret and webhook secret for each mode.',
      },
      {
        name: 'Key secret / Webhook secret',
        text: 'Stored in secret storage and never shown again. Remove deletes the saved one.',
      },
      { name: 'Webhook URL', text: 'The address to add in Razorpay’s dashboard. Copy copies it.' },
      {
        name: 'Fetch order from Razorpay before crediting wallet',
        text: 'Checks the payment with Razorpay before the wallet is credited.',
      },
      {
        name: 'Test mode (uses test.payu.in)',
        text: 'Uses PayU’s test environment, so no real money moves.',
      },
      {
        name: 'Merchant key / Merchant salt',
        text: 'PayU’s key and salt. The salt is stored securely and never shown again.',
      },
      { name: 'Test keys', text: 'Asks the gateway whether it accepts the saved keys.' },
      {
        name: 'Payment requests tab',
        text: 'Payment requests raised to customers: reference, customer, what for, amount, status and date. Copy link or Cancel.',
      },
    ],
  },
  'platform/phone-numbers': {
    summary:
      "Find and rent Exotel numbers for a workspace, on the workspace's own Exotel account. Renting charges that account Exotel's monthly rental.",
    benefits: [
      'Give a workspace another number without leaving the platform.',
      "The new number joins the workspace's phone line, ready for its menu or AI call flow.",
    ],
    steps: [
      'Choose the workspace and the type of number, optionally a circle (KA, MH…) and digits it should contain, and click Search.',
      'Click Rent… beside a number, read its monthly rental, type the number again, choose where its incoming calls go and click Rent this number.',
      "Choose the number's agent on the workspace's phone line page.",
    ],
    tips: [
      'Only platform administrators can rent numbers.',
      "The workspace's Exotel line must be set up first; its account needs enough balance for the rental.",
    ],
    fields: [
      { name: 'Workspace', text: 'Whose Exotel account the number is rented on and paid from.' },
      { name: 'Type', text: 'Landline, Mobile or Toll-free.' },
      { name: 'Circle (optional)', text: 'The telecom circle, such as KA or MH.' },
      { name: 'Contains (optional)', text: 'Digits the number should contain.' },
      { name: 'Search', text: 'Lists numbers Exotel offers, with the region and monthly rental.' },
      { name: 'Rent…', text: 'Opens the confirmation for that number.' },
      {
        name: 'Type the number again',
        text: 'Confirms you mean to pay the rental for this number.',
      },
      { name: 'Name (optional)', text: 'A label for the number.' },
      {
        name: 'Incoming calls go to',
        text: 'The line’s menu flow, its AI call flow, or nowhere yet.',
      },
      { name: 'Rent this number', text: 'Rents it and adds it to the workspace’s phone line.' },
    ],
  },
  'platform/ai-providers': {
    summary:
      'Which AI model the platform uses for analysis, and which AI provider keys the server has. Keys live in secret storage and are never shown here.',
    benefits: [
      'Choose OpenAI or Anthropic for after-call analysis, AI drafting and agent review.',
      'See at a glance which provider keys are set before relying on them.',
    ],
    steps: [
      'Choose the analysis provider and click Save; In use now shows the model actually used.',
      'Check that every provider you rely on shows Set; store a missing key under the setting name shown.',
    ],
    tips: [
      'If the chosen provider has no key, the other one is used.',
      'Live AI calls use the realtime model chosen per agent in its voice agent window.',
    ],
    fields: [
      {
        name: 'Provider',
        text: 'Automatic (OpenAI when it has a key), OpenAI or Anthropic, for analysis, drafting and review.',
      },
      {
        name: 'Switch to the other engine when an agent’s engine fails',
        text: 'If an agent’s voice engine cannot start or fails mid-call, the other engine takes over and the caller hears a short apology.',
      },
      {
        name: 'Call cost rates',
        text: 'Rates in rupees used to estimate each AI call’s cost. A change applies to calls that end after you save.',
      },
      { name: 'Save rates', text: 'Saves the cost rates.' },
      {
        name: 'Provider keys',
        text: 'Whether each key is Set, what it is used for and its setting name. Keys are kept in secret storage and never shown or entered here.',
      },
    ],
  },
  'platform/status': {
    summary:
      'What customers read at /status: open incidents, planned maintenance and the last 14 days. The database check is automatic; everything else is what you post here.',
    benefits: [
      'Customers see a problem is known before they raise a ticket about it.',
      'Planned maintenance is announced in advance, in IST.',
    ],
    steps: [
      'New incident: say what is affected and what to do meanwhile, choose the impact and the parts affected, Post.',
      'Update it at least every hour while it is open (Update → Post update).',
      'Resolve it with what happened and whether customers need to do anything.',
    ],
    tips: [
      'Write for the customer: "WhatsApp messages are delayed by up to 10 minutes", not "Service Bus backlog".',
      'Delete only something posted by mistake; a real incident is resolved, so it stays in the history.',
    ],
    fields: [
      { name: 'Open status page', text: 'Opens /status as customers see it.' },
      {
        name: 'Incident',
        text: 'Title, message, parts affected, start time and impact, or Resolved.',
      },
      {
        name: 'Update · Resolve · Delete',
        text: 'Posts an update, closes the incident, or removes something posted by mistake.',
      },
      { name: 'Title', text: 'A short customer-facing headline.' },
      { name: 'Impact', text: 'Minor, Major or Planned maintenance.' },
      { name: 'Affected', text: 'The parts of the service affected.' },
      {
        name: 'Message to customers',
        text: 'What is affected, what to do meanwhile and when you will update next.',
      },
      {
        name: 'Starts / Started · Planned end',
        text: 'When it began or will begin, and for maintenance when it should end.',
      },
    ],
  },
};
