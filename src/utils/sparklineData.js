import { startOfMonth, subMonths, format } from "date-fns";

/**
 * Generate sparkline data for dashboard metrics
 * Returns array of data points for the last 6 months
 */
export function generateSparklineData(invoices = [], metricType = 'revenue') {
  const data = [];
  const now = new Date();
  
  for (let i = 5; i >= 0; i--) {
    const monthDate = subMonths(now, i);
    const monthStart = startOfMonth(monthDate);
    const monthEnd = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
    
    let value = 0;
    
    if (metricType === 'revenue') {
      // Sum payments for this month
      invoices.forEach(inv => {
        const payments = parsePayments(inv);
        payments.forEach(p => {
          if (!p.date || !p.amount) return;
          const d = new Date(p.date);
          if (d >= monthStart && d <= monthEnd) {
            value += Number(p.amount) || 0;
          }
        });
      });
    } else if (metricType === 'invoices') {
      // Count invoices created this month
      value = invoices.filter(inv => {
        if (!inv.date) return false;
        const d = new Date(inv.date);
        return d >= monthStart && d <= monthEnd;
      }).length;
    }
    
    data.push({
      month: format(monthDate, 'MMM'),
      value: value
    });
  }
  
  return data;
}

/**
 * Parse payments from invoice (same as dashboardMetrics)
 */
function parsePayments(inv) {
  try {
    return Array.isArray(inv.payments)
      ? inv.payments
      : JSON.parse(inv.payments || "[]");
  } catch {
    return [];
  }
}

/**
 * Generate mock sparkline data if no real data available
 */
export function generateMockSparklineData(trend = 'up') {
  const base = trend === 'up' ? 1000 : 5000;
  const data = [];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  
  for (let i = 0; i < 6; i++) {
    const variance = Math.random() * 0.3 - 0.15; // ±15% variance
    const trendFactor = trend === 'up' ? 1.1 : 0.9;
    const value = base * Math.pow(trendFactor, i) * (1 + variance);
    data.push({
      month: months[i],
      value: Math.round(value)
    });
  }
  
  return data;
}
