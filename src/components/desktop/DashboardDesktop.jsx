import React from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import PendingPurchaseOrders from "@/components/dashboard/PendingPurchaseOrders";
import { Button } from "@/components/ui/button";
import {
  Plus,
  TrendingUp,
  DollarSign,
  Users,
  FileText,
  Calendar,
  Shield,
  Clock,
  CheckCircle,
} from "lucide-react";
import { format, startOfMonth, endOfMonth, startOfYear, endOfYear } from "date-fns";
import { getCurrentQuarter, getQuarterDates } from "../utils/salesTaxTracker";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function DashboardDesktop({
  user,
  invoices = [],
  jobs = [],
  customers = [],
  estimates = [],
  transactions = [],
}) {
  const navigate = useNavigate();

  const parsePayments = (inv) => {
  try {
    return Array.isArray(inv.payments)
      ? inv.payments
      : JSON.parse(inv.payments || "[]");
  } catch {
    return [];
  }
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

  // Helper functions for date filtering
  const isToday = (date) => {
    const d = new Date(date);
    const now = new Date();
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  };

  const isThisWeek = (date) => {
    const d = new Date(date);
    const now = new Date();

    const startOfWeek = new Date(now);
    startOfWeek.setHours(0, 0, 0, 0);
    startOfWeek.setDate(now.getDate() - now.getDay()); // Sets to the most recent Sunday

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7); // Sets to the next Sunday

    return d >= startOfWeek && d < endOfWeek;
  };

  const isThisMonth = (date) => {
    const d = new Date(date);
    const now = new Date();
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth()
    );
  };

  const isThisYear = (date) => {
    const d = new Date(date);
    const now = new Date();
    return d.getFullYear() === now.getFullYear();
  };

  const toNumber = (value) => {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return value;
  
  // This line removes $ and commas so "1,200.00" becomes 1200.00
  const cleanValue = value.toString().replace(/[$,\s]/g, '');
  const parsed = parseFloat(cleanValue);
  
  return isNaN(parsed) ? 0 : parsed;
};
  
  const now = new Date();
  
  // Card #1 - This Month
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const monthPaidRevenue = sumPaymentsInRange(invoices, monthStart, monthEnd);
  const monthReceivables = invoices
  .filter(inv => {
    if (!inv.date) return false;
    const d = new Date(inv.date);
    // Only count invoices from this month that aren't cancelled
    return d >= monthStart && d <= monthEnd && inv.status !== 'cancelled';
  })
  .reduce((sum, inv) => {
    const total = toNumber(inv.total || inv.total_amount);
    const paid = toNumber(inv.amount_paid);
    const balance = total - paid;
    // Only add to the total if there is actually money still owed (balance > 0)
    return sum + (balance > 0 ? balance : 0);
  }, 0);
  
  // Card #2 - This Year
  const yearStart = startOfYear(now);
  const yearEnd = endOfYear(now);
  const yearPaidRevenue = sumPaymentsInRange(invoices, yearStart, yearEnd);
  const yearReceivables = invoices
  .filter(inv => {
    if (!inv.date) return false;
    const d = new Date(inv.date);
    return d >= yearStart && d <= yearEnd && inv.status !== 'cancelled';
  })
  .reduce((sum, inv) => {
    const total = toNumber(inv.total || inv.total_amount);
    const paid = toNumber(inv.amount_paid);
    const balance = total - paid;
    return sum + (balance > 0 ? balance : 0);
  }, 0);
  // Card #3 - Sales Tax (This Quarter)
  const { quarter, year } = getCurrentQuarter(now);
  const { start_date, end_date } = getQuarterDates(quarter, year);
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

  const quarterLabel = (() => {
    switch (quarter) {
      case 1: return 'Dec–Feb';
      case 2: return 'Mar–May';
      case 3: return 'Jun–Aug';
      case 4: return 'Sep–Nov';
      default: return '';
    }
  })();
  
  // Card #4 - Payment Breakdown (This Year)
  const paymentBreakdown = invoices.reduce((acc, inv) => {
  parsePayments(inv).forEach(p => {
    const d = new Date(p.date);
    if (d >= yearStart && d <= yearEnd) {
      const method = p.method || 'other';
      acc[method] = (acc[method] || 0) + toNumber(p.amount);
    }
  });
  return acc;
}, {});

  const unpaidInvoicesCount = invoices.filter(inv => {
    const balance = toNumber(inv.total) - toNumber(inv.amount_paid);
    return balance > 0;
  }).length;
  
  // Income chart data - monthly revenue for current year
 
const monthlyIncomeData = React.useMemo(() => {
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const data = months.map(month => ({ month, revenue: 0 }));

  invoices.forEach(inv => {
    parsePayments(inv).forEach(p => {
      if (!p.date || !p.amount) return;

      const d = new Date(p.date);
      if (d.getFullYear() !== now.getFullYear()) return;

      const monthIndex = d.getMonth();
      data[monthIndex].revenue += toNumber(p.amount);
    });
  });

  return data;
}, [invoices]);

  // Billing activity
  const invoicesSent = invoices.filter(inv => 
    inv.status && ['sent', 'paid', 'partially_paid', 'overdue'].includes(inv.status.toLowerCase())
  ).length;

  const invoicesPaid = invoices.filter(inv => 
    inv.status && inv.status.toLowerCase() === 'paid'
  ).length;

  const invoicesPending = invoices.filter(inv => {
    const balance = toNumber(inv.total) - toNumber(inv.amount_paid);
    return balance > 0 && inv.status !== 'cancelled';
  }).length;

  const activeJobs = jobs.filter((job) =>
    ["in_progress", "scheduled"].includes((job.status || "").toLowerCase())
  ).length;

  const openEstimates = estimates.filter(
    (est) => !["approved", "rejected"].includes((est.status || "").toLowerCase())
  ).length;

  const totalCustomers = customers.length;

  // Recent activity - last 5 invoices + last 5 jobs
  const recentInvoices = invoices.slice(0, 5).map((inv) => ({
    id: inv.id,
    type: "invoice",
    date: inv.date,
    customer: inv.customer_name,
    description: `Invoice ${inv.invoice_number}`,
    amount: inv.total,
    status: inv.status,
  }));

  const recentJobs = jobs.slice(0, 5).map((job) => ({
    id: job.id,
    type: "job",
    date: job.created_date,
    customer: job.customer_name,
    description: job.job_name,
    amount: 0,
    status: job.status,
  }));

  const recentActivity = [...recentInvoices, ...recentJobs]
    .filter((item) => item.date)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 10);

  const getStatusBadge = (type, status) => {
    const normalized = (status || "").toLowerCase();

    if (type === "invoice") {
      switch (normalized) {
        case "paid":
          return (
            <Badge className="bg-green-100 text-green-700 border border-green-200">
              Paid
            </Badge>
          );
        case "sent":
          return (
            <Badge className="bg-blue-100 text-blue-700 border border-blue-200">
              Sent
            </Badge>
          );
        case "overdue":
          return (
            <Badge className="bg-red-100 text-red-700 border border-red-200">
              Overdue
            </Badge>
          );
        default:
          return (
            <Badge className="bg-gray-100 text-gray-700 border border-gray-200">
              Draft
            </Badge>
          );
      }
    } else {
      switch (normalized) {
        case "completed":
          return (
            <Badge className="bg-green-100 text-green-700 border border-green-200">
              Completed
            </Badge>
          );
        case "in_progress":
          return (
            <Badge className="bg-blue-100 text-blue-700 border border-blue-200">
              In Progress
            </Badge>
          );
        case "scheduled":
          return (
            <Badge className="bg-purple-100 text-purple-700 border border-purple-200">
              Scheduled
            </Badge>
          );
        default:
          return (
            <Badge className="bg-gray-100 text-gray-700 border border-gray-200">
              {status || "N/A"}
            </Badge>
          );
      }
    }
  };

  return (
    <div className="h-screen bg-gray-50 overflow-hidden">
      {/* Main desktop content area (sidebar is handled by parent layout) */}
      <div className="max-w-[1440px] mx-auto h-full px-4 py-3 lg:px-6 lg:py-4">
        <div className="flex flex-col h-full gap-3">
          {/* Top Header + Quick Actions (moved to top) */}
          <div className="bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold text-gray-900">
                  Dashboard
                </h1>
                <p className="text-xs text-gray-600 mt-1">
                  {format(new Date(), "EEEE, MMMM d, yyyy")}
                </p>
              </div>
              <div className="text-xs text-gray-500 text-right">
                <div className="font-medium">
                  {user?.fullName || user?.name || "Technician"}
                </div>
                {user?.email && <div>{user.email}</div>}
              </div>
            </div>

            {/* Tile-style quick actions directly under header */}
            <div className="mt-3 grid grid-cols-5 gap-2">
              <Button
                onClick={() => navigate(createPageUrl("Invoices"))}
                className="h-16 flex flex-col items-center justify-center gap-1 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white"
              >
                <DollarSign className="w-4 h-4" />
                <span>Invoices</span>
              </Button>

              <Button
                onClick={() => navigate(createPageUrl("Estimates"))}
                variant="outline"
                className="h-16 flex flex-col items-center justify-center gap-1 text-xs font-medium"
              >
                <FileText className="w-4 h-4 text-purple-600" />
                <span>Estimates</span>
              </Button>

              <Button
                onClick={() => navigate(createPageUrl("Jobs"))}
                variant="outline"
                className="h-16 flex flex-col items-center justify-center gap-1 text-xs font-medium"
              >
                <Shield className="w-4 h-4 text-green-600" />
                <span>Jobs</span>
              </Button>

              <Button
                onClick={() => navigate(createPageUrl("Customers"))}
                variant="outline"
                className="h-16 flex flex-col items-center justify-center gap-1 text-xs font-medium"
              >
                <Users className="w-4 h-4 text-blue-600" />
                <span>Customers</span>
              </Button>

              <Button
                onClick={() => navigate(createPageUrl("Schedule"))}
                variant="outline"
                className="h-16 flex flex-col items-center justify-center gap-1 text-xs font-medium"
              >
                <Calendar className="w-4 h-4 text-indigo-600" />
                <span>Schedule</span>
              </Button>
            </div>
          </div>

          {/* Income summary cards */}
          <div className="grid grid-cols-4 gap-3">
            <Card className="border border-gray-200 shadow-sm">
              <CardContent className="py-2 px-3">
                <p className="text-xs font-semibold text-gray-600 mb-1">This Month</p>
                <p className="text-xl font-bold text-gray-900">
                  ${monthPaidRevenue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <p className="text-[10px] text-gray-500 mt-0.5">
                  Receivables: ${monthReceivables.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 shadow-sm">
              <CardContent className="py-2 px-3">
                <p className="text-xs font-semibold text-gray-600 mb-1">This Year</p>
                <p className="text-xl font-bold text-gray-900">
                  ${yearPaidRevenue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <p className="text-[10px] text-gray-500 mt-0.5">
                  Receivables: ${yearReceivables.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 shadow-sm">
              <CardContent className="py-2 px-3">
                <p className="text-xs font-semibold text-gray-600 mb-1">Sales Tax (This Quarter)</p>
                <p className="text-xl font-bold text-gray-900">
                  ${quarterTax.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <p className="text-[10px] text-gray-500 mt-0.5">
                  {quarterLabel}
                </p>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 shadow-sm">
              <CardContent className="py-2 px-3">
                <p className="text-xs font-semibold text-gray-600 mb-1">Summary</p>
                <div className="space-y-0.5 text-[10px] text-gray-700">
                  <div className="flex justify-between">
                    <span>Cash:</span>
                    <span className="font-semibold">${(paymentBreakdown.cash || 0).toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Card:</span>
                    <span className="font-semibold">${(paymentBreakdown.credit_card || 0).toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Check:</span>
                    <span className="font-semibold">${(paymentBreakdown.check || 0).toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Other:</span>
                    <span className="font-semibold">${(paymentBreakdown.other || 0).toFixed(0)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main lower area: Recent Activity + compact widgets */}
          <div className="grid grid-cols-12 gap-3 flex-1 min-h-0">
            {/* Recent Activity - left (takes most space) */}
            <div className="col-span-7 h-full min-h-0">
              <Card className="h-full flex flex-col border border-gray-200 shadow-sm">
                <CardHeader className="py-3 px-4 border-b border-gray-100">
                  <CardTitle className="text-sm font-semibold text-gray-900">
                    Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0 flex-1 min-h-0">
                  <div className="h-full overflow-y-auto">
                    <Table>
                      <TableHeader className="sticky top-0 bg-gray-50 z-10">
                        <TableRow>
                          <TableHead className="text-xs font-semibold">
                            Date
                          </TableHead>
                          <TableHead className="text-xs font-semibold">
                            Type
                          </TableHead>
                          <TableHead className="text-xs font-semibold">
                            Customer
                          </TableHead>
                          <TableHead className="text-xs font-semibold">
                            Description
                          </TableHead>
                          <TableHead className="text-xs font-semibold text-right">
                            Amount
                          </TableHead>
                          <TableHead className="text-xs font-semibold">
                            Status
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recentActivity.length === 0 ? (
                          <TableRow>
                            <TableCell
                              colSpan={6}
                              className="text-center py-8 text-gray-500 text-sm"
                            >
                              No recent activity
                            </TableCell>
                          </TableRow>
                        ) : (
                          recentActivity.map((item) => (
                            <TableRow
                              key={`${item.type}-${item.id}`}
                              className="hover:bg-gray-50"
                            >
                              <TableCell className="text-xs font-medium">
                                {item.date
                                  ? format(
                                      new Date(item.date),
                                      "MMM d, yyyy"
                                    )
                                  : "-"}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1.5 text-xs">
                                  {item.type === "invoice" ? (
                                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                                  ) : (
                                    <Shield className="w-3.5 h-3.5 text-green-600" />
                                  )}
                                  <span className="capitalize">
                                    {item.type}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell className="text-xs">
                                {item.customer || "-"}
                              </TableCell>
                              <TableCell className="text-xs max-w-[180px] truncate">
                                {item.description}
                              </TableCell>
                              <TableCell className="text-xs text-right font-medium">
                                {item.amount && item.amount > 0
                                  ? `$${item.amount.toFixed(2)}`
                                  : "-"}
                              </TableCell>
                              <TableCell className="text-xs">
                                {getStatusBadge(item.type, item.status)}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right column: mini chart + key stats */}
            <div className="col-span-5 h-full flex flex-col gap-3 min-h-0">
              {/* Income Overview Chart */}
              <Card className="border border-gray-200 shadow-sm" style={{ height: '220px' }}>
                <CardHeader className="py-2 px-4 border-b border-gray-100">
                  <CardTitle className="text-sm font-semibold text-gray-900">
                    Income Overview
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0 pt-2 pb-2" style={{ height: '160px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyIncomeData} margin={{ top: 0, right: 15, left: -20, bottom: 5 }}>
                      <XAxis 
                        dataKey="month" 
                        tick={{ fontSize: 10, fill: '#6B7280' }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis 
                        tick={{ fontSize: 10, fill: '#6B7280' }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => `$${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          fontSize: '11px',
                          background: 'white',
                          border: '1px solid #E5E7EB',
                          borderRadius: '6px',
                          padding: '6px 10px'
                        }}
                        formatter={(value) => [`$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 'Revenue']}
                        cursor={{ fill: 'rgba(59, 130, 246, 0.1)' }}
                      />
                      <Bar 
                        dataKey="revenue" 
                        fill="#3B82F6"
                        radius={[4, 4, 0, 0]}
                        animationDuration={800}
                        animationBegin={0}
                      >
                        {monthlyIncomeData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.revenue > 0 ? '#3B82F6' : '#E5E7EB'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

             <PendingPurchaseOrders />
             
              {/* Key stats card */}
              <Card className="flex-1 min-h-0 border border-gray-200 shadow-sm">
                <CardHeader className="py-3 px-4 border-b border-gray-100">
                  <CardTitle className="text-sm font-semibold text-gray-900">
                    Key Stats
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="flex items-center justify-between rounded-md bg-gray-50 px-3 py-2">
                      <div>
                        <div className="text-gray-600 font-medium">
                          Unpaid Invoices
                        </div>
                        <div className="text-lg font-semibold text-gray-900">
                          {unpaidInvoicesCount}
                        </div>
                      </div>
                      <DollarSign className="w-4 h-4 text-amber-600" />
                    </div>

                    <div className="flex items-center justify-between rounded-md bg-gray-50 px-3 py-2">
                      <div>
                        <div className="text-gray-600 font-medium">
                          Active Jobs
                        </div>
                        <div className="text-lg font-semibold text-gray-900">
                          {activeJobs}
                        </div>
                      </div>
                      <Clock className="w-4 h-4 text-blue-600" />
                    </div>

                    <div className="flex items-center justify-between rounded-md bg-gray-50 px-3 py-2">
                      <div>
                        <div className="text-gray-600 font-medium">
                          Open Estimates
                        </div>
                        <div className="text-lg font-semibold text-gray-900">
                          {openEstimates}
                        </div>
                      </div>
                      <FileText className="w-4 h-4 text-purple-600" />
                    </div>

                    <div className="flex items-center justify-between rounded-md bg-gray-50 px-3 py-2">
                      <div>
                        <div className="text-gray-600 font-medium">
                          Customers
                        </div>
                        <div className="text-lg font-semibold text-gray-900">
                          {totalCustomers}
                        </div>
                      </div>
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}