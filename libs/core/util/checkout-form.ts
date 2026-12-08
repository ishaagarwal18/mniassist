/** A form that sends the browser to a hosted checkout (PayU's), built off-screen and submitted. */
export function postToCheckout(
  doc: Document,
  actionUrl: string,
  fields: Record<string, string>,
): HTMLFormElement {
  const form = doc.createElement('form');
  form.method = 'POST';
  form.action = actionUrl;
  form.style.display = 'none';
  for (const [name, value] of Object.entries(fields)) {
    const input = doc.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
  doc.body.appendChild(form);
  return form;
}
