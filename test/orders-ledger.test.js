const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function orderDb() {
  return { orders: [
    { id: 1, date: '15/03/2022' },
    { id: 2, date: '30/01/2022' },
    { id: 3, date: '28/12/2021' }
  ] };
}

function customerDb() {
  return {
    customers: [{ id: 1, name: 'Customer', openingBalance: 450, totalBilled: 1982.01, totalSettled: 1200, balance: 1232.01 }],
    settlements: [],
    nextSettlementId: 501
  };
}

function orderDates(filters) {
  return orders.list(orderDb(), filters).map(order => order.date);
}

test('order history sorts chronologically', () => {
  assert.deepStrictEqual(orderDates(), ['15/03/2022', '30/01/2022', '28/12/2021']);
});

test('date picker filters compare chronologically', () => {
  assert.deepStrictEqual(orderDates({ from: '2022-02-01' }), ['15/03/2022']);
  assert.deepStrictEqual(orderDates({ to: '2022-02-28' }), ['30/01/2022', '28/12/2021']);
  assert.deepStrictEqual(orderDates({ from: '2022-03-01', to: '2022-03-31' }), ['15/03/2022']);
});

test('CURRENT BEHAVIOUR: normalizeDateKey converts ISO input to day-first text', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 28/12/2021 '), '28/12/2021');
  assert.equal(dates.normalizeDateKey(''), '');
  assert.equal(dates.normalizeDateKey('not-a-date'), 'date/a/not');
});

test('CURRENT BEHAVIOUR: numeric settlement updates the balance arithmetically', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, 500, 'cash', 'payment');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.equal(db.settlements.length, 1);
  assert.equal(db.nextSettlementId, 502);
});

test('string settlement updates the balance arithmetically', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, '500', 'cash', 'payment');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.equal(db.settlements.length, 1);
});

test('CURRENT BEHAVIOUR: zero and negative settlements are rejected without mutation', () => {
  for (const amount of [0, -1]) {
    const db = customerDb();
    const original = structuredClone(db);
    assert.deepStrictEqual(ledger.recordSettlement(db, 1, amount), {
      ok: false, error: 'Settlement amount must be greater than zero'
    });
    assert.deepStrictEqual(db, original);
  }
});

test('non-numeric and non-finite settlements are rejected without mutation', () => {
  for (const amount of ['abc', 'Infinity', Infinity, {}, null]) {
    const db = customerDb();
    const original = structuredClone(db);
    assert.deepStrictEqual(ledger.recordSettlement(db, 1, amount), {
      ok: false, error: 'Settlement amount must be greater than zero'
    });
    assert.deepStrictEqual(db, original);
  }
});
