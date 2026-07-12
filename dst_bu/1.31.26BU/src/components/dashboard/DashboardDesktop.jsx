import React from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  startOfDay,
  startOfWeek,
  startOfMonth,
  startOfYear,
  endOfDay,
  endOfWeek,
  endOfMonth,
  endOfYear,
  isWithinInterval,
} from "date-fns";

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
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function DashboardDesktop({
  user,
  invoices = [],
  jobs = [],
  customers = [],
  estimates = [],
  transactions = [],
}) {
  const navigate = useNavigate();

  async function handleOpenKeyDecoder() {
  try {
    const res = await fetch("http://localhost:45821/launch-key-decoder");
    if (!res.ok) throw new Error();
  } catch {
    alert("Key Decoder helper is not running.");
  }
}

const now = new Date();

const todayRange = {
  start: startOfDay(now),
  end: endOfDay(now),
};

const weekRange = {
  start: startOfWeek(now),
  end: endOfWeek(now),
};

const monthRange = {
  start: startOfMonth(now),
  end: endOfMonth(now),
};

const yearRange = {
  start: startOfYear(now),
  end: endOfYear(now),
};

const getQuarterRange = (date) => {
  const m = date.getMonth();
  const y = date.getFullYear();

  // Sales tax quarters
  // Q1: Mar–May
  // Q2: Jun–Aug
  // Q3: Sep–Nov
  // Q4: Dec–Feb (跨年)

  // Q4
  if (m === 11 || m === 0 || m === 1) {
    const startYear = m === 11 ? y : y - 1;
    return {
      start: new Date(startYear, 11, 1),
      end: new Date(startYear + 1, 2, 0),
    };
  }

  // Q1
  if (m >= 2 && m <= 4) {
    return { start: new Date(y, 2, 1), end: new Date(y, 5, 0) };
  }

  // Q2
  if (m >= 5 && m <= 7) {
    return { start: new Date(y, 5, 1), end: new Date(y, 8, 0) };
  }

  // Q3
  return { start: new Date(y, 8, 1), end: new Date(y, 11, 0) };
};

const quarterRange = getQuarterRange(now);

const sumPaymentsInRange = (range) => {
  let total = 0;

  invoices.forEach((inv) => {
    if (!inv.payments) return;

    let payments = [];
    try {
      payments = JSON.parse(inv.payments);
    } catch {
      return;
    }

    payments.forEach((p) => {
      if (!p.date || !p.amount) return;

      const paymentDate = new Date(p.date);
      if (isWithinInterval(paymentDate, range)) {
        total += Number(p.amount) || 0;
      }
    });
  });

  return total;
};

const todayIncome = sumPaymentsInRange(todayRange);
const weekIncome = sumPaymentsInRange(weekRange);
const monthIncome = sumPaymentsInRange(monthRange);
const yearIncome = sumPaymentsInRange(yearRange);
const quarterSales = sumPaymentsInRange(quarterRange);

  // Derived stats for compact widgets
  const unpaidInvoices = invoices.filter(
    (inv) => inv.status && inv.status.toLowerCase() !== "paid"
  ).length;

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
            <div className="mt-3 grid grid-cols-6 gap-2">
              <Button
                onClick={() =>
                  navigate(`${createPageUrl("Invoices")}?action=new`)
                }
                className="h-16 flex flex-col items-center justify-center gap-1 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white"
              >
                <DollarSign className="w-4 h-4" />
                <span>New Invoice</span>
              </Button>

              <Button
                onClick={() =>
                  navigate(`${createPageUrl("Estimates")}?action=new`)
                }
                variant="outline"
                className="h-16 flex flex-col items-center justify-center gap-1 text-xs font-medium"
              >
                <FileText className="w-4 h-4 text-purple-600" />
                <span>New Estimate</span>
              </Button>

              <Button
                onClick={() =>
                  navigate(`${createPageUrl("Jobs")}?action=new`)
                }
                variant="outline"
                className="h-16 flex flex-col items-center justify-center gap-1 text-xs font-medium"
              >
                <Shield className="w-4 h-4 text-green-600" />
                <span>New Job</span>
              </Button>

              <Button
                onClick={() =>
                  navigate(`${createPageUrl("Customers")}?action=new`)
                }
                variant="outline"
                className="h-16 flex flex-col items-center justify-center gap-1 text-xs font-medium"
              >
                <Users className="w-4 h-4 text-blue-600" />
                <span>New Customer</span>
              </Button>

              <Button
                onClick={() => navigate(createPageUrl("PurchaseOrders"))}
                variant="outline"
                className="h-16 flex flex-col items-center justify-center gap-1 text-xs font-medium"
              >
                <FileText className="w-4 h-4 text-orange-600" />
                <span>Orders</span>
              </Button>

              <Button
                onClick={() => navigate(createPageUrl("Schedule"))}
                variant="outline"
                className="h-16 flex flex-col items-center justify-center gap-1 text-xs font-medium"
              >
                <Calendar className="w-4 h-4 text-indigo-600" />
                <span>Open Schedule</span>
              </Button>
            </div>
          </div>

          {/* Income summary cards */}
          <div className="grid grid-cols-5 gap-3">
            <Card className="border border-gray-200 shadow-sm">
              <CardContent className="py-3 px-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-600">Today</p>
                    <p className="text-xl font-semibold text-gray-900 mt-1">
                      $
                      {todayIncome.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                  <div className="w-9 h-9 bg-green-100 rounded-full flex items-center justify-center">
                    <DollarSign className="w-4 h-4 text-green-700" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 shadow-sm">
              <CardContent className="py-3 px-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-600">
                      This Week
                    </p>
                    <p className="text-xl font-semibold text-gray-900 mt-1">
                      $
                      {weekIncome.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                  <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-blue-700" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 shadow-sm">
              <CardContent className="py-3 px-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-600">
                      This Month
                    </p>
                    <p className="text-xl font-semibold text-gray-900 mt-1">
                      $
                      {monthIncome.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                  <div className="w-9 h-9 bg-purple-100 rounded-full flex items-center justify-center">
                    <Calendar className="w-4 h-4 text-purple-700" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 shadow-sm">
              <CardContent className="py-3 px-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-600">
                      This Quarter
                    </p>
                    <p className="text-xl font-semibold text-gray-900 mt-1">
                      $
                      {quarterSales.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                  <div className="w-9 h-9 bg-amber-100 rounded-full flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-amber-700" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 shadow-sm">
              <CardContent className="py-3 px-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-600">
                      This Year
                    </p>
                    <p className="text-xl font-semibold text-gray-900 mt-1">
                      $
                      {yearIncome.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                  <div className="w-9 h-9 bg-indigo-100 rounded-full flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-indigo-700" />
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
              {/* Small chart placeholder */}
              <Card className="flex-1 min-h-0 border border-gray-200 shadow-sm">
                <CardHeader className="py-3 px-4 border-b border-gray-100">
                  <CardTitle className="text-sm font-semibold text-gray-900">
                    Income Overview
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3 h-full flex items-center justify-center">
                  <div className="w-full h-full flex items-center justify-center bg-gray-50 border-2 border-dashed border-gray-200 rounded-lg">
                    <div className="text-center text-xs text-gray-500">
                      <TrendingUp className="w-6 h-6 text-gray-400 mx-auto mb-1" />
                      <div>Income chart coming soon</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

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
                          {unpaidInvoices}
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
