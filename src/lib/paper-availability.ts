/** Temporary catalogue availability for new Revizo paper and bundle sales. */
export const REVIZO_PAPERS_COMING_SOON = true;
export const canStartRevizoPaperCheckout = (): boolean => !REVIZO_PAPERS_COMING_SOON;
export const REVIZO_PAPERS_COMING_SOON_MESSAGE =
  "Revizo practice papers are coming soon while we finish checking them. Browse official past papers for practice you can use now.";
