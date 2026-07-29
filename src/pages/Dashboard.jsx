import React, { useState, useEffect } from "react";
import { api } from "@/api/apiClient"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertCircle, Clock, CheckCircle, Calendar, Users, Shield, ChevronRight, Plus, TrendingUp, DollarSign, KeyRound, Wrench, FileText, Eye, Search } from "lucide-react";
import { format, isToday, parseISO, isFuture, startOfWeek, startOfMonth, endOfMonth, startOfQuarter, startOfYear, endOfYear } from "date-fns";
import { getCurrentQuarter, getQuarterDates } from "../components/utils/salesTaxTracker";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import CustomerCombobox from "../components/customers/CustomerCombobox";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { MobilePageContainer, MobileCard, FloatingActionButton } from "@/components/shared/ui/MobilePageContainer";
import MetricCarousel from "@/components/shared/ui/MetricCarousel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BottomSheet, BottomSheetForm } from "@/components/shared/ui/BottomSheet";
import { PhoneInput } from "@/components/shared/ui/PhoneInput";
import DashboardDesktop from "../components/desktop/DashboardDesktop";
import { calculateDashboardMetrics } from "@/utils/dashboardMetrics";

const parseOrderSubtasks = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

export default function Dashboard() {
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);
    useEffect(() => {
      const onResize = () => setIsDesktop(window.innerWidth >= 1024);
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }, []);

  const [showNewJobModal, setShowNewJobModal] = useState(false);
  const [showActionNeededModal, setShowActionNeededModal] = useState(false);
  const [showJobsTodayModal, setShowJobsTodayModal] = useState(false);
  const [newJobData, setNewJobData] = useState({
    name: '',
    customer_id: '',
    customer_name: '',
    temp_customer_name: '',
    temp_customer_phone: '',
    location: '',
    description: '',
    scheduled_date: format(new Date(), "yyyy-MM-dd"),
    scheduled_time: format(new Date(), "HH:mm")
  });
  const [activeDataTab, setActiveDataTab] = useState('estimates');
  const [estimateFilter, setEstimateFilter] = useState('pending');
  const [estimateSearch, setEstimateSearch] = useState('');
  const [invoiceFilter, setInvoiceFilter] = useState('unpaid');
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('in_progress');
  const [orderSearch, setOrderSearch] = useState('');
  const [revenueView, setRevenueView] = useState('net');
  const [revenueTimeFilter, setRevenueTimeFilter] = useState('monthly');
  
  const navigate = useNavigate();
  const queryClient = useQueryClient();
    const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => api.auth.me(),
    initialData: null,
  });

  const { data: jobs, isLoading: jobsLoading } = useQuery({
    queryKey: ['jobs'],
    queryFn: () => api.get("/jobs?sort=-created_date").then(data => Array.isArray(data) ? data : []),
    initialData: [],
  });

  const { data: invoices, isLoading: invoicesLoading } = useQuery({
  queryKey: ['invoices'],
  queryFn: () => api.get("/invoices?sort=-date"),
  initialData: [],
});

const { data: scheduleEntries, isLoading: scheduleLoading } = useQuery({
  queryKey: ['schedule-entries'],
  queryFn: () => api.get("/schedule-entries?sort=scheduled_time"),
  initialData: [],
});

const { data: customers } = useQuery({
  queryKey: ['customers'],
  queryFn: () => api.get("/customers").then(data => Array.isArray(data) ? data : []),
  initialData: [],
});

const { data: estimates, isLoading: estimatesLoading } = useQuery({
  queryKey: ['quotes'],
  queryFn: () => api.get("/quotes?sort=-date"),
  initialData: [],
});

const { data: orders, isLoading: ordersLoading } = useQuery({
  queryKey: ['calendar-items'],
  queryFn: () => api.get("/calendar-items?sort=-created_date"),
  initialData: [],
});

const { data: transactions } = useQuery({
  queryKey: ['transactions'],
  queryFn: () => api.get("/transactions?sort=-date"),
  initialData: [],
});

// ✅ Unified dashboard metrics (desktop + mobile)
const dashboardMetrics = calculateDashboardMetrics({
  invoices,
  transactions,
});

const { data: appSettings } = useQuery({
  queryKey: ['app-settings'],
  queryFn: async () => {
    const results = await api.get("/app-settings");
    return results.length > 0 ? results[0] : null;
  },
});

const createJobMutation = useMutation({
  mutationFn: async (jobData) => {
    const job = await api.post("/jobs", jobData);

    const scheduledDateTime = new Date(`${jobData.scheduled_date}T${jobData.scheduled_time}`);
    await api.post("/schedule-entries", {
      job_title: jobData.job_name,
      scheduled_time: scheduledDateTime.toISOString(),
      address: jobData.job_address,
      client_name: jobData.customer_name,
      job_id_ref: job.id,
      alarm_enabled: true,
      alarm_offset_mins: 30,
      technician_ref: user?.id || '',
      entry_type: 'client_job',
      notes: jobData.job_nature || ''
    });

    return job;   // ✅ RETURN MUST BE HERE, INSIDE mutationFn
  },

  onSuccess: (job) => {
    queryClient.invalidateQueries({ queryKey: ['jobs'] });
    queryClient.invalidateQueries({ queryKey: ['schedule-entries'] });
    setShowNewJobModal(false);
    setNewJobData({
      name: '',
      customer_id: '',
      customer_name: '',
      temp_customer_name: '',
      temp_customer_phone: '',
      location: '',
      description: '',
      scheduled_date: format(new Date(), "yyyy-MM-dd"),
      scheduled_time: format(new Date(), "HH:mm")
    });

    alert(`✅ Job Created Successfully!\n\n"${job.job_name}" has been added to your schedule.\n\nNext Steps:\n1. View the job to add billable items\n2. Create an invoice when ready\n\nNavigating to Job Details...`);

    window.location.href = `${createPageUrl("Jobs")}?id=${job.id}`;
  }
});


  const getFilteredEstimates = () => {
    let filtered = [...estimates];

    switch (estimateFilter) {
      case 'pending':
        filtered = filtered.filter(e => e.status === 'draft' || e.status === 'sent');
        break;
      case 'accepted':
        filtered = filtered.filter(e => e.status === 'accepted');
        break;
      case 'rejected':
        filtered = filtered.filter(e => e.status === 'declined' || e.status === 'expired');
        break;
      default:
        break;
    }

    if (estimateSearch.trim()) {
      const searchLower = estimateSearch.toLowerCase();
      filtered = filtered.filter(e => 
        e.quote_number?.toLowerCase().includes(searchLower) ||
        e.customer_name?.toLowerCase().includes(searchLower) ||
        e.job_location_name?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  };

  const getFilteredInvoices = () => {
    let filtered = [...invoices];

    switch (invoiceFilter) {
      case 'unpaid':
        filtered = filtered.filter(inv => inv.status === 'sent' || inv.status === 'draft');
        break;
      case 'overdue':
        filtered = filtered.filter(inv => inv.status === 'overdue');
        break;
      case 'paid':
        filtered = filtered.filter(inv => inv.status === 'paid');
        break;
      default:
        break;
    }

    if (invoiceSearch.trim()) {
      const searchLower = invoiceSearch.toLowerCase();
      filtered = filtered.filter(inv => 
        inv.invoice_number?.toLowerCase().includes(searchLower) ||
        inv.customer_name?.toLowerCase().includes(searchLower) ||
        inv.job_location_name?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  };

  const getFilteredOrders = () => {
    let filtered = orders.filter(item => item.task_type === 'order');

    switch (orderFilter) {
      case 'in_progress':
        filtered = filtered.filter(o => o.status === 'todo' || o.status === 'in_progress');
        break;
      case 'delayed':
        filtered = filtered.filter(o => {
          const subtasks = parseOrderSubtasks(o.order_subtasks);
          if (subtasks.length === 0) return false;
          return subtasks.some(st => st.status === 'ordered' && st.expected_delivery_date && new Date(st.expected_delivery_date) < new Date());
        });
        break;
      case 'received':
        filtered = filtered.filter(o => o.status === 'completed');
        break;
      default:
        break;
    }

    if (orderSearch.trim()) {
      const searchLower = orderSearch.toLowerCase();
      filtered = filtered.filter(o => 
        o.title?.toLowerCase().includes(searchLower) ||
        o.customer_name?.toLowerCase().includes(searchLower) ||
        o.job_name?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'accepted':
        return 'bg-green-100 text-green-700';
      case 'declined':
      case 'expired':
        return 'bg-red-100 text-red-700';
      case 'sent':
        return 'bg-blue-100 text-blue-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getInvoiceStatusBadgeClass = (status) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-700';
      case 'overdue':
        return 'bg-red-100 text-red-700';
      case 'sent':
        return 'bg-blue-100 text-blue-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getOrderStatusBadgeClass = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-700';
      case 'in_progress':
      case 'todo':
        return 'bg-blue-100 text-blue-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getRevenueChartData = () => {
    const now = new Date();
    let data = [];

    switch (revenueTimeFilter) {
      case 'ytd': {
        const yearStart = startOfYear(now);
        const months = [];
        for (let i = 0; i <= now.getMonth(); i++) {
          const monthDate = new Date(now.getFullYear(), i, 1);
          const monthStart = startOfMonth(monthDate);
          const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0, 23, 59, 59, 999);

          const income = transactions
            .filter(t => t.type === 'income' && new Date(t.date) >= monthStart && new Date(t.date) <= monthEnd)
            .reduce((sum, t) => sum + (t.amount || 0), 0);

          const expenses = transactions
            .filter(t => t.type === 'expense' && new Date(t.date) >= monthStart && new Date(t.date) <= monthEnd)
            .reduce((sum, t) => sum + (t.amount || 0), 0);

          months.push({
            period: format(monthStart, 'MMM'),
            income: parseFloat((income / 1000).toFixed(2)),
            expenses: parseFloat((expenses / 1000).toFixed(2)),
            net: parseFloat(((income - expenses) / 1000).toFixed(2))
          });
        }
        data = months;
        break;
      }

      case 'monthly': {
        const months = [];
        for (let i = 11; i >= 0; i--) {
          const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const monthStart = startOfMonth(date);
          const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0, 23, 59, 59, 999);

          const income = transactions
            .filter(t => t.type === 'income' && new Date(t.date) >= monthStart && new Date(t.date) <= monthEnd)
            .reduce((sum, t) => sum + (t.amount || 0), 0);

          const expenses = transactions
            .filter(t => t.type === 'expense' && new Date(t.date) >= monthStart && new Date(t.date) <= monthEnd)
            .reduce((sum, t) => sum + (t.amount || 0), 0);

          months.push({
            period: format(monthStart, 'MMM yy'),
            income: parseFloat((income / 1000).toFixed(2)),
            expenses: parseFloat((expenses / 1000).toFixed(2)),
            net: parseFloat(((income - expenses) / 1000).toFixed(2))
          });
        }
        data = months;
        break;
      }

      case 'quarterly': {
        const quarters = [];
        for (let i = 7; i >= 0; i--) {
          const date = new Date(now.getFullYear(), now.getMonth() - (i * 3), 1);
          const quarterStart = startOfQuarter(date);
          const quarterEnd = new Date(quarterStart.getFullYear(), quarterStart.getMonth() + 3, 0, 23, 59, 59, 999);

          const income = transactions
            .filter(t => t.type === 'income' && new Date(t.date) >= quarterStart && new Date(t.date) <= quarterEnd)
            .reduce((sum, t) => sum + (t.amount || 0), 0);

          const expenses = transactions
            .filter(t => t.type === 'expense' && new Date(t.date) >= quarterStart && new Date(t.date) <= quarterEnd)
            .reduce((sum, t) => sum + (t.amount || 0), 0);

          const q = Math.floor(quarterStart.getMonth() / 3) + 1;
          quarters.push({
            period: `Q${q} '${quarterStart.getFullYear().toString().slice(2)}`,
            income: parseFloat((income / 1000).toFixed(2)),
            expenses: parseFloat((expenses / 1000).toFixed(2)),
            net: parseFloat(((income - expenses) / 1000).toFixed(2))
          });
        }
        data = quarters;
        break;
      }

      case 'yearly': {
        const years = [];
        for (let i = 4; i >= 0; i--) {
          const year = now.getFullYear() - i;
          const yearStart = new Date(year, 0, 1);
          const yearEnd = new Date(year, 11, 31, 23, 59, 59, 999);

          const income = transactions
            .filter(t => t.type === 'income' && new Date(t.date) >= yearStart && new Date(t.date) <= yearEnd)
            .reduce((sum, t) => sum + (t.amount || 0), 0);

          const expenses = transactions
            .filter(t => t.type === 'expense' && new Date(t.date) >= yearStart && new Date(t.date) <= yearEnd)
            .reduce((sum, t) => sum + (t.amount || 0), 0);

          years.push({
            period: year.toString(),
            income: parseFloat((income / 1000).toFixed(2)),
            expenses: parseFloat((expenses / 1000).toFixed(2)),
            net: parseFloat(((income - expenses) / 1000).toFixed(2))
          });
        }
        data = years;
        break;
      }

      default:
        return [];
    }

    return data;
  };

  const filteredEstimates = getFilteredEstimates();
  const filteredInvoices = getFilteredInvoices();
  const filteredOrders = getFilteredOrders();
  const revenueChartData = getRevenueChartData();

  const monthlyIncomeData = React.useMemo(() => {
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
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const data = months.map(month => ({ month, revenue: 0 }));
    const now = new Date();

    invoices.forEach(inv => {
      parsePayments(inv).forEach(p => {
        if (!p.date || !p.amount) return;
        const d = new Date(p.date);
        if (d.getFullYear() !== now.getFullYear()) return;
        data[d.getMonth()].revenue += toNumber(p.amount);
      });
    });

    return data;
  }, [invoices]);

  const allTodaysScheduleEntries = scheduleEntries.filter(entry => {
    if (!entry.scheduled_time) return false;
    try {
      return isToday(parseISO(entry.scheduled_time));
    } catch {
      return false;
    }
  });

  const jobsToday = allTodaysScheduleEntries.length;

  const uninvoicedJobs = jobs.filter(j => 
    j.status === 'completed' && (!j.invoice_id || j.invoice_id === '')
  );
  const actionNeededCount = uninvoicedJobs.length;

  const upcomingJobs = scheduleEntries.filter(entry => {
    if (!entry.scheduled_time) return false;
    try {
      const entryTime = parseISO(entry.scheduled_time);
      return isFuture(entryTime) || isToday(entryTime);
    } catch {
      return false;
    }
  }).sort((a, b) => new Date(a.scheduled_time) - new Date(b.scheduled_time));

  const nextUpTime = upcomingJobs.length > 0 
    ? format(parseISO(upcomingJobs[0].scheduled_time), 'h:mm a')
    : 'Clear';

  const pendingRevenue = invoices
    .filter(inv => inv.status === 'sent' && (inv.amount_paid || 0) < (inv.total || 0))
    .reduce((sum, inv) => sum + ((inv.total || 0) - (inv.amount_paid || 0)), 0);

  const todaysSchedule = allTodaysScheduleEntries
    .sort((a, b) => new Date(a.scheduled_time) - new Date(b.scheduled_time))
    .slice(0, 3);

  const isLoading = jobsLoading || invoicesLoading || scheduleLoading || estimatesLoading || ordersLoading;

  const handleStartNewJob = () => {
    setNewJobData({
      name: '',
      customer_id: '',
      customer_name: '',
      temp_customer_name: '',
      temp_customer_phone: '',
      location: '',
      description: '',
      scheduled_date: format(new Date(), "yyyy-MM-dd"),
      scheduled_time: format(new Date(), "HH:mm")
    });
    setShowNewJobModal(true);
  };

  async function handleOpenKeyDecoder() {
  try {
    const res = await fetch("http://localhost:45821/launch-key-decoder");
    if (!res.ok) throw new Error();
  } catch {
    alert("Key Decoder helper is not running.");
  }
}

  const handleNewJobSubmit = (e) => {
    e.preventDefault();
    const selectedCustomer = customers.find(c => c.id === newJobData.customer_id);
    
    createJobMutation.mutate({
      job_name: newJobData.name,
      job_address: newJobData.location,
      job_nature: newJobData.description,
      customer_id: newJobData.customer_id || '',
      scheduled_date: newJobData.scheduled_date,
      scheduled_time: newJobData.scheduled_time,
      customer_name: selectedCustomer?.payee || newJobData.customer_name || '',
      customer_email: selectedCustomer?.email || '',
      customer_phone: selectedCustomer?.work_phone || selectedCustomer?.mobile_phone || '',
      customer_address: newJobData.location || '',
      temp_customer_name: !newJobData.customer_id ? newJobData.temp_customer_name : '',
      temp_customer_phone: !newJobData.customer_id ? newJobData.temp_customer_phone : '',
      status: 'scheduled'
    });
  };

  React.useEffect(() => {
    const selectedCustomer = customers.find(c => c.id === newJobData.customer_id);
    if (selectedCustomer) {
      const addressParts = [
        selectedCustomer.street,
        selectedCustomer.city,
        selectedCustomer.state,
        selectedCustomer.zip
      ].filter(Boolean);
      const fullAddress = addressParts.join(', ');

      setNewJobData(prev => ({
        ...prev,
        customer_name: selectedCustomer.payee || '',
        location: fullAddress || prev.location
      }));
    }
  }, [newJobData.customer_id, customers]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600" />
      </div>
    );
  }

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  // Render desktop dashboard on large screens
  if (isDesktop) {
    return (
      <DashboardDesktop
        user={user}
        invoices={invoices}
        jobs={jobs}
        customers={customers}
        estimates={estimates}
        transactions={transactions}
        appSettings={appSettings}
      />
    );
  }

  // Render mobile dashboard on small/medium screens
  return (
    <MobilePageContainer>
      {/* Hero Header - Locksmith Professional Theme (Compact Mobile) */}
      <div 
        className="rounded-2xl p-4 md:p-8 text-white shadow-xl mb-4 md:mb-6 border border-white/10"
        style={{ background: 'linear-gradient(to right, #1A2C42, #34495E)' }}
      >
        <div className="flex items-center gap-3">
          <div 
            className="w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center"
            style={{ background: 'linear-gradient(to bottom right, #FFD700, #DAA520)' }}
          >
            <KeyRound className="w-5 h-5 md:w-7 md:h-7 text-white" />
          </div>
          <div>
            <h1 className="text-xl md:text-3xl font-bold">
              {getGreeting()}, {user?.full_name?.split(' ')[0] || 'there'}!
            </h1>
            <p className="text-xs md:text-sm" style={{ color: '#c0c0c0' }}>
              {format(new Date(), 'MMM d')}
            </p>
          </div>
        </div>
      </div>
      
      {/* Metric Carousel - Mobile Only (Replaces Summary Cards) */}
      <div className="mb-4 md:hidden">
        <MetricCarousel metrics={dashboardMetrics} />
      </div>
      
      {/* Global Search Bar - Desktop Only (Hidden on Mobile) */}
      <div className="mb-6 hidden md:block">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search customers, invoices, jobs..."
            onClick={() => {
              const searchButton = document.querySelector('[data-global-search]');
              if (searchButton) searchButton.click();
            }}
            readOnly
            className="pl-10 h-11 cursor-pointer bg-white"
          />
        </div>
      </div>
      
      {/* Summary Cards - Desktop Only (Hidden on Mobile) */}
<div className="mb-6 px-2 hidden md:block">
  <h2 className="text-lg font-bold text-gray-900 mb-4">Summary</h2>
  <div className="flex flex-col gap-4">
    
    {/* This Month - Fixed Data */}
    <MobileCard className="bg-white border border-gray-100 shadow-lg w-full">
      <CardContent className="p-5">
        <p className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-1">This Month</p>
        <p className="text-2xl font-bold text-gray-900">
          ${dashboardMetrics.monthPaid?.toFixed(2)}
        </p>
        <p className="text-[11px] text-gray-500 mt-2">
          Receivables: <span className="font-semibold text-red-500">${dashboardMetrics.receivables.toFixed(2)}</span>
        </p>
      </CardContent>
    </MobileCard>
    
    {/* This Year */}
    <MobileCard className="bg-white border border-gray-100 shadow-lg w-full">
      <CardContent className="p-5">
        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">This Year</p>
        <p className="text-2xl font-bold text-gray-900">
          ${dashboardMetrics.yearPaid.toFixed(2)}
        </p>
      </CardContent>
    </MobileCard>

    {/* Payments Breakdown - Clean List */}
    <MobileCard className="bg-gray-50 border-0 shadow-inner w-full">
      <CardContent className="p-5">
        <p className="text-xs font-bold text-gray-500 uppercase mb-3">Payment Methods</p>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Cash:</span>
            <span className="font-bold">${(dashboardMetrics.paymentBreakdown.cash || 0).toFixed(0)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Card:</span>
            <span className="font-bold">${(dashboardMetrics.paymentBreakdown.credit_card || 0).toFixed(0)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Check:</span>
            <span className="font-bold">${(dashboardMetrics.paymentBreakdown.check || 0).toFixed(0)}</span>
          </div>
        </div>
      </CardContent>
    </MobileCard>

  </div>
</div>
      {/* Quick Actions - Compact Colored Cards */}
      <div className="mb-6">
        <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-4 px-1">Quick Actions</h2>
        <div
          className="grid grid-flow-col auto-cols-[minmax(200px,68vw)] overflow-x-auto snap-x snap-mandatory gap-3 pb-4 px-2 touch-pan-x [&>*]:snap-center"
          style={{ WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' }}
        >
          {/* 1. Customers */}
          <MobileCard
            onClick={() => navigate(createPageUrl("Customers"))}
            className="!p-3 border border-white/20 shadow-md hover:shadow-lg min-h-[70px] active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, #2563EB 0%, #1E3A8A 100%)' }}
          >
            <CardContent className="flex flex-col items-center justify-center h-full p-0">
              <Users className="w-6 h-6 mb-1 text-white" />
              <p className="text-xs font-bold text-white text-center">Customers</p>
              <p className="text-[10px] text-white/80 text-center">{customers.length} clients</p>
            </CardContent>
          </MobileCard>

          {/* 2. Invoices */}
          <MobileCard
            onClick={() => navigate(createPageUrl("Invoices"))}
            className="!p-3 border border-white/20 shadow-md hover:shadow-lg min-h-[70px] active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, #10B981 0%, #047857 100%)' }}
          >
            <CardContent className="flex flex-col items-center justify-center h-full p-0">
              <DollarSign className="w-6 h-6 mb-1 text-white" />
              <p className="text-xs font-bold text-white text-center">Invoices</p>
              <p className="text-[10px] text-white/80 text-center">{invoices.length} invoices</p>
            </CardContent>
          </MobileCard>

          {/* 3. Estimates */}
          <MobileCard
            onClick={() => navigate(createPageUrl("Estimates"))}
            className="!p-3 border border-white/20 shadow-md hover:shadow-lg min-h-[70px] active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, #F59E0B 0%, #B45309 100%)' }}
          >
            <CardContent className="flex flex-col items-center justify-center h-full p-0">
              <FileText className="w-6 h-6 mb-1 text-white" />
              <p className="text-xs font-bold text-white text-center">Estimates</p>
              <p className="text-[10px] text-white/80 text-center">{estimates.length} quotes</p>
            </CardContent>
          </MobileCard>

          {/* 4. Jobs */}
          <MobileCard
            onClick={() => navigate(createPageUrl("Jobs"))}
            className="!p-3 border border-white/20 shadow-md hover:shadow-lg min-h-[70px] active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)' }}
          >
            <CardContent className="flex flex-col items-center justify-center h-full p-0">
              <Shield className="w-6 h-6 mb-1 text-white" />
              <p className="text-xs font-bold text-white text-center">Jobs</p>
              <p className="text-[10px] text-white/80 text-center">{jobs.length} jobs</p>
            </CardContent>
          </MobileCard>

          {/* New Task */}
          <MobileCard
            onClick={() => navigate(`${createPageUrl("Tasks")}?action=new`)}
            className="!p-3 border border-white/20 shadow-md hover:shadow-lg min-h-[70px] active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)' }}
          >
            <CardContent className="flex flex-col items-center justify-center h-full p-0">
              <Plus className="w-6 h-6 mb-1 text-white" />
              <p className="text-xs font-bold text-white text-center">New Task</p>
            </CardContent>
          </MobileCard>

          {/* Place Order */}
          <MobileCard
            onClick={() => {
              navigate(`${createPageUrl("Tasks")}?action=new&type=order`);
            }}
            className="!p-3 border border-white/20 shadow-md hover:shadow-lg min-h-[70px] active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, #06B6D4 0%, #0891B2 100%)' }}
          >
            <CardContent className="flex flex-col items-center justify-center h-full p-0">
              <Wrench className="w-6 h-6 mb-1 text-white" />
              <p className="text-xs font-bold text-white text-center">Place Order</p>
            </CardContent>
          </MobileCard>

          {/* Key Decoder */}
          <MobileCard
            onClick={handleOpenKeyDecoder}
            className="!p-3 border border-white/20 shadow-md hover:shadow-lg min-h-[70px] active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, #475569 0%, #1E293B 100%)' }}
          >
            <CardContent className="flex flex-col items-center justify-center h-full p-0">
              <KeyRound className="w-6 h-6 mb-1 text-white" />
              <p className="text-xs font-bold text-white text-center">Key Decoder</p>
            </CardContent>
          </MobileCard>

          {/* Jobs Today */}
          <MobileCard
            onClick={() => setShowJobsTodayModal(true)}
            className="!p-3 border border-white/20 shadow-md hover:shadow-lg min-h-[70px] active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, #EC4899 0%, #BE185D 100%)' }}
          >
            <CardContent className="flex flex-col items-center justify-center h-full p-0">
              <Calendar className="w-6 h-6 mb-1 text-white" />
              <p className="text-xl font-bold mb-0.5 text-white">{jobsToday}</p>
              <p className="text-[10px] text-white/80 text-center">Jobs Today</p>
            </CardContent>
          </MobileCard>

          {/* Action Needed */}
          <MobileCard
            onClick={() => setShowActionNeededModal(true)}
            className="!p-3 border border-white/20 shadow-md hover:shadow-lg min-h-[70px] active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)' }}
          >
            <CardContent className="flex flex-col items-center justify-center h-full p-0">
              <AlertCircle className="w-6 h-6 mb-1 text-white" />
              <p className="text-xl font-bold mb-0.5 text-white">{actionNeededCount}</p>
              <p className="text-[10px] text-white/80 text-center">Action Needed</p>
            </CardContent>
          </MobileCard>

          {/* Next Up */}
          <MobileCard
            className="!p-3 border border-white/20 shadow-md hover:shadow-lg min-h-[70px] active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, #6366F1 0%, #4338CA 100%)' }}
          >
            <CardContent className="flex flex-col items-center justify-center h-full p-0">
              <Clock className="w-6 h-6 mb-1 text-white" />
              <p className="text-xl font-bold mb-0.5 text-white">{nextUpTime}</p>
              <p className="text-[10px] text-white/80 text-center">Next Up</p>
            </CardContent>
          </MobileCard>

          {/* Pending Revenue */}
          <MobileCard
            className="!p-3 border border-white/20 shadow-md hover:shadow-lg min-h-[70px] active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, #14B8A6 0%, #0F766E 100%)' }}
          >
            <CardContent className="flex flex-col items-center justify-center h-full p-0">
              <DollarSign className="w-6 h-6 mb-0.5 text-white" />
              <p className="text-xl font-bold mb-0.5 text-white">
                ${pendingRevenue >= 1000 ? `${(pendingRevenue / 1000).toFixed(1)}k` : pendingRevenue.toFixed(0)}
              </p>
              <p className="text-[10px] text-white/80 text-center">Pending Revenue</p>
            </CardContent>
          </MobileCard>
        </div>
      </div>

      {/* Income Overview Chart - Mobile */}
      <div className="mb-6 px-2">
        <Card className="border border-gray-200 shadow-sm" style={{ height: '220px' }}>
          <div className="py-2 px-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-900">Income Overview</h3>
          </div>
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
      </div>

      {/* Action Items - Locksmith Theme */}
      <div>
        <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-4 px-1">Action Items</h2>
        
        <div className="space-y-3">
          {uninvoicedJobs.length > 0 && (
            <MobileCard className="border-l-4 border-red-500 overflow-hidden bg-white border border-gray-200 shadow-md">
              <div className="bg-red-50 px-4 py-3 border-b border-red-100">
                <h3 className="font-semibold text-red-900 text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  Uninvoiced Jobs - Action Required
                </h3>
              </div>
              <div className="divide-y divide-gray-100">
                {uninvoicedJobs.map((job) => (
                  <Link 
                    key={job.id} 
                    to={`${createPageUrl("Jobs")}?id=${job.id}`}
                    className="flex items-center justify-between px-4 py-4 hover:bg-gray-50 active:bg-gray-100 transition-colors tap-highlight"
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="flex-shrink-0 w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                        <Shield className="w-6 h-6 text-red-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 truncate text-base">{job.job_name}</p>
                        <p className="text-sm text-gray-600 truncate">{job.customer_name}</p>
                        <Badge className="mt-2 bg-red-100 text-red-700 hover:bg-red-100">
                          Needs Invoice
                        </Badge>
                      </div>
                    </div>
                    <ChevronRight className="w-6 h-6 text-gray-400 flex-shrink-0" />
                  </Link>
                ))}
              </div>
            </MobileCard>
          )}

          {todaysSchedule.length > 0 && (
            <MobileCard className="border-l-4 border-blue-500 overflow-hidden bg-white border border-gray-200 shadow-md">
              <div className="bg-blue-50 px-4 py-3 border-b border-blue-100">
                <h3 className="font-semibold text-blue-900 text-sm flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Today's Schedule
                </h3>
              </div>
              <div className="divide-y divide-gray-100">
                {todaysSchedule.map((entry) => (
                  <Link 
                    key={entry.id} 
                    to={createPageUrl("Schedule")}
                    className="flex items-center justify-between px-4 py-4 hover:bg-gray-50 active:bg-gray-100 transition-colors tap-highlight"
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                        <Clock className="w-6 h-6" style={{ color: '#FFD700' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-semibold" style={{ color: '#FFD700' }}>
                            {format(parseISO(entry.scheduled_time), 'h:mm a')}
                          </p>
                          <span className="text-gray-400">•</span>
                          <p className="font-semibold truncate text-base" style={{ color: '#1A2C42' }}>{entry.job_title}</p>
                        </div>
                        {entry.client_name && (
                          <p className="text-sm truncate" style={{ color: '#36454F' }}>{entry.client_name}</p>
                        )}
                        {entry.address && (
                          <p className="text-xs text-gray-500 truncate mt-1">{entry.address}</p>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-6 h-6 text-gray-400 flex-shrink-0" />
                  </Link>
                ))}
              </div>
            </MobileCard>
          )}

          {uninvoicedJobs.length === 0 && todaysSchedule.length === 0 && (
            <MobileCard className="p-8 text-center bg-white border border-gray-200 shadow-md">
              <div 
                className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center"
                style={{ background: 'linear-gradient(to bottom right, #FFD700, #DAA520)' }}
              >
                <CheckCircle className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-1 text-base">All Caught Up!</h3>
              <p className="text-gray-600 text-sm">No urgent action items at the moment.</p>
            </MobileCard>
          )}
        </div>
      </div>



      {/* Start New Job Bottom Sheet */}
      <BottomSheet
        open={showNewJobModal}
        onOpenChange={(open) => {
          if (!open) {
            setShowNewJobModal(false);
            setNewJobData({
              name: '',
              customer_id: '',
              customer_name: '',
              temp_customer_name: '',
              temp_customer_phone: '',
              location: '',
              description: '',
              scheduled_date: format(new Date(), "yyyy-MM-dd"),
              scheduled_time: format(new Date(), "HH:mm")
            });
          }
        }}
        title="Start New Job"
        onSubmit={() => {
          document.getElementById('new-job-form').requestSubmit();
        }}
        onCancel={() => {
          setShowNewJobModal(false);
          setNewJobData({
            name: '',
            customer_id: '',
            customer_name: '',
            temp_customer_name: '',
            temp_customer_phone: '',
            location: '',
            description: '',
            scheduled_date: format(new Date(), "yyyy-MM-dd"),
            scheduled_time: format(new Date(), "HH:mm")
          });
        }}
        submitLabel="Save Job"
        isSubmitting={createJobMutation.isLoading}
      >
        <BottomSheetForm 
          id="new-job-form"
          onSubmit={handleNewJobSubmit}
        >
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
            <p className="text-sm text-gray-800">
              <strong>📋 What happens next:</strong>
            </p>
            <ul className="text-sm text-gray-700 mt-2 space-y-1 ml-4 list-disc">
              <li>Job is saved and added to your schedule</li>
              <li>You'll see the Job Detail page where you can:</li>
              <li className="ml-4">• Add billable items (products & services)</li>
              <li className="ml-4">• Add tasks and notes</li>
              <li className="ml-4">• Create an invoice when ready</li>
            </ul>
          </div>

          <div className="space-y-2">
            <Label className="text-base">Customer <span className="text-gray-400 text-xs">(optional)</span></Label>
            <CustomerCombobox
              customers={customers}
              value={newJobData.customer_id}
              onValueChange={(value) => setNewJobData({ ...newJobData, customer_id: value })}
            />
            <p className="text-xs text-gray-500">Leave empty for quick scheduling</p>
          </div>

          {/* Quick schedule fields when no customer selected */}
          {!newJobData.customer_id && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-3">
              <p className="text-xs text-amber-700 font-medium">Quick Schedule - Add customer later</p>
              <div className="space-y-2">
                <Label className="text-sm">Contact Name</Label>
                <Input
                  value={newJobData.temp_customer_name}
                  onChange={(e) => setNewJobData({ ...newJobData, temp_customer_name: e.target.value })}
                  placeholder="Customer or contact name"
                  className="h-10"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm">Contact Phone</Label>
                <PhoneInput
                  value={newJobData.temp_customer_phone}
                  onChange={(e) => setNewJobData({ ...newJobData, temp_customer_phone: e.target.value })}
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label className="text-base">Job Title *</Label>
            <Input
              value={newJobData.name}
              onChange={(e) => setNewJobData({ ...newJobData, name: e.target.value })}
              placeholder="e.g., Install New Lock System"
              required
              className="h-12 text-base"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-base">Job Location *</Label>
            <Input
              value={newJobData.location}
              onChange={(e) => setNewJobData({ ...newJobData, location: e.target.value })}
              placeholder="Full address"
              required
              className="h-12 text-base"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-base">Job Description</Label>
            <Textarea
              value={newJobData.description}
              onChange={(e) => setNewJobData({ ...newJobData, description: e.target.value })}
              placeholder="Describe the work to be done..."
              rows={3}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-base">Service Date *</Label>
              <Input
                type="date"
                value={newJobData.scheduled_date}
                onChange={(e) => setNewJobData({ ...newJobData, scheduled_date: e.target.value })}
                required
                className="h-12 text-base"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-base">Service Time *</Label>
              <Input
                type="time"
                value={newJobData.scheduled_time}
                onChange={(e) => setNewJobData({ ...newJobData, scheduled_time: e.target.value })}
                required
                className="h-12 text-base"
              />
            </div>
          </div>
        </BottomSheetForm>
      </BottomSheet>

      {/* Action Needed Modal */}
      <Dialog open={showActionNeededModal} onOpenChange={setShowActionNeededModal}>
        <DialogContent className="max-w-lg mx-4 max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <AlertCircle className="w-6 h-6 text-red-600" />
              Jobs Needing Invoice
            </DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            {uninvoicedJobs.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
                <p className="text-gray-600">All jobs are invoiced!</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {uninvoicedJobs.map((job) => (
                  <Link
                    key={job.id}
                    to={`${createPageUrl("Jobs")}?id=${job.id}`}
                    className="block bg-white border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors active:bg-gray-100 tap-highlight"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                        <Shield className="w-5 h-5 text-red-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900">{job.job_name}</p>
                        <p className="text-sm text-gray-600 mt-1">{job.customer_name}</p>
                        {job.completion_time && (
                          <p className="text-xs text-gray-500 mt-1">
                            Completed: {format(parseISO(job.completion_time), 'MMM d, yyyy h:mm a')}
                          </p>
                        )}
                        <Badge className="mt-2 bg-red-100 text-red-700">
                          Needs Invoice
                        </Badge>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Jobs Today Modal */}
      <Dialog open={showJobsTodayModal} onOpenChange={setShowJobsTodayModal}>
        <DialogContent className="max-w-lg mx-4 max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Calendar className="w-6 h-6 text-blue-600" />
              Today's Schedule
            </DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            {allTodaysScheduleEntries.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-600">No jobs scheduled for today</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {allTodaysScheduleEntries
                  .sort((a, b) => new Date(a.scheduled_time) - new Date(b.scheduled_time))
                  .map((entry) => (
                    <Link
                      key={entry.id}
                      to={createPageUrl("Schedule")}
                      className="block bg-white border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors active:bg-gray-100 tap-highlight"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <Clock className="w-5 h-5" style={{ color: '#FFD700' }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-bold text-lg" style={{ color: '#FFD700' }}>
                              {format(parseISO(entry.scheduled_time), 'h:mm a')}
                            </p>
                          </div>
                          <p className="font-semibold" style={{ color: '#1A2C42' }}>{entry.job_title}</p>
                          {entry.client_name && (
                            <p className="text-sm" style={{ color: '#36454F' }}>{entry.client_name}</p>
                          )}
                          {entry.address && (
                            <p className="text-xs text-gray-500 mt-1">{entry.address}</p>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </MobilePageContainer>
  );
}