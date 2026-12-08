/** The words the server put on an error, or the fallback. */
export function errorMessage(e: unknown, fallback: string): string {
  const message = (e as { error?: { error?: { message?: string } } })?.error?.error?.message;
  return message && message.length < 400 ? message : fallback;
}
