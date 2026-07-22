import React, { useState } from "react";
import { api } from "@/api/apiClient"
import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import jsPDF from "jspdf";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart3, TrendingUp, TrendingDown, DollarSign, Calendar, Download } from "lucide-react";
import { format, startOfMonth, endOfMonth, startOfQuarter, endOfQuarter, startOfYear, endOfYear } from "date-fns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default function Reports() {
  const [filterType, setFilterType] = useState('month');
  const [selectedJob, setSelectedJob] = useState('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

    const { data: transactions, isLoading: transactionsLoading } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => api.get('/transactions?sort=-date'),
    initialData: [],
  });

  const { data: jobs } = useQuery({
    queryKey: ['jobs'],
    queryFn: () => api.get('/jobs').then(data => Array.isArray(data) ? data : []),
    initialData: [],
  });

  const { data: invoices } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => api.get('/invoices'),
    initialData: [],
  });

  const { data: expenses } = useQuery({
    queryKey: ['expenses'],
    queryFn: () => api.get('/expenses'),
    initialData: [],
  });

  // Get date range based on filter
 const getDateRange = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0 = Jan

  // helper
  const d = (y, m, day = 1) => new Date(y, m, day);

  switch (filterType) {
    case "month":
      return {
        start: new Date(year, month, 1),
        end: new Date(year, month + 1, 0),
      };

    case "year":
      return {
        start: new Date(year, 0, 1),
        end: new Date(year, 11, 31),
      };

    case "quarter": {
      /**
       * SALES TAX QUARTERS
       *
       * Q1: Mar – May
       * Q2: Jun – Aug
       * Q3: Sep – Nov
       * Q4: Dec – Feb (跨年)
       */

      // Q4 — DEC → FEB (NEXT YEAR)
      if (month === 11 || month === 0 || month === 1) {
        // December starts Q4 of CURRENT year
        const startYear = month === 11 ? year : year - 1;
        const endYear = startYear + 1;

        return {
          start: d(startYear, 11, 1), // Dec 1
          end: d(endYear, 2, 0),      // Feb last day (next year)
        };
      }

      // Q1 — MAR → MAY
      if (month >= 2 && month <= 4) {
        return {
          start: d(year, 2, 1),
          end: d(year, 5, 0),
        };
      }

      // Q2 — JUN → AUG
      if (month >= 5 && month <= 7) {
        return {
          start: d(year, 5, 1),
          end: d(year, 8, 0),
        };
      }

      // Q3 — SEP → NOV
      return {
        start: d(year, 8, 1),
        end: d(year, 11, 0),
      };
    }

    case "custom":
      return {
        start: customStartDate
          ? new Date(customStartDate)
          : new Date(year, month, 1),
        end: customEndDate
          ? new Date(customEndDate)
          : new Date(year, month + 1, 0),
      };

    default:
      return {
        start: new Date(year, month, 1),
        end: new Date(year, month + 1, 0),
      };
  }
};

  // Filter transactions by date and job
  const getFilteredTransactions = () => {
    const { start, end } = getDateRange();
    
    return transactions.filter(transaction => {
      const transactionDate = new Date(transaction.date);
      const dateMatch = transactionDate >= start && transactionDate <= end;
      const jobMatch = selectedJob === 'all' || transaction.job_id === selectedJob;
      return dateMatch && jobMatch;
    });
  };

  const filteredTransactions = getFilteredTransactions();

  // Calculate totals
  const totalIncome = filteredTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = filteredTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netProfit = totalIncome - totalExpenses;

  // Category breakdowns
  const incomeByCategory = filteredTransactions
    .filter(t => t.type === 'income')
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});

  const expensesByCategory = filteredTransactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});

  // Job-wise breakdown
  const jobBreakdown = jobs.map(job => {
    const jobTransactions = filteredTransactions.filter(t => t.job_id === job.id);
    const income = jobTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const expenses = jobTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    
    return {
      job_name: job.job_name,
      job_id: job.id,
      customer_name: job.customer_name,
      income,
      expenses,
      profit: income - expenses
    };
  }).filter(j => j.income > 0 || j.expenses > 0);

  const isLoading = transactionsLoading;

  const handleExportCSV = () => {
    const headers = ['Date', 'Type', 'Category', 'Description', 'Job', 'Customer', 'Amount'];
    const rows = filteredTransactions.map(t => [
      format(new Date(t.date), 'yyyy-MM-dd'),
      t.type,
      t.category,
      t.description,
      t.job_name || '',
      t.customer_name || '',
      t.amount.toFixed(2)
    ]);
    
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financial-report-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
  };

const handleExportPDF = () => {
  const doc = new jsPDF("landscape", "mm", "letter");
  let y = 15;

  const { start, end } = getDateRange();

  // -----------------------------
  // Helpers
  // -----------------------------
  const toNum = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };

  const normalizeMethod = (m) => {
    const s = String(m || "").toLowerCase();
    if (s.includes("cash")) return "cash";
    if (s.includes("check")) return "check";
    if (s.includes("credit") || s.includes("card")) return "credit";
    return "other";
  };

  const fmtDate = (d) => new Date(d).toLocaleDateString();

  // -----------------------------
  // Lookups
  // -----------------------------
  const jobById = {};
  (jobs || []).forEach((j) => (jobById[j.id] = j));

  // -----------------------------
  // Aggregation containers
  // -----------------------------
  const rows = [];
  const totals = { cash: 0, check: 0, credit: 0, other: 0 };
  let grandNetSales = 0;
  let grandTax = 0;
  let grandTotalPaid = 0;

  // -----------------------------
  // Build rows PER INVOICE (only if paid)
  // -----------------------------
  (invoices || []).forEach((inv) => {
    const payments = Array.isArray(inv.payments) ? inv.payments : [];

    // ✅ Only payments in range AND amount > 0
    const validPayments = payments.filter((p) => {
      const dt = new Date(p.date);
      const amt = toNum(p.amount);
      return dt >= start && dt <= end && amt > 0;
    });

    // ✅ If no real money received in the period, skip invoice entirely
    if (validPayments.length === 0) return;

    const job = jobById[inv.job_id] || {};

    const invoiceNo =
      inv.invoice_number || inv.number || inv.invoice_no || inv.invoiceNumber;

    const invoiceLabel = invoiceNo
      ? `Invoice ${invoiceNo}`
      : `Invoice ${String(inv.id || "").slice(0, 6)}`;

    const customerName = job.customer_name || inv.customer_name || "";

    // Sum paid by method
    const row = {
      label: invoiceLabel,
      customer: customerName,
      dates: [],
      cash: 0,
      check: 0,
      credit: 0,
      other: 0,
      netSales: 0,
      tax: 0,
      totalPaid: 0,
    };

    validPayments.forEach((p) => {
      const amt = toNum(p.amount);
      const method = normalizeMethod(p.method);

      row[method] += amt;
      row.totalPaid += amt;
      row.dates.push(fmtDate(p.date));

      totals[method] += amt;
      grandTotalPaid += amt;
    });

    // ✅ Allocate net & tax proportionally to what was paid (fixes partial payments)
    const invoiceTotal = toNum(inv.total);
    const invoiceTax = toNum(inv.tax_amount);
    const invoiceNet = invoiceTotal - invoiceTax;

    // Guard against divide-by-zero
    const ratio = invoiceTotal > 0 ? row.totalPaid / invoiceTotal : 0;

    row.netSales = invoiceNet > 0 ? invoiceNet * ratio : 0;
    row.tax = invoiceTax > 0 ? invoiceTax * ratio : 0;

    grandNetSales += row.netSales;
    grandTax += row.tax;

    // ✅ Final guard: if totalPaid somehow ends up 0, skip
    if (row.totalPaid <= 0) return;

    // remove duplicate dates and keep stable order
    row.dates = [...new Set(row.dates)];

    rows.push(row);
  });

  // ✅ If nothing to print
  if (rows.length === 0) {
    doc.setFontSize(14);
    doc.text("Locksmith Pro — Sales Report", 14, y);
    y += 8;
    doc.setFontSize(10);
    doc.text(
      `Period: ${start.toLocaleDateString()} – ${end.toLocaleDateString()}`,
      14,
      y
    );
    y += 10;
    doc.text("No payments found for the selected period.", 14, y);
    doc.save("sales-report.pdf");
    return;
  }

  // Optional: sort by Total Paid desc
  rows.sort((a, b) => b.totalPaid - a.totalPaid);

  // -----------------------------
  // Header
  // -----------------------------
  doc.setFontSize(14);
  doc.text("Locksmith Pro — Sales Report", 14, y);
  y += 6;

  doc.setFontSize(10);
  doc.text(
    `Period: ${start.toLocaleDateString()} – ${end.toLocaleDateString()}`,
    14,
    y
  );
  y += 10;

  // -----------------------------
  // Table Header
  // -----------------------------
  doc.setFontSize(9);
  const col = [14, 70, 95, 115, 135, 155, 180, 205, 235];

  doc.text("Invoice / Customer", col[0], y);
  doc.text("Dates Paid", col[1], y);
  doc.text("Cash", col[2], y, { align: "right" });
  doc.text("Check", col[3], y, { align: "right" });
  doc.text("Credit", col[4], y, { align: "right" });
  doc.text("Other", col[5], y, { align: "right" });
  doc.text("Net Sales", col[6], y, { align: "right" });
  doc.text("Sales Tax", col[7], y, { align: "right" });
  doc.text("Total Paid", col[8], y, { align: "right" });

  y += 4;
  doc.line(14, y, 260, y);
  y += 4;

  // -----------------------------
  // Rows
  // -----------------------------
  rows.forEach((r) => {
    if (y > 170) return; // keep one page

    const leftText = `${r.label} — ${r.customer}`;
    const wrappedLeft = doc.splitTextToSize(leftText, col[1] - col[0] - 2);

    const datesText = r.dates.join(", ");
    const wrappedDates = doc.splitTextToSize(datesText, col[2] - col[1] - 2);

    doc.text(wrappedLeft, col[0], y);
    doc.text(wrappedDates, col[1], y);

    doc.text(r.cash.toFixed(2), col[2], y, { align: "right" });
    doc.text(r.check.toFixed(2), col[3], y, { align: "right" });
    doc.text(r.credit.toFixed(2), col[4], y, { align: "right" });
    doc.text(r.other.toFixed(2), col[5], y, { align: "right" });
    doc.text(r.netSales.toFixed(2), col[6], y, { align: "right" });
    doc.text(r.tax.toFixed(2), col[7], y, { align: "right" });
    doc.text(r.totalPaid.toFixed(2), col[8], y, { align: "right" });

    const rowHeight = Math.max(wrappedLeft.length, wrappedDates.length) * 5;
    y += Math.max(6, rowHeight);
  });

  // -----------------------------
  // Totals
  // -----------------------------
  y += 2;
  doc.line(14, y, 260, y);
  y += 6;

  doc.text("TOTAL", col[0], y);
  doc.text(totals.cash.toFixed(2), col[2], y, { align: "right" });
  doc.text(totals.check.toFixed(2), col[3], y, { align: "right" });
  doc.text(totals.credit.toFixed(2), col[4], y, { align: "right" });
  doc.text(totals.other.toFixed(2), col[5], y, { align: "right" });
  doc.text(grandNetSales.toFixed(2), col[6], y, { align: "right" });
  doc.text(grandTax.toFixed(2), col[7], y, { align: "right" });
  doc.text(grandTotalPaid.toFixed(2), col[8], y, { align: "right" });

  doc.save("sales-report.pdf");
};


  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <BarChart3 className="w-8 h-8 text-blue-600" />
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Financial Reports</h1>
          </div>
          <p className="text-gray-600">View income, expenses, and profitability across jobs</p>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Report Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Time Period</Label>
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="month">This Month</SelectItem>
                    <SelectItem value="quarter">This Quarter</SelectItem>
                    <SelectItem value="year">This Year</SelectItem>
                    <SelectItem value="custom">Custom Range</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Job Filter</Label>
                <Select value={selectedJob} onValueChange={setSelectedJob}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Jobs</SelectItem>
                    {jobs.map(job => (
                      <SelectItem key={job.id} value={job.id}>
                        {job.job_name} - {job.customer_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {filterType === 'custom' && (
                <>
                  <div className="space-y-2">
                    <Label>Start Date</Label>
                    <Input
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>End Date</Label>
                    <Input
                      type="date"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                    />
                  </div>
                </>
              )}
            </div>

            <Button onClick={handleExportCSV} variant="outline" className="mt-4">
              <Download className="w-4 h-4 mr-2" />
              Export to CSV
            </Button>
            <Button onClick={handleExportPDF} className="mt-4 ml-2">
  <Download className="w-4 h-4 mr-2" />
  Export to PDF
            </Button>

          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid md:grid-cols-3 gap-4 md:gap-6 mb-6">
          <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <TrendingUp className="w-8 h-8 opacity-80" />
                <Calendar className="w-5 h-5 opacity-60" />
              </div>
              <p className="text-green-100 text-sm mb-1">Total Income</p>
              <p className="text-3xl font-bold">${totalIncome.toFixed(2)}</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <TrendingDown className="w-8 h-8 opacity-80" />
                <Calendar className="w-5 h-5 opacity-60" />
              </div>
              <p className="text-red-100 text-sm mb-1">Total Expenses</p>
              <p className="text-3xl font-bold">${totalExpenses.toFixed(2)}</p>
            </CardContent>
          </Card>

          <Card className={`bg-gradient-to-br ${netProfit >= 0 ? 'from-blue-500 to-blue-600' : 'from-orange-500 to-orange-600'} text-white`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <DollarSign className="w-8 h-8 opacity-80" />
                <Calendar className="w-5 h-5 opacity-60" />
              </div>
              <p className="text-blue-100 text-sm mb-1">Net Profit</p>
              <p className="text-3xl font-bold">${netProfit.toFixed(2)}</p>
            </CardContent>
          </Card>
        </div>

        {/* Job Breakdown */}
        {selectedJob === 'all' && jobBreakdown.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Profit by Job</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Job</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead className="text-right">Income</TableHead>
                      <TableHead className="text-right">Expenses</TableHead>
                      <TableHead className="text-right">Profit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {jobBreakdown.map((job, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{job.job_name}</TableCell>
                        <TableCell>{job.customer_name}</TableCell>
                        <TableCell className="text-right text-green-600 font-semibold">
                          ${job.income.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right text-red-600 font-semibold">
                          ${job.expenses.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge className={job.profit >= 0 ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}>
                            ${job.profit.toFixed(2)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Category Breakdown */}
        <div className="grid md:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Income by Category</CardTitle>
            </CardHeader>
            <CardContent>
              {Object.keys(incomeByCategory).length === 0 ? (
                <p className="text-gray-500 text-center py-4">No income data</p>
              ) : (
                <div className="space-y-3">
                  {Object.entries(incomeByCategory).map(([category, amount]) => (
                    <div key={category} className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                      <span className="font-medium text-gray-700 capitalize">
                        {category.replace('_', ' ')}
                      </span>
                      <span className="font-bold text-green-600">${amount.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Expenses by Category</CardTitle>
            </CardHeader>
            <CardContent>
              {Object.keys(expensesByCategory).length === 0 ? (
                <p className="text-gray-500 text-center py-4">No expense data</p>
              ) : (
                <div className="space-y-3">
                  {Object.entries(expensesByCategory).map(([category, amount]) => (
                    <div key={category} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                      <span className="font-medium text-gray-700 capitalize">
                        {category.replace('_', ' ')}
                      </span>
                      <span className="font-bold text-red-600">${amount.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Transaction History */}
        <Card>
          <CardHeader>
            <CardTitle>Transaction History ({filteredTransactions.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Job</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTransactions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                        No transactions found for the selected period
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredTransactions.map((transaction) => (
                      <TableRow key={transaction.id}>
                        <TableCell>{format(new Date(transaction.date), 'MMM d, yyyy')}</TableCell>
                        <TableCell>
                          <Badge className={
                            transaction.type === 'income' 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-red-100 text-red-700'
                          }>
                            {transaction.type}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-xs truncate">{transaction.description}</TableCell>
                        <TableCell className="text-sm text-gray-600">{transaction.job_name || '-'}</TableCell>
                        <TableCell className="text-sm text-gray-600">{transaction.customer_name || '-'}</TableCell>
                        <TableCell className={`text-right font-semibold ${
                          transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                        }`}>
                          ${transaction.amount.toFixed(2)}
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
    </div>
  );
}