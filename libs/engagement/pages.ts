/** The engagement module's public pages, as lazy loaders: the shell routes to them without importing the pages. */
export const engagementPages = {
  newsletterLink: () =>
    import('./newsletter/newsletter-link-page').then((m) => m.ArNewsletterLinkPage),
};
