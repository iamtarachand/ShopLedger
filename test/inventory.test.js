const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 1, sku: 'SKU-1', name: 'Item', hsn: '1006', price: 100, stock, reserved };
}

function line(p, qty) {
  return { id: p.id, sku: p.sku, name: p.name, hsn: p.hsn, price: p.price, qty };
}

test('one unit is accepted when one is sellable', () => {
  const p = product(1, 0);
  assert.equal(inventory.getSellableStock(p), 1);
  assert.deepStrictEqual(inventory.check([p], [line(p, 1)]), { ok: true });
});

test('CURRENT BEHAVIOUR: two units are rejected when one is sellable', () => {
  const p = product(1, 0);
  assert.deepStrictEqual(inventory.check([p], [line(p, 2)]), {
    ok: false, msg: 'Item is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: check accepts zero units when one is sellable', () => {
  const p = product(1, 0);
  assert.deepStrictEqual(inventory.check([p], [line(p, 0)]), { ok: true });
});

test('reserved stock reduces sellable stock from four to one', () => {
  const p = product(4, 3);
  assert.equal(inventory.getSellableStock(p), 1);
  assert.deepStrictEqual(inventory.check([p], [line(p, 1)]), { ok: true });
});

test('cancelling a pending order restores physical stock', () => {
  const p = product(4, 1);
  const items = [line(p, 2)];
  const order = { id: 101, status: 'pending', paymentMode: 'cash', items };
  const db = { products: [p], orders: [order] };
  assert.deepStrictEqual([p.stock, p.reserved], [4, 1]);
  assert.deepStrictEqual(inventory.check(db.products, items), { ok: true });
  inventory.reserve(db.products, items);
  assert.deepStrictEqual([p.stock, p.reserved], [2, 1]);
  const result = orders.cancel(db, 101, 'Test cancellation');
  assert.equal(result.ok, true);
  assert.equal(order.status, 'cancelled');
  assert.equal(order.cancelReason, 'Test cancellation');
  assert.deepStrictEqual([p.stock, p.reserved], [4, 1]);
  assert.equal(orders.cancel(db, 101).ok, false);
  assert.deepStrictEqual([p.stock, p.reserved], [4, 1]);
});
