'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

function invoiceSnapshot(figures) {
  return {
    subtotal: figures.subtotal,
    discount: figures.discount,
    tax: figures.tax,
    cgst: figures.cgst,
    sgst: figures.sgst,
    total: figures.total,
    lines: figures.rows.map(function (row) {
      return { gstPercent: row.gstPercent, lineTax: row.lineTax };
    })
  };
}

function checkoutSnapshot(figures) {
  return {
    subtotal: figures.subtotal,
    discount: figures.discount,
    taxable: figures.taxable,
    tax: figures.tax,
    cgst: figures.cgst,
    sgst: figures.sgst,
    total: figures.total
  };
}

test('CURRENT BEHAVIOUR: #1001 invoice figures for 5% and 12% items without a coupon', function () {
  var order = {
    id: 1001,
    coupon: '',
    items: [
      { name: 'Toor Dal', sku: 'GRN-002', hsn: '0713', gstRate: 5, price: 165, qty: 2 },
      { name: 'Ghee', sku: 'DRY-001', hsn: '0405', gstRate: 12, price: 280, qty: 1 }
    ]
  };
  var invoiceFigures = invoice.computeInvoiceFigures(order);
  var checkoutFigures = pricing.computeTotals(order.items, order.coupon);

  assert.deepEqual(invoiceSnapshot(invoiceFigures), {
    subtotal: 610,
    discount: 0,
    tax: 50.1,
    cgst: 25.05,
    sgst: 25.05,
    total: 660.1,
    lines: [{ gstPercent: 5, lineTax: 16.5 }, { gstPercent: 12, lineTax: 33.6 }]
  });
  assert.deepEqual(checkoutSnapshot(checkoutFigures), {
    subtotal: 610,
    discount: 0,
    taxable: 610,
    tax: 50.1,
    cgst: 25.05,
    sgst: 25.05,
    total: 660.1
  });
});

test('CURRENT BEHAVIOUR: #1002 SAVE10 invoice uses checkout discount before GST', function () {
  var order = {
    id: 1002,
    coupon: 'SAVE10',
    items: [
      { name: 'Rice', sku: 'GRN-001', hsn: '1006', gstRate: 5, price: 640, qty: 1 },
      { name: 'Sunflower Oil', sku: 'OIL-001', hsn: '1512', gstRate: 5, price: 190, qty: 2 }
    ]
  };
  var invoiceFigures = invoice.computeInvoiceFigures(order);
  var checkoutFigures = pricing.computeTotals(order.items, order.coupon);

  assert.deepEqual(invoiceSnapshot(invoiceFigures), {
    subtotal: 1020,
    discount: 102,
    tax: 45.9,
    cgst: 22.95,
    sgst: 22.95,
    total: 963.9,
    lines: [{ gstPercent: 5, lineTax: 28.8 }, { gstPercent: 5, lineTax: 17.1 }]
  });
  assert.deepEqual(checkoutSnapshot(checkoutFigures), {
    subtotal: 1020,
    discount: 102,
    taxable: 918,
    tax: 45.9,
    cgst: 22.95,
    sgst: 22.95,
    total: 963.9
  });
});

test('CURRENT BEHAVIOUR: #1004 SAVE10 invoice uses checkout maximum discount', function () {
  var order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [
      { name: 'Groundnut Oil', sku: 'OIL-002', hsn: '1508', gstRate: 5, price: 1120, qty: 2 }
    ]
  };
  var invoiceFigures = invoice.computeInvoiceFigures(order);
  var checkoutFigures = pricing.computeTotals(order.items, order.coupon);

  assert.deepEqual(invoiceSnapshot(invoiceFigures), {
    subtotal: 2240,
    discount: 150,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5,
    lines: [{ gstPercent: 5, lineTax: 104.5 }]
  });
  assert.deepEqual(checkoutSnapshot(checkoutFigures), {
    subtotal: 2240,
    discount: 150,
    taxable: 2090,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5
  });
});

test('CURRENT BEHAVIOUR: #1008 invoice figures for all 18% items without a coupon', function () {
  var order = {
    id: 1008,
    coupon: '',
    items: [
      { name: 'Packaged Tea', sku: 'BEV-001', hsn: '0902', gstRate: 18, price: 140, qty: 1 },
      { name: 'Kokum Concentrate', sku: 'BEV-003', hsn: '2106', gstRate: 18, price: 180, qty: 2 }
    ]
  };
  var invoiceFigures = invoice.computeInvoiceFigures(order);
  var checkoutFigures = pricing.computeTotals(order.items, order.coupon);

  assert.deepEqual(invoiceSnapshot(invoiceFigures), {
    subtotal: 500,
    discount: 0,
    tax: 90,
    cgst: 45,
    sgst: 45,
    total: 590,
    lines: [{ gstPercent: 18, lineTax: 25.2 }, { gstPercent: 18, lineTax: 64.8 }]
  });
  assert.deepEqual(checkoutSnapshot(checkoutFigures), {
    subtotal: 500,
    discount: 0,
    taxable: 500,
    tax: 90,
    cgst: 45,
    sgst: 45,
    total: 590
  });
});

test('CURRENT BEHAVIOUR: invoice matches checkout for mixed HSN rates and capped SAVE10', function () {
  var order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [
      { name: 'Rice', sku: 'GRN-001', hsn: '1006', gstRate: 5, price: 1000, qty: 1 },
      { name: 'Ghee', sku: 'DRY-001', hsn: '0405', gstRate: 12, price: 1240, qty: 1 }
    ]
  };
  var invoiceFigures = invoice.computeInvoiceFigures(order);
  var checkoutFigures = pricing.computeTotals(order.items, order.coupon);

  assert.deepEqual(invoiceSnapshot(invoiceFigures), {
    subtotal: 2240,
    discount: 150,
    tax: 185.49,
    cgst: 92.75,
    sgst: 92.74,
    total: 2275.49,
    lines: [{ gstPercent: 5, lineTax: 46.65 }, { gstPercent: 12, lineTax: 138.84 }]
  });
  assert.deepEqual(checkoutSnapshot(checkoutFigures), {
    subtotal: 2240,
    discount: 150,
    taxable: 2090,
    tax: 185.49,
    cgst: 92.75,
    sgst: 92.74,
    total: 2275.49
  });
});
