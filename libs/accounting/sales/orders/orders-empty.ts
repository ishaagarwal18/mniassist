/** What the sales orders list says when it has no rows: nothing exists yet, or a search or status hides everything that does. */
export function salesOrdersEmptyText(totalOrders: number): string {
  return totalOrders > 0
    ? 'No sales orders match these filters. Clear the search or choose another status.'
    : 'No sales orders yet. Choose “New sales order” when a customer confirms a purchase.';
}
