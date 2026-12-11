const FEATURE_NAMES: Record<string, string> = {
  AiAssistant: 'AI assistant',
  ClickToWhatsAppAttribution: 'Click-to-WhatsApp ad tracking',
  Email: 'Email',
  ErpSync: 'ERP sync',
  FullAnalytics: 'Full analytics',
  InstalledBase: 'Machines at customers',
  OemNetwork: 'OEM network',
  OemPricing: 'OEM pricing',
  PipelineCrm: 'Pipeline CRM',
  PublicApi: 'Public API',
  SalesAndPurchasing: 'Sales & purchasing',
  Sms: 'SMS',
  Sso: 'Single sign-on (SSO)',
  Voice: 'Voice calls',
};

/** "AutomationBuilder" → "Automation builder"; known codes use their proper names. */
export function featureLabel(code: string): string {
  if (FEATURE_NAMES[code]) return FEATURE_NAMES[code];
  const words = code.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
