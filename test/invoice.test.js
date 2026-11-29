const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

const cases = [
  {
    name: 'mixed 5% and 12% HSN lines match checkout',
    items: [
      { id: 2, name: 'Dal', price: 165, qty: 2, hsn: '0713' },
      { id: 7, name: 'Butter', price: 260, qty: 1, hsn: '0405' }
    ],
    coupon: '',
    figures: [590, 0, 47.7, 23.85, 23.85, 637.7],
    rows: [[5, 16.5], [12, 31.2]],
    billed: [590, 0, 47.7, 637.7]
  },
  {
    name: 'SAVE10 is applied before tax for order 1002',
    items: [
      { id: 1, name: 'Rice', price: 640, qty: 1, hsn: '1006' },
      { id: 4, name: 'Oil', price: 190, qty: 2, hsn: '1512' }
    ],
    coupon: 'SAVE10',
    figures: [1020, 102, 45.9, 22.95, 22.95, 963.9],
    rows: [[5, 28.8], [5, 17.1]],
    billed: [1020, 102, 45.9, 963.9]
  },
  {
    name: 'invoice applies the SAVE10 cap for order 1004',
    items: [{ id: 5, name: 'Oil', price: 1120, qty: 2, hsn: '1508' }],
    coupon: 'SAVE10',
    figures: [2240, 150, 104.5, 52.25, 52.25, 2194.5],
    rows: [[5, 104.5]],
    billed: [2240, 150, 104.5, 2194.5]
  },
  {
    name: 'CURRENT BEHAVIOUR: 18% items without a coupon match checkout for order 1008',
    items: [
      { id: 8, name: 'Tea', price: 140, qty: 1, hsn: '0902' },
      { id: 12, name: 'Sherbet', price: 180, qty: 2, hsn: '2106' }
    ],
    coupon: '',
    figures: [500, 0, 90, 45, 45, 590],
    rows: [[18, 25.2], [18, 64.8]],
    billed: [500, 0, 90, 590]
  }
];

for (const scenario of cases) {
  test(scenario.name, () => {
    // Order creation copies HSN but does not put gstRate on its line items.
    const result = invoice.computeInvoiceFigures({ items: scenario.items, coupon: scenario.coupon });
    const checkout = pricing.computeTotals(scenario.items, scenario.coupon);
    assert.deepStrictEqual(
      [result.subtotal, result.discount, result.tax, result.cgst, result.sgst, result.total],
      scenario.figures
    );
    assert.deepStrictEqual(result.rows.map(row => [row.gstPercent, row.lineTax]), scenario.rows);
    assert.deepStrictEqual(
      [checkout.subtotal, checkout.discount, checkout.tax, checkout.total],
      scenario.billed
    );
  });
}

test('invoice matches checkout for mixed GST slabs and capped SAVE10', () => {
  const items = [
    { id: 5, name: 'Oil', price: 1120, qty: 2, hsn: '1508' },
    { id: 7, name: 'Butter', price: 260, qty: 1, hsn: '0405' }
  ];
  const checkout = pricing.computeTotals(items, 'SAVE10');
  const result = invoice.computeInvoiceFigures({ items, coupon: 'SAVE10' });
  assert.deepStrictEqual(
    [result.subtotal, result.discount, result.tax, result.cgst, result.sgst, result.total],
    [2500, 150, 134.61, 67.31, 67.3, 2484.61]
  );
  assert.deepStrictEqual(result.rows.map(row => [row.gstPercent, row.lineTax]), [[5, 105.28], [12, 29.33]]);
  assert.equal(result.total, checkout.total);
});
