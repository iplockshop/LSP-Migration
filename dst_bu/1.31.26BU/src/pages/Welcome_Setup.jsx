import React, { useState, useEffect, useRef } from "react";
import { api } from "@/api/apiClient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Upload,
  Loader2,
  KeyRound,
  CheckCircle,
  AlertTriangle,
  Database,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Welcome_Setup() {
  const [formData, setFormData] = useState({
    company_name: "",
    company_phone: "",
    company_address_line_1: "",
    company_city_state_zip: "",
    company_email: "",
    tax_rate: 8.625,
    invoice_logo: "",
  });

  const [isUploading, setIsUploading] = useState(false);
  const [user, setUser] = useState(null);
  const [showRestoreOption, setShowRestoreOption] = useState(false);
  const [showRestoreDialog, setShowRestoreDialog] = useState(false);
  const [isCheckingData, setIsCheckingData] = useState(true);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreStatus, setRestoreStatus] = useState(null);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const fileInputRef = useRef(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    // Load current user and check for existing data
    const checkUserAndData = async () => {
      try {
        // Placeholder user since Base44 auth is removed
        const currentUser = { setup_completed: false };
        setUser(currentUser);

        // If already setup, redirect to calendar
        if (currentUser.setup_completed) {
          navigate(createPageUrl("Schedule"));
          return;
        }

        // Check if user has existing data (upgrade scenario)
        const [customers, invoices, products] = await Promise.all([
          api.get('/customers').catch(() => []),
          api.get('/invoices').catch(() => []),
          api.get('/products').catch(() => []),
        ]);

        const hasExistingData =
          customers.length > 0 || invoices.length > 0 || products.length > 0;
        setShowRestoreOption(hasExistingData);
      } catch (err) {
        console.error("Failed to load user:", err);
      } finally {
        setIsCheckingData(false);
      }
    };

    checkUserAndData();
  }, [navigate]);

  // Check if settings already exist (but DON'T pre-fill for new users)
  const { data: existingSettings } = useQuery({
    queryKey: ["app-settings"],
    queryFn: async () => {
      const results = await api.get('/app-settings').catch(() => []);
      return results.length > 0 ? results[0] : null;
    },
  });

  // REMOVED: Pre-fill logic that was showing admin data to new users
  // New users should see a completely empty form

  const setupMutation = useMutation({
    mutationFn: async (data) => {
      // Step 1: Save or update AppSettings
           let settingsId;
      if (existingSettings?.id) {
        await api.put(`/app-settings/${existingSettings.id}`, data);
        settingsId = existingSettings.id;
      } else {
        const newSettings = await api.post('/app-settings', data);
        settingsId = newSettings.id;
      }


      // Step 2: (was Base44 auth) now local storage
      localStorage.setItem("setup_completed", "true");

      return settingsId;
    },
    onSuccess: () => {
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["app-settings"] });
      queryClient.invalidateQueries({ queryKey: ["user-data"] });

      // Redirect to Calendar
      navigate(createPageUrl("Schedule"));
    },
    onError: (error) => {
      console.error("Setup failed:", error);
      alert("Failed to save settings. Please try again.");
    },
  });

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    try {
      // TEMP: upload disabled until new backend is wired
      alert("Logo upload is disabled during migration (no backend yet).");
      // When backend is ready, replace with something like:
      // const result = await api.files.uploadLogo(file);
      // setFormData({ ...formData, invoice_logo: result.file_url });
    } catch (error) {
      console.error("Logo upload failed:", error);
      alert("Failed to upload logo. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Validate required fields
    if (
      !formData.company_name ||
      !formData.company_phone ||
      !formData.company_email
    ) {
      alert(
        "Please fill in all required fields (Company Name, Phone, Email)"
      );
      return;
    }

    setupMutation.mutate(formData);
  };

  const handleRestoreData = () => {
    setShowRestoreDialog(true);
  };

  const handleRestoreFromBackup = async (file) => {
    if (!file) return;

    setIsRestoring(true);
    setRestoreStatus(null);

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);

      // --- RESTORE DISABLED (Base44 removed) ---
      console.log("Backup file loaded:", parsed);

      // Fake successful response (placeholder)
      const res = {
        data: {
          success: true,
          message:
            "Restore disabled during migration. File read successfully.",
          summary: {},
        },
      };

      if (res?.data?.success) {
        setRestoreStatus({
          success: true,
          message: res.data.message,
          summary: res.data.summary,
        });

        // Mark setup as completed locally (replaces Base44 auth update)
        localStorage.setItem("setup_completed", "true");

        // Refresh UI queries (these can stay)
        queryClient.invalidateQueries({ queryKey: ["app-settings"] });
        queryClient.invalidateQueries({ queryKey: ["user-data"] });

        // Redirect after short delay (same behavior)
        setTimeout(() => {
          navigate(createPageUrl("Schedule"));
        }, 2000);
      } else {
        setRestoreStatus({
          success: false,
          message:
            res?.data?.error ||
            "Restore failed. Please check the backup file format.",
        });
      }
    } catch (e) {
      console.error("Restore error:", e);
      setRestoreStatus({
        success: false,
        message:
          "Restore failed. Invalid file format or corrupted backup.",
      });
    } finally {
      setIsRestoring(false);
      setShowRestoreConfirm(false);
      setConfirmText("");
    }
  };

  const triggerFileSelect = () => {
    if (confirmText === "RESTORE") {
      fileInputRef.current?.click();
    } else {
      alert('Please type "RESTORE" exactly to confirm.');
    }
  };

  if (isCheckingData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-16 h-16 text-red-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl shadow-2xl">
        <CardHeader className="bg-gradient-to-r from-red-600 to-red-700 text-white rounded-t-lg">
          <div className="flex items-center justify-center mb-4">
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
              <KeyRound className="w-10 h-10 text-red-600" />
            </div>
          </div>
          <CardTitle className="text-3xl font-bold text-center">
            Welcome to Locksmith Pro!
          </CardTitle>
          <CardDescription className="text-red-100 text-center text-lg mt-2">
            Let's set up your business profile to get started
          </CardDescription>
        </CardHeader>

        <CardContent className="p-8">
          {/* Hidden file input for restore */}
          <input
            type="file"
            ref={fileInputRef}
            accept=".json"
            onChange={(e) => handleRestoreFromBackup(e.target.files[0])}
            className="hidden"
          />

          {/* Restore Status Message */}
          {restoreStatus && (
            <div
              className={`mb-6 p-4 rounded-lg border-2 ${
                restoreStatus.success
                  ? "bg-green-50 border-green-200"
                  : "bg-red-50 border-red-200"
              }`}
            >
              <div className="flex items-start gap-3">
                {restoreStatus.success ? (
                  <CheckCircle className="w-6 h-6 text-green-600 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-6 h-6 text-red-600 mt-0.5" />
                )}
                <div>
                  <p
                    className={`font-semibold ${
                      restoreStatus.success
                        ? "text-green-900"
                        : "text-red-900"
                    }`}
                  >
                    {restoreStatus.message}
                  </p>
                  {restoreStatus.summary && (
                    <p className="text-sm text-green-700 mt-1">
                      Restored: {restoreStatus.summary}
                    </p>
                  )}
                  {restoreStatus.success && (
                    <p className="text-sm text-green-700 mt-2">
                      Redirecting to your calendar...
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PROMINENT Restore Data Button - Always Visible */}
          <div className="mb-6 p-4 bg-amber-50 border-2 border-amber-300 rounded-lg">
            <div className="flex items-start gap-3">
              <Database className="w-6 h-6 text-amber-600 mt-1 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="font-semibold text-amber-900 mb-2">
                  Have a Backup File? Restore Your Data
                </h3>
                <p className="text-sm text-amber-800 mb-3">
                  If you're restoring from a backup or cloning this app, you
                  can restore all your business data (customers, invoices,
                  products, etc.) from a JSON backup file.
                </p>

                {!showRestoreConfirm ? (
                  <Button
                    type="button"
                    onClick={() => setShowRestoreConfirm(true)}
                    variant="outline"
                    disabled={isRestoring}
                    className="bg-white border-amber-600 text-amber-700 hover:bg-amber-50"
                  >
                    {isRestoring ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Restoring...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 mr-2" />
                        Restore Data from Backup File
                      </>
                    )}
                  </Button>
                ) : (
                  <div className="space-y-3 bg-white p-4 rounded-lg border border-amber-200">
                    <div className="p-3 bg-red-50 border border-red-200 rounded">
                      <p className="text-sm text-red-800 font-semibold">
                        ⚠️ WARNING: This will replace ALL existing data!
                      </p>
                      <p className="text-xs text-red-700 mt-1">
                        Type "RESTORE" below to confirm, then select your backup
                        file.
                      </p>
                    </div>
                    <Input
                      placeholder='Type "RESTORE" to confirm'
                      value={confirmText}
                      onChange={(e) => setConfirmText(e.target.value)}
                      className="h-10"
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setShowRestoreConfirm(false);
                          setConfirmText("");
                        }}
                        className="flex-1"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        onClick={triggerFileSelect}
                        disabled={isRestoring}
                        className="flex-1 bg-red-600 hover:bg-red-700"
                      >
                        {isRestoring ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Restoring...
                          </>
                        ) : (
                          "Select Backup File"
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {showRestoreOption && (
            <div className="mb-6 p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
              <div className="flex items-start gap-3">
                <Upload className="w-6 h-6 text-blue-600 mt-1 flex-shrink-0" />
                <div className="flex-1">
                  <h3 className="font-semibold text-blue-900 mb-2">
                    Upgrade Detected: Restore Your Previous Data?
                  </h3>
                  <p className="text-sm text-blue-800 mb-3">
                    We detected that you may be upgrading from a previous
                    version. You can restore your business data from a backup
                    file before setting up.
                  </p>
                  <Button
                    type="button"
                    onClick={handleRestoreData}
                    variant="outline"
                    className="bg-white border-blue-600 text-blue-600 hover:bg-blue-50"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Restore Data from Previous Version
                  </Button>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Company Name */}
            <div className="space-y-2">
              <Label className="text-base font-semibold">
                Company Name <span className="text-red-600">*</span>
              </Label>
              <Input
                value={formData.company_name}
                onChange={(e) =>
                  setFormData({ ...formData, company_name: e.target.value })
                }
                placeholder="ABC Locksmith Services"
                required
                className="h-12 text-base"
              />
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <Label className="text-base font-semibold">
                Phone <span className="text-red-600">*</span>
              </Label>
              <Input
                type="tel"
                value={formData.company_phone}
                onChange={(e) =>
                  setFormData({ ...formData, company_phone: e.target.value })
                }
                placeholder="(555) 555-1234"
                required
                className="h-12 text-base"
              />
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label className="text-base font-semibold">
                Email <span className="text-red-600">*</span>
              </Label>
              <Input
                type="email"
                value={formData.company_email}
                onChange={(e) =>
                  setFormData({ ...formData, company_email: e.target.value })
                }
                placeholder="your.name@business.com"
                required
                className="h-12 text-base"
              />
            </div>

            {/* Address Line 1 */}
            <div className="space-y-2">
              <Label className="text-base font-semibold">Address Line 1</Label>
              <Input
                value={formData.company_address_line_1}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    company_address_line_1: e.target.value,
                  })
                }
                placeholder="123 Main Street"
                className="h-12 text-base"
              />
            </div>

            {/* City, State ZIP */}
            <div className="space-y-2">
              <Label className="text-base font-semibold">
                City, State ZIP
              </Label>
              <Input
                value={formData.company_city_state_zip}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    company_city_state_zip: e.target.value,
                  })
                }
                placeholder="New York, NY 10001"
                className="h-12 text-base"
              />
            </div>

            {/* Tax Rate */}
            <div className="space-y-2">
              <Label className="text-base font-semibold">
                Default Tax Rate (%)
              </Label>
              <Input
                type="number"
                step="0.001"
                min="0"
                max="100"
                value={formData.tax_rate}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    tax_rate: parseFloat(e.target.value) || 0,
                  })
                }
                placeholder="e.g., 8.25"
                className="h-12 text-base"
              />
              <p className="text-sm text-gray-600">
                This will be the default sales tax rate for invoices and
                estimates
              </p>
            </div>

            {/* Logo Upload */}
            <div className="space-y-2">
              <Label className="text-base font-semibold">
                Company Logo (Optional)
              </Label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-red-400 transition-colors">
                {formData.invoice_logo ? (
                  <div className="space-y-3">
                    <img
                      src={formData.invoice_logo}
                      alt="Company Logo"
                      className="max-w-xs max-h-32 mx-auto object-contain"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        setFormData({ ...formData, invoice_logo: "" })
                      }
                      className="text-sm"
                    >
                      Remove Logo
                    </Button>
                  </div>
                ) : (
                  <label className="cursor-pointer block">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                      disabled={isUploading}
                    />
                    <div className="flex flex-col items-center">
                      {isUploading ? (
                        <>
                          <Loader2 className="w-12 h-12 text-red-600 animate-spin mb-3" />
                          <p className="text-gray-600">Uploading...</p>
                        </>
                      ) : (
                        <>
                          <Upload className="w-12 h-12 text-gray-400 mb-3" />
                          <p className="text-gray-600 font-medium">
                            Click to upload your logo
                          </p>
                          <p className="text-sm text-gray-500 mt-1">
                            PNG, JPG up to 5MB
                          </p>
                        </>
                      )}
                    </div>
                  </label>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-6">
              <Button
                type="submit"
                disabled={setupMutation.isPending || isUploading}
                className="w-full h-14 text-lg font-semibold bg-red-600 hover:bg-red-700 text-white"
              >
                {setupMutation.isPending ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Save & Continue
                  </>
                )}
              </Button>
            </div>

            {/* Info Message */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
              <p className="font-semibold mb-1">📋 What happens next?</p>
              <p>
                After saving, you'll be taken to your Calendar where you can
                start scheduling jobs, managing customers, and tracking your
                business. You can always update these settings later from the
                Settings page.
              </p>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Restore Data Dialog */}
      {showRestoreDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl shadow-2xl">
            <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
              <CardTitle className="flex items-center gap-2">
                <Upload className="w-6 h-6" />
                Restore Data from Backup
              </CardTitle>
              <CardDescription className="text-blue-100">
                Import your business data from a CSV backup file
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <p className="text-sm text-amber-900">
                    <strong>Important:</strong> Make sure you have CSV backup
                    files for all your data (Customers, Invoices, Estimates,
                    Products, etc.). You'll need to import each file separately
                    through the Data Management page after setup.
                  </p>
                </div>

                <div className="space-y-3">
                  <p className="font-semibold">How to restore your data:</p>
                  <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
                    <li>Complete the setup form below to create your company profile</li>
                    <li>Navigate to Settings → Data Management</li>
                    <li>Import each CSV backup file (Customers, Products, Invoices, etc.)</li>
                    <li>Map columns to match database fields</li>
                    <li>Choose "Add New Records" to keep existing data</li>
                  </ol>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowRestoreDialog(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      setShowRestoreDialog(false);
                      navigate(createPageUrl("DataManagement"));
                    }}
                    className="flex-1 bg-blue-600 hover:bg-blue-700"
                  >
                    Go to Data Management
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
