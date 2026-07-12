export function calculateDashboardMetrics({ invoices = [], transactions = [] }) {
  // ---- SAFE DEFAULTS (CRITICAL) ----
  const safe = {
    yearPaid: 0,
    quarterPaid: 0,
    receivables: 0,
    quarterTax: 0,
    quarterLabel: "",
    paymentBreakdown: {
      cash: 0,
      credit_card: 0,
      check: 0,
      other: 0,
    },
  };

  if (!Array.isArray(invoices) || !Array.isArray(transactions)) {
    return safe;
  }

  // -------------------------------
  // PAID TOTALS
  // -------------------------------
  const paidInvoices = invoices.filter(i => i.status === "paid");

  const yearPaid = paidInvoices.reduce(
    (sum, i) => sum + (i.amount_paid || 0),
    0
  );

  // -------------------------------
  // RECEIVABLES
  // -------------------------------
  const receivables = invoices
    .filter(i => i.status !== "paid")
    .reduce((sum, i) => {
      return sum + ((i.total || 0) - (i.amount_paid || 0));
    }, 0);

  // -------------------------------
  // CURRENT QUARTER
  // -------------------------------
  const now = new Date();
  const quarter = Math.floor(now.getMonth() / 3) + 1;
  const quarterLabel = `Q${quarter} ${now.getFullYear()}`;

  const quarterPaid = paidInvoices
    .filter(i => {
      if (!i.date) return false;
      const d = new Date(i.date);
      return Math.floor(d.getMonth() / 3) + 1 === quarter;
    })
    .reduce((sum, i) => sum + (i.amount_paid || 0), 0);

  // -------------------------------
  // SALES TAX (QUARTER)
  // -------------------------------
  const quarterTax = paidInvoices
    .filter(i => {
      if (!i.date) return false;
      const d = new Date(i.date);
      return Math.floor(d.getMonth() / 3) + 1 === quarter;
    })
    .reduce((sum, i) => sum + (i.sales_tax || 0), 0);

  // -------------------------------
  // PAYMENT BREAKDOWN
  // -------------------------------
  const paymentBreakdown = { ...safe.paymentBreakdown };

  transactions
    .filter(t => t.type === "income")
    .forEach(t => {
      const method = t.payment_method || "other";
      paymentBreakdown[method] =
        (paymentBreakdown[method] || 0) + (t.amount || 0);
    });

  // -------------------------------
  // FINAL GUARANTEED SHAPE
  // -------------------------------
  return {
    yearPaid,
    quarterPaid,
    receivables,
    quarterTax,
    quarterLabel,
    paymentBreakdown,
  };
}
