import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { initialSearch, readCustomerScope, scopeParams } from './customer-scope';
import { readSupplierScope, supplierScopeParams } from './supplier-scope';

const route = (params: Record<string, string>) =>
  ({ snapshot: { queryParamMap: convertToParamMap(params) } }) as unknown as ActivatedRoute;

describe('customer scope', () => {
  it('reads a list screen opened for one contact', () => {
    expect(readCustomerScope(route({ customer: 'c1', name: 'Asha' }))).toEqual({
      customerId: 'c1',
      accountId: null,
      name: 'Asha',
    });
  });

  it('reads a list screen opened for one account', () => {
    expect(readCustomerScope(route({ account: 'a1', name: 'Asha Industries' }))).toEqual({
      customerId: null,
      accountId: 'a1',
      name: 'Asha Industries',
    });
  });

  it('is no scope at all when neither is given, even with a name', () => {
    expect(readCustomerScope(route({}))).toBeNull();
    expect(readCustomerScope(route({ name: 'Asha' }))).toBeNull();
  });

  it('starts a search box from ?q=, or empty', () => {
    expect(initialSearch(route({ q: 'bearing' }))).toBe('bearing');
    expect(initialSearch(route({}))).toBe('');
  });

  it('builds the link back: an account wins over a contact', () => {
    expect(scopeParams({ customerId: 'c1', accountId: 'a1', name: 'Asha' })).toEqual({
      account: 'a1',
      name: 'Asha',
    });
    expect(scopeParams({ customerId: 'c1', accountId: null, name: 'Asha' })).toEqual({
      customer: 'c1',
      name: 'Asha',
    });
  });

  it('round-trips through the route', () => {
    const scope = { customerId: 'c9', accountId: null, name: 'Ravi & Sons' };
    const back = readCustomerScope(route(scopeParams(scope) as Record<string, string>));
    expect(back).toEqual(scope);
  });
});

describe('supplier scope', () => {
  it('reads a purchasing screen opened for one supplier', () => {
    expect(readSupplierScope(route({ supplier: 's1', name: 'Bharat Bearings' }))).toEqual({
      supplierId: 's1',
      name: 'Bharat Bearings',
    });
    expect(readSupplierScope(route({ supplier: 's1' }))).toEqual({ supplierId: 's1', name: null });
  });

  it('is no scope without a supplier', () => {
    expect(readSupplierScope(route({ name: 'Bharat Bearings' }))).toBeNull();
    expect(readSupplierScope(route({}))).toBeNull();
  });

  it('builds the link with any extra params, such as opening the create form', () => {
    const scope = { supplierId: 's1', name: 'Bharat Bearings' };
    expect(supplierScopeParams(scope)).toEqual({ supplier: 's1', name: 'Bharat Bearings' });
    expect(supplierScopeParams(scope, { new: 1 })).toEqual({
      supplier: 's1',
      name: 'Bharat Bearings',
      new: 1,
    });
  });
});
