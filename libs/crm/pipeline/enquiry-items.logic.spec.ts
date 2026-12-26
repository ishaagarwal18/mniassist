import { blankItem, itemRowsFrom, itemsPayload, quoteRowsFromItems } from './enquiry-items.logic';

describe('enquiry items', () => {
  it('saves only rows with a name and a quantity, in order', () => {
    const rows = [
      { ...blankItem(1), name: ' Drive 5.5kW ', partNumber: ' VFD-55 ', quantity: '2' },
      { ...blankItem(2), name: '', quantity: '3' },
      { ...blankItem(3), name: 'Cable', quantity: '0' },
      { ...blankItem(4), name: 'Contactor', quantity: '4', unit: 'nos' },
    ];
    expect(itemsPayload(rows)).toEqual([
      {
        order: 1,
        partNumber: 'VFD-55',
        description: 'Drive 5.5kW',
        quantity: 2,
        unit: 'no',
        productId: null,
      },
      {
        order: 2,
        partNumber: null,
        description: 'Contactor',
        quantity: 4,
        unit: 'nos',
        productId: null,
      },
    ]);
  });

  it('round-trips through the form rows', () => {
    const items = [
      { order: 1, partNumber: 'P1', description: 'Relay', quantity: 5, unit: 'no', productId: 'x' },
    ];
    expect(itemsPayload(itemRowsFrom(items, 10))).toEqual(items);
  });

  it('starts a quotation with the asked-for products as unpriced lines', () => {
    const rows = quoteRowsFromItems(
      [{ order: 1, partNumber: 'P1', description: 'Relay', quantity: 5, unit: 'no' }],
      7,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      key: 7,
      partName: 'Relay',
      partNumber: 'P1',
      quantity: '5',
      price: '0',
    });
  });
});
