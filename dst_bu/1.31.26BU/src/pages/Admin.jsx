import React, { useState } from "react";
import { api } from "@/api/apiClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  FileText,
  Database,
  Download,
  Upload,
  AlertTriangle,
  Save,
  Wrench
} from "lucide-react";
import {
  format,
  startOfMonth,
  startOfQuarter,
  startOfYear,
  endOfMonth,
  endOfQuarter,
  endOfYear
} from "date-fns";
import jsPDF from "jspdf";
import { PhoneInput } from "@/components/shared/ui/PhoneInput";
import { Badge } from "@/components/ui/badge";
import ProductsServicesManager from "../components/admin/ProductsServicesManager";

export default function Admin() {
  const [settings, setSettings] = useState({
    company_name: "",
    company_address_line_1: "",
    company_city_state_zip: "",
    company_phone: "",
    company_email: "",
    invoice_logo: "",
    tax_rate: 8.625,
    next_invoice_number: 1500
  });

  const [timeFilter, setTimeFilter] = useState("month");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [showRestoreWarning, setShowRestoreWarning] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isFixingInvoices, setIsFixingInvoices] = useState(false);
  const [fixResult, setFixResult] = useState(null);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [backupFile, setBackupFile] = useState(null);
  const [restoreMode, setRestoreMode] = useState("full");
  const [restoreStatus, setRestoreStatus] = useState(null);
  const [restoreReport, setRestoreReport] = useState(null);

  const queryClient = useQueryClient();

  // Simple static user role badge (no more api.auth.me Base44 call)
  const user = { role: "Admin" };

  // Load app settings from D1 via Worker
  const { data: appSettings } = useQuery({
    queryKey: ["app-settings"],
    queryFn: async () => {
      const results = await api.get("/app-settings");
      if (Array.isArray(results) && results.length > 0) {
        setSettings((prev) => ({
          ...prev,
          ...results[0]
        }));
        return results[0];
      }
      return null;
    }
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ["invoices"],
    queryFn: () => api.get("/invoices")
  });

  const { data: expenses = [] } = useQuery({
    queryKey: ["expenses"],
    queryFn: () => api.get("/expenses")
  });

  const saveSettingsMutation = useMutation({
    mutationFn: async (data) => {
      if (appSettings?.id) {
        return api.put(`/app-settings/${appSettings.id}`, data);
      } else {
        return api.post("/app-settings", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["app-settings"] });
      alert("Settings saved successfully!");
    },
    onError: (err) => {
      console.error("Error saving settings", err);
      alert("Failed to save settings: " + (err?.message || "Unknown error"));
    }
  });

  const getDateRange = () => {
    const now = new Date();
    switch (timeFilter) {
      case "today":
        return { start: now, end: now };
      case "month":
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case "quarter":
        return { start: startOfQuarter(now), end: endOfQuarter(now) };
      case "year":
        return { start: startOfYear(now), end: endOfYear(now) };
      case "custom":
        return {
          start: customStartDate ? new Date(customStartDate) : now,
          end: customEndDate ? new Date(customEndDate) : now
        };
      default:
        return { start: startOfMonth(now), end: endOfMonth(now) };
    }
  };

  const filterByDateRange = (items, dateField) => {
    const { start, end } = getDateRange();
    return items.filter((item) => {
      if (!item[dateField]) return false;
      const itemDate = new Date(item[dateField]);
      itemDate.setHours(0, 0, 0, 0);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);

      return itemDate >= start && itemDate <= end;
    });
  };

  const calculateSalesTax = () => {
    const filteredInvoices = filterByDateRange(invoices, "date");
    return filteredInvoices.reduce((sum, inv) => sum + (inv.tax_amount || 0), 0);
  };

  const calculateTotalSales = () => {
    const paidInvoices = filterByDateRange(
      invoices.filter((inv) => inv.status === "paid"),
      "payment_date"
    );
    return paidInvoices.reduce((sum, inv) => sum + (inv.total || 0), 0);
  };

  const calculateMaterialExpenses = () => {
    const filteredExpenses = filterByDateRange(
      expenses.filter((e) => e.category === "materials"),
      "expense_date"
    );
    return filteredExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
  };

  const calculateProfitLoss = () => {
    const income = calculateTotalSales();
    const allExpenses = filterByDateRange(expenses, "expense_date").reduce(
      (sum, exp) => sum + (exp.amount || 0),
      0
    );
    return {
      income,
      expenses: allExpenses,
      netProfit: income - allExpenses
    };
  };

const handleSaveSettings = () => {
  const cleanSettings = {
    company_name: settings.company_name || "",
    company_address_line_1: settings.company_address_line_1 || "",
    company_city_state_zip: settings.company_city_state_zip || "",
    company_phone: settings.company_phone || "",
    company_email: settings.company_email || "",
    invoice_logo: settings.invoice_logo || "",
    tax_rate: settings.tax_rate || 0,
    next_invoice_number: settings.next_invoice_number || 1,
  };

  saveSettingsMutation.mutate(cleanSettings);
};


  // ✅ New: Logo upload → Base64 → store in app_settings.invoice_logo
  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingLogo(true);

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64DataUrl = reader.result; // e.g. "data:image/png;base64,...."
      setSettings((prev) => ({
        ...prev,
        invoice_logo: base64DataUrl
      }));
      setIsUploadingLogo(false);
      alert(
        'Logo loaded. Click "Save Company Settings" to store it in the database.'
      );
    };
    reader.onerror = () => {
      console.error("Error reading logo file");
      setIsUploadingLogo(false);
      alert("Failed to read logo file. Please try again.");
    };

    reader.readAsDataURL(file);
  };

  // NOTE: Backup / Restore still use placeholder logic;
  // they will be wired fully to /api/export and /api/restore later if you want.
  const handleBackup = async () => {
    setIsBackingUp(true);
    try {
      // This will hit Worker route /api/export (API_URL + "/export")
      const response = await api.get("/export");
      const backupData = response;

      const blob = new Blob([JSON.stringify(backupData, null, 2)], {
        type: "application/json"
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Locksmith_Pro_Backup_${format(
        new Date(),
        "yyyyMMdd_HHmmss"
      )}.json`;

      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      alert("Backup completed successfully!");
    } catch (error) {
      console.error("Backup error:", error);
      alert("Backup failed. Please try again.");
    } finally {
      setIsBackingUp(false);
    }
  };

const handleServerRestore = async (file, mode) => {
  const confirm = document.getElementById("confirm-restore");

  if (!confirm || confirm.value !== "DELETE ALL DATA") {
    alert('You must type "DELETE ALL DATA" exactly.');
    return;
  }

  if (!file) {
    alert("No backup file selected.");
    return;
  }

  try {
    setIsRestoring(true);
    setRestoreStatus("Running restore…");
    setRestoreReport(null);

    const text = await file.text();
    const json = JSON.parse(text);

    if (!json.data) {
      alert("Invalid backup file. Missing 'data' field.");
      return;
    }

    const payload = {
      mode: mode || "full",
      data: json.data,
    };

    const response = await api.post("/restore", payload);

    // ✅ STORE RESULTS
    setRestoreStatus(response.message || "Restore completed");
    setRestoreReport(response.summary || {});

    setShowRestoreWarning(false);

    queryClient.invalidateQueries();

  } catch (err) {
    console.error("Restore failed:", err);
    setRestoreStatus("Restore failed");
    setRestoreReport({ error: err.message });
  } finally {
    setIsRestoring(false);
  }
};


/* =====================================================================
   PDF REPORT GENERATOR (UNCHANGED LOGIC)
   ===================================================================== */

const generatePdfReport = (title, data, fileName) => {
  const doc = new jsPDF();
  const currentDate = format(new Date(), "MMMM d, yyyy");
  const { start, end } = getDateRange();

  const dateRangeString =
    timeFilter === "custom" && customStartDate && customEndDate
      ? `${format(start, "MMM d, yyyy")} - ${format(end, "MMM d, yyyy")}`
      : `${format(start, "MMM d, yyyy")} - ${format(end, "MMM d, yyyy")}`;

  doc.setFontSize(22);
  doc.text(title, 14, 20);

  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Report Date: ${currentDate}`, 14, 28);
  doc.text(`Period: ${dateRangeString}`, 14, 33);
  doc.setTextColor(0);

  let y = 45;
  doc.line(14, y - 5, 196, y - 5);
  doc.setFontSize(12);

  if (title === "Sales Tax Summary") {
    doc.text("Total Tax Collected:", 14, y);
    doc.setFont("helvetica", "bold");
    doc.text(`$${data.toFixed(2)}`, 196, y, { align: "right" });
    doc.setFont("helvetica", "normal");

  } else if (title === "Total Sales Summary") {
    doc.text("Total Sales Revenue:", 14, y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(40, 167, 69);
    doc.text(`$${data.toFixed(2)}`, 196, y, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setTextColor(0);

  } else if (title === "Material Expenses Report") {
    doc.text("Materials Cost:", 14, y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(220, 53, 69);
    doc.text(`$${data.toFixed(2)}`, 196, y, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setTextColor(0);

  } else if (title === "Profit & Loss Statement") {
    doc.text("Total Income:", 14, y);
    doc.setTextColor(40, 167, 69);
    doc.text(`$${data.income.toFixed(2)}`, 196, y, { align: "right" });
    doc.setTextColor(0);

    y += 10;
    doc.text("Total Expenses:", 14, y);
    doc.setTextColor(220, 53, 69);
    doc.text(`$${data.expenses.toFixed(2)}`, 196, y, { align: "right" });
    doc.setTextColor(0);

    y += 15;
    doc.line(14, y - 5, 196, y - 5);

    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Net Profit/Loss:", 14, y);

    const netProfitColor =
      data.netProfit >= 0 ? [40, 167, 69] : [220, 53, 69];

    doc.setTextColor(...netProfitColor);
    doc.text(`$${data.netProfit.toFixed(2)}`, 196, y, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setTextColor(0);
  }

  doc.save(`${fileName}.pdf`);
};

  const handleExportSalesTaxPdf = () => {
    const salesTax = calculateSalesTax();
    generatePdfReport(
      "Sales Tax Summary",
      salesTax,
      `SalesTaxSummary_${format(new Date(), "yyyyMMdd")}`
    );
  };

  const handleExportTotalSalesPdf = () => {
    const totalSales = calculateTotalSales();
    generatePdfReport(
      "Total Sales Summary",
      totalSales,
      `TotalSalesSummary_${format(new Date(), "yyyyMMdd")}`
    );
  };

  const handleExportMaterialExpensesPdf = () => {
    const materialExpenses = calculateMaterialExpenses();
    generatePdfReport(
      "Material Expenses Report",
      materialExpenses,
      `MaterialExpenses_${format(new Date(), "yyyyMMdd")}`
    );
  };

  const handleExportProfitLossPdf = () => {
    const profitLossData = calculateProfitLoss();
    generatePdfReport(
      "Profit & Loss Statement",
      profitLossData,
      `ProfitLossStatement_${format(new Date(), "yyyyMMdd")}`
    );
  };

  const pl = calculateProfitLoss();

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Admin Panel</h1>
          {user && (
            <Badge variant="outline" className="text-sm">
              {user.role}
            </Badge>
          )}
        </div>

        <Tabs defaultValue="branding" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="branding">Branding &amp; Setup</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
            <TabsTrigger value="settings">App Settings</TabsTrigger>
            <TabsTrigger value="data">Data Management</TabsTrigger>
          </TabsList>

          {/* Branding & Setup Tab */}
          <TabsContent value="branding">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Company Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Company Name</Label>
                    <Input
                      value={settings.company_name || ""}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          company_name: e?.target?.value || ""
                        }))
                      }
                      placeholder="Your Company Name"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Address Line 1</Label>
                    <Input
                      value={settings.company_address_line_1 || ""}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          company_address_line_1: e?.target?.value || ""
                        }))
                      }
                      placeholder="123 Main Street"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>City, State ZIP</Label>
                    <Input
                      value={settings.company_city_state_zip || ""}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          company_city_state_zip: e?.target?.value || ""
                        }))
                      }
                      placeholder="New York, NY 10001"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Phone Number</Label>
                    <PhoneInput
                      value={settings.company_phone || ""}
                      onChange={(val) =>
                        setSettings((prev) => ({
                          ...prev,
                          company_phone: val?.target?.value || ""   // ← IMPORTANT FIX
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      value={settings.company_email || ""}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          company_email: e?.target?.value || ""
                        }))
                      }
                      placeholder="info@company.com"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Company Logo</Label>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      disabled={isUploadingLogo}
                    />
                    {isUploadingLogo && (
                      <p className="text-sm text-blue-600">Uploading logo...</p>
                    )}
                    {settings.invoice_logo && (
                      <div className="mt-2">
                        <img
                          src={settings.invoice_logo}
                          alt="Company Logo"
                          className="h-20 w-auto border rounded"
                        />
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Default Sales Tax Rate (%)</Label>
                    <Input
                      type="number"
                      step="0.001"
                      value={settings.tax_rate ?? 8.625}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          tax_rate:
                            parseFloat(e?.target?.value || "0") || 0
                        }))
                      }
                      placeholder="8.625"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Next Invoice Number</Label>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600">INV-</span>
                      <Input
                        type="number"
                        min="1"
                        step="1"
                        value={settings.next_invoice_number ?? 1500}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            next_invoice_number:
                              parseInt(e?.target?.value || "1500") ||
                              1500
                          }))
                        }
                        placeholder="1500"
                        className="flex-1"
                      />
                    </div>
                    <p className="text-xs text-gray-500">
                      The next invoice created will use this number. Adjust manually if
                      needed.
                    </p>
                  </div>

                  <Button
                    onClick={handleSaveSettings}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                    disabled={saveSettingsMutation.isLoading}
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {saveSettingsMutation.isLoading
                      ? "Saving..."
                      : "Save Company Settings"}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Reports Tab */}
          <TabsContent value="reports">
            <div className="space-y-6">
              {/* Time Filter */}
              <Card>
                <CardHeader>
                  <CardTitle>Report Time Period</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2 mb-4">
                    <Button
                      variant={timeFilter === "today" ? "default" : "outline"}
                      onClick={() => setTimeFilter("today")}
                      size="sm"
                    >
                      Today
                    </Button>
                    <Button
                      variant={timeFilter === "month" ? "default" : "outline"}
                      onClick={() => setTimeFilter("month")}
                      size="sm"
                    >
                      This Month
                    </Button>
                    <Button
                      variant={timeFilter === "quarter" ? "default" : "outline"}
                      onClick={() => setTimeFilter("quarter")}
                      size="sm"
                    >
                      This Quarter
                    </Button>
                    <Button
                      variant={timeFilter === "year" ? "default" : "outline"}
                      onClick={() => setTimeFilter("year")}
                      size="sm"
                    >
                      This Year
                    </Button>
                    <Button
                      variant={timeFilter === "custom" ? "default" : "outline"}
                      onClick={() => setTimeFilter("custom")}
                      size="sm"
                    >
                      Custom Range
                    </Button>
                  </div>

                  {timeFilter === "custom" && (
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Start Date</Label>
                        <Input
                          type="date"
                          value={customStartDate}
                          onChange={(e) =>
                            setCustomStartDate(e?.target?.value || "")
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>End Date</Label>
                        <Input
                          type="date"
                          value={customEndDate}
                          onChange={(e) =>
                            setCustomEndDate(e?.target?.value || "")
                          }
                        />
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Reports Grid */}
              <div className="grid md:grid-cols-2 gap-6">
                {/* Sales Tax Summary */}
                <Card>
                  <CardHeader>
                    <CardTitle>Sales Tax Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center py-6">
                      <p className="text-4xl font-bold text-gray-900">
                        ${calculateSalesTax().toFixed(2)}
                      </p>
                      <p className="text-sm text-gray-600 mt-2">
                        Total Tax Collected
                      </p>
                    </div>
                    <Button
                      onClick={handleExportSalesTaxPdf}
                      className="w-full bg-red-600 hover:bg-red-700"
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      Export Sales Tax PDF
                    </Button>
                  </CardContent>
                </Card>

                {/* Total Sales Summary */}
                <Card>
                  <CardHeader>
                    <CardTitle>Total Sales Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center py-6">
                      <p className="text-4xl font-bold text-green-600">
                        ${calculateTotalSales().toFixed(2)}
                      </p>
                      <p className="text-sm text-gray-600 mt-2">
                        Total Sales Revenue
                      </p>
                    </div>
                    <Button
                      onClick={handleExportTotalSalesPdf}
                      className="w-full bg-red-600 hover:bg-red-700"
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      Export Sales PDF
                    </Button>
                  </CardContent>
                </Card>

                {/* Material Expenses */}
                <Card>
                  <CardHeader>
                    <CardTitle>Material Expenses</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center py-6">
                      <p className="text-4xl font-bold text-red-600">
                        ${calculateMaterialExpenses().toFixed(2)}
                      </p>
                      <p className="text-sm text-gray-600 mt-2">
                        Materials Cost
                      </p>
                    </div>
                    <Button
                      onClick={handleExportMaterialExpensesPdf}
                      className="w-full bg-red-600 hover:bg-red-700"
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      Export Expenses PDF
                    </Button>
                  </CardContent>
                </Card>

                {/* Profit & Loss */}
                <Card>
                  <CardHeader>
                    <CardTitle>Profit &amp; Loss Statement</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Income:</span>
                        <span className="font-semibold text-green-600">
                          ${pl.income.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Expenses:</span>
                        <span className="font-semibold text-red-600">
                          ${pl.expenses.toFixed(2)}
                        </span>
                      </div>
                      <div className="border-t pt-3 flex justify-between">
                        <span className="font-bold text-gray-900">
                          Net Profit/Loss:
                        </span>
                        <span
                          className={`font-bold text-xl ${
                            pl.netProfit >= 0
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >
                          ${pl.netProfit.toFixed(2)}
                        </span>
                      </div>
                    </div>
                    <Button
                      onClick={handleExportProfitLossPdf}
                      className="w-full mt-4 bg-red-600 hover:bg-red-700"
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      Export P&amp;L PDF
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* App Settings Tab */}
          <TabsContent value="settings">
            <ProductsServicesManager />
          </TabsContent>

          {/* Data Management Tab */}
          <TabsContent value="data">
            <div className="space-y-6">
              {/* Backup */}
              <Card>
                <CardHeader>
                  <CardTitle>Data Backup</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-4">
                    Export all your business data (projects, invoices, expenses,
                    customers, etc.) as a backup file for safekeeping.
                  </p>
                  <Button
                    onClick={handleBackup}
                    className="bg-green-600 hover:bg-green-700"
                    disabled={isBackingUp}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    {isBackingUp
                      ? "Creating Backup..."
                      : "One-Click Full Data Backup"}
                  </Button>
                </CardContent>
              </Card>

              {/* Fix Sales Tax Line Items */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Wrench className="w-5 h-5 text-orange-600" />
                    Fix Invoice Sales Tax Items
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-4">
                    This will scan all invoices and remove any "Sales Tax" line
                    items that were incorrectly added as invoice items. The tax
                    will remain calculated in the totals section.
                  </p>
                  {fixResult && (
                    <div
                      className={`p-4 rounded-lg mb-4 ${
                        fixResult.success
                          ? "bg-green-50 border border-green-200"
                          : "bg-red-50 border border-red-200"
                      }`}
                    >
                      <p
                        className={
                          fixResult.success ? "text-green-800" : "text-red-800"
                        }
                      >
                        {fixResult.message}
                      </p>
                    </div>
                  )}
                  <Button
                    onClick={async () => {
                      setIsFixingInvoices(true);
                      setFixResult(null);
                      try {
                        // This still expects a backend helper; wire it later if needed
                        alert(
                          "FixSalesTaxItems is still using the old function wiring. We'll migrate this later."
                        );
                      } catch (error) {
                        setFixResult({
                          success: false,
                          message: "Error: " + error.message
                        });
                      } finally {
                        setIsFixingInvoices(false);
                      }
                    }}
                    disabled={isFixingInvoices}
                    className="bg-orange-600 hover:bg-orange-700"
                  >
                    <Wrench className="w-4 h-4 mr-2" />
                    {isFixingInvoices
                      ? "Fixing Invoices..."
                      : "Fix Sales Tax Line Items"}
                  </Button>
                </CardContent>
              </Card>

             {/* Restore */}
          <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              Data Restore (Dangerous)
            </CardTitle>
          </CardHeader>

          <CardContent>

            {/* Warning box */}
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
              <p className="text-red-800 font-semibold mb-2">⚠️ WARNING</p>
              <p className="text-red-700 text-sm">
                Restoring from a backup will permanently DELETE all current data and replace it
                with the backup data. This action cannot be undone. Always create a current backup
                before restoring.
              </p>
            </div>

            {/* Step 1 — Pick Backup File */}
            <div className="space-y-2 mb-6">
              <Label>Select Backup File (.json)</Label>
              <Input
                type="file"
                accept="application/json"
                onChange={(e) => setBackupFile(e.target.files[0] || null)}
              />
              {backupFile && (
                <p className="text-sm text-gray-600">
                  Selected: <span className="font-semibold">{backupFile.name}</span>
                </p>
              )}
            </div>

            {/* Step 2 — Choose Restore Mode */}
            <div className="space-y-2 mb-6">
              <Label>Restore Mode</Label>
              <select
                className="border rounded p-2 w-full"
                value={restoreMode}
                onChange={(e) => setRestoreMode(e.target.value)}
              >
                <option value="full">Full Restore (wipe all existing data)</option>
                <option value="merge">Merge Restore (update & insert only)</option>
              </select>
            </div>

            {/* Step 3 — Show confirmation */}
            {!showRestoreWarning ? (
              <Button
                onClick={() => setShowRestoreWarning(true)}
                variant="outline"
                className="border-red-600 text-red-600 hover:bg-red-50"
                disabled={!backupFile}
              >
                <Upload className="w-4 h-4 mr-2" />
                Restore Data From Backup
              </Button>
            ) : (
              <div className="space-y-4">

                {/* Confirm delete */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <p className="font-semibold text-yellow-900 mb-2">Confirm Restore</p>
                  <p className="text-yellow-800 text-sm">
                    Type "DELETE ALL DATA" below to confirm:
                  </p>
                  <Input
                    placeholder='Type DELETE ALL DATA'
                    className="mt-2"
                    id="confirm-restore"
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowRestoreWarning(false)}
                  >
                    Cancel
                  </Button>

                  <Button
                    className="bg-red-600 hover:bg-red-700"
                    disabled={isRestoring || !backupFile}
                    onClick={() => {
                      const confirm = document.getElementById("confirm-restore");
                      if (!confirm || confirm.value !== "DELETE ALL DATA") {
                        alert('Please type "DELETE ALL DATA" exactly.');
                        return;
                      }
                      handleServerRestore(backupFile, restoreMode);
                    }}
                  >
                    {isRestoring ? "Restoring..." : "Proceed with Restore"}
                  </Button>
                </div>
              </div>
            )}
            {/* Restore Status */}
            {restoreStatus && (
              <div className="mt-4 p-3 rounded bg-blue-50 border border-blue-200 text-sm">
                <strong>Status:</strong> {restoreStatus}
              </div>
            )}

            {/* Restore Report */}
            {restoreReport && (
              <div className="mt-4">
                <h4 className="font-semibold mb-2">Restore Summary</h4>
                <pre className="bg-gray-100 p-3 rounded text-xs overflow-auto max-h-64">
                  {JSON.stringify(restoreReport, null, 2)}
                </pre>
              </div>
            )}

          </CardContent>
        </Card>

            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
