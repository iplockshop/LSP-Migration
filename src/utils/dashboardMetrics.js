import { startOfMonth, endOfMonth, startOfYear, endOfYear } from "date-fns";

export function calculateDashboardMetrics({ invoices = [], transactions = [] }) {
  // ---- SAFE DEFAULTS (CRITICAL) ----
  const safe = {
    monthPaid: 0,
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
  // HELPER FUNCTIONS (from desktop)
  // -------------------------------
  const parsePayments = (inv) => {
    try {
      return Array.isArray(inv.payments)
        ? inv.payments
        : JSON.parse(inv.payments || "[]");
    } catch {
      return [];
    }
  };

  const toNumber = (value) => {
    if (value === null || value === undefined || value === '') return 0;
    if (typeof value === 'number') return value;
    const cleanValue = value.toString().replace(/[$,\s]/g, '');
    const parsed = parseFloat(cleanValue);
    return isNaN(parsed) ? 0 : parsed;
  };

  const sumPaymentsInRange = (invoices, start, end) => {
    let total = 0;
    invoices.forEach(inv => {
      parsePayments(inv).forEach(p => {
        if (!p.date || !p.amount) return;
        const d = new Date(p.date);
        if (d >= start && d <= end) {
          total += Number(p.amount) || 0;
        }
      });
    });
    return total;
  };

  // -------------------------------
  // DATE RANGES
  // -------------------------------
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const yearStart = startOfYear(now);
  const yearEnd = endOfYear(now);

  // -------------------------------
  // PAID TOTALS (matching desktop logic)
  // -------------------------------
  const monthPaid = sumPaymentsInRange(invoices, monthStart, monthEnd);
  const yearPaid = sumPaymentsInRange(invoices, yearStart, yearEnd);

  // -------------------------------
  // RECEIVABLES (matching desktop logic)
  // -------------------------------
  const receivables = invoices
    .filter(inv => {
      if (!inv.date) return false;
      const d = new Date(inv.date);
      return d >= monthStart && d <= monthEnd && inv.status !== 'cancelled';
    })
    .reduce((sum, inv) => {
      const total = toNumber(inv.total || inv.total_amount);
      const paid = toNumber(inv.amount_paid);
      const balance = total - paid;
      return sum + (balance > 0 ? balance : 0);
    }, 0);

  // -------------------------------
  // CURRENT QUARTER
  // -------------------------------
  const quarter = Math.floor(now.getMonth() / 3) + 1;
  const quarterLabel = (() => {
    switch (quarter) {
      case 1: return 'Dec–Feb';
      case 2: return 'Mar–May';
      case 3: return 'Jun–Aug';
      case 4: return 'Sep–Nov';
      default: return '';
    }
  })();

  const { start_date, end_date } = getQuarterDates(quarter, now.getFullYear());

  const quarterPaid = invoices.reduce((sum, inv) => {
    if (inv.tax_exempt || !inv.tax_amount || !inv.total) return sum;
    parsePayments(inv).forEach(p => {
      if (!p.date || !p.amount) return;
      const d = new Date(p.date);
      if (d >= new Date(start_date) && d <= new Date(end_date)) {
        const ratio = Number(p.amount) / Number(inv.total);
        sum += ratio * Number(inv.tax_amount);
      }
    });
    return sum;
  }, 0);

  // -------------------------------
  // SALES TAX (QUARTER) - matching desktop logic
  // -------------------------------
  const quarterTax = invoices.reduce((sum, inv) => {
    if (inv.tax_exempt || !inv.tax_amount || !inv.total) return sum;
    parsePayments(inv).forEach(p => {
      if (!p.date || !p.amount) return;
      const d = new Date(p.date);
      if (d >= new Date(start_date) && d <= new Date(end_date)) {
        const ratio = Number(p.amount) / Number(inv.total);
        sum += ratio * Number(inv.tax_amount);
      }
    });
    return sum;
  }, 0);

  // -------------------------------
  // PAYMENT BREAKDOWN (using invoice payments, not transactions - matching desktop)
  // -------------------------------
  const paymentBreakdown = { ...safe.paymentBreakdown };

  invoices.forEach(inv => {
    parsePayments(inv).forEach(p => {
      const d = new Date(p.date);
      if (d >= yearStart && d <= yearEnd) {
        const method = p.method || 'other';
        paymentBreakdown[method] = (paymentBreakdown[method] || 0) + toNumber(p.amount);
      }
    });
  });

  // -------------------------------
  // FINAL GUARANTEED SHAPE
  // -------------------------------
  return {
    monthPaid,
    yearPaid,
    quarterPaid,
    receivables,
    quarterTax,
    quarterLabel,
    paymentBreakdown,
  };
}

// Helper function from desktop for quarter dates
function getQuarterDates(quarter, year) {
  const startMap = {
    1: { month: 11, day: 1 },  // Dec 1
    2: { month: 2, day: 1 },   // Mar 1
    3: { month: 5, day: 1 },   // Jun 1
    4: { month: 8, day: 1 },   // Sep 1
  };
  const endMap = {
    1: { month: 1, day: 28 },  // Feb 28
    2: { month: 4, day: 30 },  // May 30
    3: { month: 7, day: 31 },  // Aug 31
    4: { month: 10, day: 30 }, // Nov 30
  };

  const start = new Date(year, startMap[quarter].month, startMap[quarter].day);
  const end = new Date(year, endMap[quarter].month, endMap[quarter].day, 23, 59, 59, 999);

  return { start_date: start.toISOString(), end_date: end.toISOString() };
}
