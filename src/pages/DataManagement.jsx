import React, { useState } from "react";
import { api } from "@/api/apiClient"
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, Upload, Database, FileSpreadsheet, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";

export default function DataManagement() {
  const [exportStatus, setExportStatus] = useState(null);
  const [importStatus, setImportStatus] = useState(null);
  const [importFile, setImportFile] = useState(null);
  const [importEntity, setImportEntity] = useState('');
  const [importMode, setImportMode] = useState('add');
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [columnMapping, setColumnMapping] = useState({});
  const [csvHeaders, setCsvHeaders] = useState([]);
  const [showMappingDialog, setShowMappingDialog] = useState(false);
  const [parsedData, setParsedData] = useState([]);
  const [importProgress, setImportProgress] = useState({ current: 0, total: 0 });

  const [restoreStatus, setRestoreStatus] = useState(null);
  const [restoreReport, setRestoreReport] = useState(null); // ✅ ADDED
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreFile, setRestoreFile] = useState(null);
  const [confirmText, setConfirmText] = useState("");

  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: async () => {
      const result = await api.auth.me();
      return result;
    },
    initialData: null
  });

  const isAdmin = user?.role === 'admin' || false;

  const entities = [
    { name: 'Customer', label: 'Customers' },
    { name: 'Product', label: 'Products' },
    { name: 'Service', label: 'Services' },
    { name: 'Invoice', label: 'Invoices' },
    { name: 'Quote', label: 'Estimates' },
    { name: 'Job', label: 'Jobs' },
    { name: 'ScheduleEntry', label: 'Schedule Entries' },
    { name: 'Expense', label: 'Expenses' },
    { name: 'Transaction', label: 'Transactions' },
    { name: 'AppSettings', label: 'App Settings' }
  ];

  const getEntityFields = (entityName) => {
    const fieldMaps = {
      Customer: ['payee', 'last_name', 'first_name', 'organization', 'position', 'attn_line', 'id_number', 'street', 'city', 'state', 'zip', 'work_phone', 'email', 'mobile_phone', 'notes', 'job_locations', 'key_codes'],
      Product: ['name', 'description', 'price', 'category', 'sku'],
      Service: ['name', 'description', 'default_rate'],
      Invoice: ['invoice_number', 'customer_id', 'customer_name', 'customer_email', 'customer_phone', 'customer_address', 'job_location', 'job_location_name', 'date', 'due_date', 'po_number', 'items', 'subtotal', 'tax_rate', 'tax_amount', 'tax_exempt', 'total', 'amount_paid', 'payments', 'status', 'notes'],
      Quote: ['quote_number', 'customer_id', 'customer_name', 'customer_email', 'customer_phone', 'customer_address', 'job_location', 'job_location_name', 'date', 'valid_until', 'items', 'subtotal', 'tax_rate', 'tax_amount', 'tax_exempt', 'total', 'status', 'notes'],
      Job: ['job_name', 'customer_id', 'customer_name', 'customer_email', 'customer_phone', 'customer_address', 'job_address', 'job_nature', 'scheduled_date', 'scheduled_time', 'status', 'invoice_id', 'completion_time', 'notes'],
      ScheduleEntry: ['job_title', 'scheduled_time', 'end_time', 'all_day', 'address', 'client_name', 'job_id_ref', 'alarm_enabled', 'alarm_offset_mins', 'alarm_sent', 'technician_ref', 'entry_type', 'notes', 'attendees', 'recurrence_rule', 'recurrence_end_date', 'recurrence_count', 'recurrence_custom', 'conference_link', 'visibility'],
      Expense: ['expense_date', 'description', 'amount', 'category', 'linked_job_id', 'linked_job_name', 'customer_id', 'customer_name', 'receipt_image', 'status', 'transaction_logged', 'notes'],
      Transaction: ['type', 'amount', 'category', 'description', 'date', 'job_id', 'job_name', 'customer_id', 'customer_name', 'invoice_id', 'expense_id', 'notes', 'auto_generated'],
      AppSettings: ['company_name', 'company_address_line_1', 'company_city_state_zip', 'company_phone', 'company_email', 'invoice_logo', 'tax_rate']
    };
    return fieldMaps[entityName] || [];
  };

  // ---------------- NEW RESTORE CALLER (Worker API) ----------------
  async function handleRestoreUpload() {
    if (!restoreFile) return;

    setIsRestoring(true);
    setRestoreStatus(null);
    setRestoreReport(null);

    try {
      const fileContent = await restoreFile.text();
      const parsedBackup = JSON.parse(fileContent);

      const response = await fetch("/api/restore", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("authToken")}`
        },
        body: JSON.stringify({ mode: "full", data: parsedBackup.data || parsedBackup })
      });

      const result = await response.json();

      if (response.ok) {
        setRestoreStatus({ type: "success", message: "🎉 Full Restore Completed Successfully!" });
        setRestoreReport(result.summary || null); // ✅ ADDED
      } else {
        setRestoreStatus({ type: "error", message: result.error || "Restore failed." });
      }

    } catch (err) {
      setRestoreStatus({ type: "error", message: err.message });
    }

    setIsRestoring(false);
  }
  

  // ………………
  // EVERYTHING ELSE BELOW IS 100% UNCHANGED
  // ………………



  const convertToCSV = (data, entityName) => {
    if (!data || data.length === 0) return '';
    const allKeys = new Set();
    data.forEach(item => {
      Object.keys(item).forEach(key => allKeys.add(key));
    });

    const headers = Array.from(allKeys);
    const csvRows = [headers.join(',')];

    data.forEach(item => {
      const values = headers.map(header => {
        const value = item[header];
        
        if (value === null || value === undefined) return '';
        if (typeof value === 'object') {
          const jsonStr = JSON.stringify(value);
          return '"' + jsonStr.replace(/"/g, '""') + '"';
        }
        if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
          return '"' + value.replace(/"/g, '""') + '"';
        }
        return value;
      });
      csvRows.push(values.join(','));
    });

    return csvRows.join('\n');
  };

  const downloadCSV = (csv, filename) => {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportAll = async () => {
    setIsExporting(true);
    setExportStatus(null);

    try {
      const allData = {};
      
      for (const entity of entities) {
        try {
          const data = await api.entities[entity.name].list();
          allData[entity.name] = data;
        } catch (error) {
          console.error(`Error fetching ${entity.name}:`, error);
          allData[entity.name] = [];
        }
      }

      const timestamp = new Date().toISOString().split('T')[0];
      
      for (const entity of entities) {
        const csv = convertToCSV(allData[entity.name], entity.name);
        if (csv) {
          downloadCSV(csv, `${entity.name}_${timestamp}.csv`);
        }
      }

      setExportStatus({
        type: 'success',
        message: `Successfully exported ${entities.length} data files!`
      });
    } catch (error) {
      setExportStatus({
        type: 'error',
        message: `Export failed: ${error.message}`
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportSingle = async (entityName) => {
    setIsExporting(true);
    setExportStatus(null);

    try {
      const data = await api.entities[entityName].list();
      const csv = convertToCSV(data, entityName);
      const timestamp = new Date().toISOString().split('T')[0];
      downloadCSV(csv, `${entityName}_${timestamp}.csv`);

      setExportStatus({
        type: 'success',
        message: `Successfully exported ${data.length} ${entityName} records!`
      });
    } catch (error) {
      setExportStatus({
        type: 'error',
        message: `Export failed: ${error.message}`
      });
    } finally {
      setIsExporting(false);
    }
  };

  const parseCSVHeaders = (text) => {
    const lines = text.split('\n');
    if (lines.length === 0) return [];
    const firstLine = lines[0].replace(/^\uFEFF/, '');
    return firstLine.split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  };

  const parseCSVWithMapping = (text, mapping) => {
    const lines = text.split('\n');
    if (lines.length <= 1) return [];

    const firstLine = lines[0].replace(/^\uFEFF/, '');
    const headers = firstLine.split(',').map(h => h.trim().replace(/^"|"$/g, ''));
    const data = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const values = [];
      let currentValue = '';
      let insideQuotes = false;

      for (let j = 0; j < line.length; j++) {
        const char = line[j];
        if (char === '"') {
          insideQuotes = !insideQuotes;
        } else if (char === ',' && !insideQuotes) {
          values.push(currentValue.trim());
          currentValue = '';
        } else {
          currentValue += char;
        }
      }
      values.push(currentValue.trim());

      const row = {};
      headers.forEach((header, index) => {
        const mappedField = mapping[header];
        if (mappedField && mappedField !== 'skip') {
          let value = values[index] || '';
          
          if (value.startsWith('"') && value.endsWith('"')) {
            value = value.slice(1, -1).replace(/""/g, '"');
          }

          if (value.startsWith('{') || value.startsWith('[')) {
            try {
              value = JSON.parse(value);
            } catch (e) {}
          }

          row[mappedField] = value;
        }
      });

      if (Object.keys(row).length > 0) {
        data.push(row);
      }
    }

    return data;
  };

  const handleFileSelect = async (file) => {
    if (!file || !importEntity) return;

    setImportFile(file);
    setImportStatus(null);

    try {
      const text = await file.text();
      const headers = parseCSVHeaders(text);
      setCsvHeaders(headers);
      
      const entityFields = getEntityFields(importEntity);
      const autoMapping = {};
      headers.forEach(header => {
        const normalizedHeader = header.toLowerCase().replace(/[^a-z0-9]/g, '_');
        const matchingField = entityFields.find(f => 
          f.toLowerCase().replace(/[^a-z0-9]/g, '_') === normalizedHeader
        );
        autoMapping[header] = matchingField || 'skip';
      });
      
      setColumnMapping(autoMapping);
      
      const data = parseCSVWithMapping(text, autoMapping);
      setParsedData(data);
      setShowMappingDialog(true);
    } catch (error) {
      setImportStatus({
        type: 'error',
        message: `Error reading file: ${error.message}`
      });
      setImportFile(null);
    }
  };

  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  const handleConfirmImport = async () => {
    setShowMappingDialog(false);
    setIsImporting(true);
    setImportStatus(null);
    setImportProgress({ current: 0, total: parsedData.length });

    try {
      let successCount = 0;
      let errorCount = 0;

      if (importMode === 'overwrite') {
        const existing = await api.entities[importEntity].list();
        setImportStatus({
          type: 'info',
          message: `Deleting ${existing.length} existing records...`
        });
        
        for (const record of existing) {
          try {
            await api.entities[importEntity].delete(record.id);
            await sleep(100);
          } catch (error) {}
        }
      }

      setImportStatus({
        type: 'info',
        message: `Importing ${parsedData.length} records...`
      });

      try {
        const batchSize = 50;
        for (let i = 0; i < parsedData.length; i += batchSize) {
          const batch = parsedData.slice(i, i + batchSize);
          
          try {
            await api.entities[importEntity].bulkCreate(batch);
            successCount += batch.length;
            setImportProgress({ current: i + batch.length, total: parsedData.length });
            
            if (i + batchSize < parsedData.length) {
              await sleep(500);
            }
          } catch {
            for (const record of batch) {
              try {
                await api.entities[importEntity].create(record);
                successCount++;
                setImportProgress(prev => ({ ...prev, current: prev.current + 1 }));
                await sleep(200);
              } catch {
                errorCount++;
              }
            }
          }
        }
      } catch {
        for (let i = 0; i < parsedData.length; i++) {
          try {
            await api.entities[importEntity].create(parsedData[i]);
            successCount++;
            setImportProgress({ current: i + 1, total: parsedData.length });
            await sleep(200);
          } catch {
            errorCount++;
          }
        }
      }

      setImportStatus({
        type: successCount > 0 ? 'success' : 'error',
        message: `Import completed: ${successCount} added, ${errorCount} failed`
      });

      setImportFile(null);
      setImportEntity('');
      setCsvHeaders([]);
      setColumnMapping({});
      setParsedData([]);
      setImportProgress({ current: 0, total: 0 });
    } catch (error) {
      setImportStatus({
        type: 'error',
        message: `Import failed: ${error.message}`
      });
    } finally {
      setIsImporting(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <Alert className="border-red-200 bg-red-50">
            <AlertCircle className="h-5 w-5 text-red-600" />
            <AlertDescription className="text-red-800">
              Access Denied: Only administrators can access Data Management
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Database className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Data Management</h1>
            <p className="text-gray-600">Export and import your business data</p>
          </div>
        </div>

        <Tabs defaultValue="export" className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="export">
              <Download className="w-4 h-4 mr-2" />
              Export Data
            </TabsTrigger>
            <TabsTrigger value="import">
              <Upload className="w-4 h-4 mr-2" />
              Import Data
            </TabsTrigger>
          </TabsList>
              
          <TabsContent value="export" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-blue-600" />
                  Export All Data
                </CardTitle>
                <CardDescription>
                  Download all your business data as CSV files. Each entity will be exported as a separate file.
                </CardDescription>
              </CardHeader>
              <CardContextDiv>
                <Button
                  onClick={handleExportAll}
                  disabled={isExporting}
                  className="bg-blue-600 hover:bg-blue-700"
                  size="lg"
                >
                  <Download className="w-5 h-5 mr-2" />
                  {isExporting ? 'Exporting...' : 'Export All Data'}
                </Button>
              </CardContextDiv>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Export Individual Entities</CardTitle>
                <CardDescription>
                  Export specific data types one at a time
                </CardDescription>
              </CardHeader>
              <CardContextDiv>
                <div className="grid md:grid-cols-2 gap-4">
                  {entities.map((entity) => (
                    <Button
                      key={entity.name}
                      onClick={() => handleExportSingle(entity.name)}
                      disabled={isExporting}
                      variant="outline"
                      className="justify-start"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export {entity.label}
                    </Button>
                  ))}
                </div>
              </CardContextDiv>
            </Card>

            {exportStatus && (
              <Alert className={exportStatus.type === 'success' ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
                {exportStatus.type === 'success' ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-red-600" />
                )}
                <AlertDescription className={exportStatus.type === 'success' ? 'text-green-800' : 'text-red-800'}>
                  {exportStatus.message}
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>

          <TabsContent value="import" className="space-y-6">
            <Alert className="border-yellow-200 bg-yellow-50">
              <AlertCircle className="h-5 w-5 text-yellow-600" />
              <AlertDescription className="text-yellow-800">
                <strong>Warning:</strong> Importing data will add or replace records in your database. Make sure to backup your data before importing.
              </AlertDescription>
            </Alert>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5 text-blue-600" />
                  Import Data from CSV with Column Mapping
                </CardTitle>
                <CardDescription>
                  Upload a CSV file and map columns to match your database fields
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label>Select Entity Type *</Label>
                  <Select value={importEntity} onValueChange={(value) => {
                    setImportEntity(value);
                    setImportFile(null);
                    setCsvHeaders([]);
                    setColumnMapping({});
                    setParsedData([]);
                  }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose data type to import" />
                    </SelectTrigger>
                    <SelectContent>
                      {entities.map((entity) => (
                        <SelectItem key={entity.name} value={entity.name}>
                          {entity.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Import Mode *</Label>
                  <Select value={importMode} onValueChange={setImportMode}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="add">Add New Records (Keep Existing)</SelectItem>
                      <SelectItem value="overwrite">Overwrite All Records (Delete Existing)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-gray-500">
                    {importMode === 'add' 
                      ? 'New records will be added while keeping existing records' 
                      : 'All existing records will be deleted and replaced with imported data'}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Select CSV File *</Label>
                  <Input
                    type="file"
                    accept=".csv"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (file && importEntity) {
                        handleFileSelect(file);
                      } else if (file && !importEntity) {
                        setImportStatus({
                          type: 'error',
                          message: 'Please select an entity type before choosing a file.'
                        });
                        e.target.value = null;
                      } else {
                        setImportFile(null);
                        setCsvHeaders([]);
                        setColumnMapping({});
                        setParsedData([]);
                      }
                    }}
                    disabled={!importEntity || isImporting}
                    key={importFile?.name || 'no-file'}
                  />
                  {importFile && (
                    <p className="text-sm text-green-600">
                      Selected: {importFile.name}
                    </p>
                  )}
                  {!importEntity && (
                    <p className="text-sm text-amber-600">
                      Please select an entity type first to enable file upload.
                    </p>
                  )}
                </div>

                {isImporting && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">Importing records...</span>
                      <span>{importProgress.current} / {importProgress.total}</span>
                    </div>
                    <Progress value={(importProgress.current / importProgress.total) * 100} className="h-2" />
                  </div>
                )}
              </CardContent>
            </Card>

            {importStatus && (
              <Alert className={
                importStatus.type === 'success' ? 'border-green-200 bg-green-50' : 
                importStatus.type === 'info' ? 'border-blue-200 bg-blue-50' :
                'border-red-200 bg-red-50'
              }>
                {importStatus.type === 'success' ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                ) : importStatus.type === 'info' ? (
                  <Loader2 className="h-5 w-5 text-blue-600 animate-spin" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-red-600" />
                )}
                <AlertDescription className={
                  importStatus.type === 'success' ? 'text-green-800' :
                  importStatus.type === 'info' ? 'text-blue-800' :
                  'text-red-800'
                }>
                  {importStatus.message}
                </AlertDescription>
              </Alert>
            )}

            <Card>
              <CardHeader>
                <CardTitle>CSV Format Guidelines</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="space-y-2">
                  <p className="font-semibold">Required Format:</p>
                  <ul className="list-disc list-inside space-y-1 text-gray-600">
                    <li>First row must contain column headers</li>
                    <li>Headers should match your entity field names (case-insensitive)</li>
                    <li>Use comma (,) as the delimiter</li>
                    <li>Enclose values containing commas or quotes in double quotes</li>
                    <li>For arrays or objects, use valid JSON format</li>
                  </ul>
                </div>
                <div className="space-y-2 mt-4">
                  <p className="font-semibold">Example CSV Format (Customer):</p>
                  <code className="block bg-gray-100 p-3 rounded text-xs overflow-x-auto">
                    payee,first_name,last_name,email,work_phone,street,city,state,zip<br/>
                    "John Doe","John","Doe","john@example.com","555-1234","123 Main St","Anytown","CA","90210"
                  </code>
                </div>
                <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
                  <p className="text-sm font-semibold text-blue-900 mb-1">Import Speed:</p>
                  <p className="text-xs text-blue-800">
                    The system imports in batches of 50 records with delays to avoid rate limits. 
                    Large imports (100+ records) may take a few minutes. Please be patient and don't close this page during import.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Card className="mt-6 border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <Database className="w-5 h-5" />
              Database Access Information
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-3 text-sm text-blue-800">
            <p>
              Your data is stored securely in a managed cloud database connected to this application.
            </p>

            <p className="font-semibold">
              Database access options:
            </p>

            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>View and manage data using the built-in tools above</li>
              <li>Export or import records using CSV files</li>
              <li>Direct database access may be added later (optional)</li>
            </ul>

            <p className="text-xs mt-4 p-3 bg-white rounded border border-blue-200">
              <strong>Note:</strong> Direct database access is currently limited. 
              The tools provided on this page allow safe data management without needing
              credentials or external software.
            </p>
          </CardContent>
        </Card>
{/* -------- FULL RESTORE SECTION -------- */}
<Card className="mt-6 border-red-300 bg-red-50">
  <CardHeader>
    <CardTitle className="text-red-800 flex items-center gap-2">
      <Upload className="w-5 h-5" />
      Full Restore (Replace All Data)
    </CardTitle>
    <CardDescription className="text-red-700">
      ⚠ This will erase everything and restore from backup stored in Cloudflare.
    </CardDescription>
  </CardHeader>

  <CardContent className="space-y-4">

    <Input
      type="file"
      accept=".json"
      onChange={(e) => setRestoreFile(e.target.files?.[0] || null)}
    />

    <Input
      placeholder='Type "DELETE ALL DATA" to confirm'
      onChange={(e) => setConfirmText(e.target.value)}
    />

    {/* ---- RESTORE IN PROGRESS STATUS ---- */}
    {isRestoring && (
      <div className="p-3 rounded border border-yellow-300 bg-yellow-50 flex items-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-yellow-700" />
        <span className="text-sm font-medium text-yellow-900">
          Restoring data… please wait. Do not refresh.
        </span>
      </div>
    )}

    <Button
      disabled={!restoreFile || confirmText !== "DELETE ALL DATA" || isRestoring}
      onClick={handleRestoreUpload}
      className="bg-red-600 hover:bg-red-700"
      size="lg"
    >
      {isRestoring ? (
        <>
          <Loader2 className="mr-2 w-4 h-4 animate-spin" />
          Restoring…
        </>
      ) : (
        "Restore Now"
      )}
    </Button>

    {restoreStatus && (
      <Alert
        className={
          restoreStatus.type === "success"
            ? "border-green-200 bg-green-50"
            : "border-red-200 bg-red-50"
        }
      >
        {restoreStatus.type === "success" ? (
          <CheckCircle2 className="h-5 w-5 text-green-600" />
        ) : (
          <AlertCircle className="h-5 w-5 text-red-600" />
        )}
        <AlertDescription
          className={
            restoreStatus.type === "success"
              ? "text-green-800"
              : "text-red-800"
          }
        >
          {restoreStatus.message}
        </AlertDescription>
      </Alert>
    )}

    {/* ---- RESTORE REPORT ---- */}
    {restoreReport && (
      <div className="mt-4 p-4 rounded border border-green-300 bg-green-50">
        <h4 className="font-semibold text-green-900 mb-2">
          Restore Report
        </h4>
        <ul className="text-sm text-green-800 space-y-1">
          {Object.entries(restoreReport).map(([table, info]) => (
            <li key={table}>
              <strong>{table}</strong>
              {info.received !== undefined && (
                <> — received: {info.received}</>
              )}
              {info.inserted !== undefined && (
                <> , inserted: {info.inserted}</>
              )}
              {info.merged !== undefined && (
                <> , merged: {info.merged}</>
              )}
            </li>
          ))}
        </ul>
      </div>
    )}

  </CardContent>
</Card>



        <Dialog open={showMappingDialog} onOpenChange={(open) => {
          if (!open) {
            setImportFile(null);
            setCsvHeaders([]);
            setColumnMapping({});
            setParsedData([]);
            setImportStatus(null);
          }
          setShowMappingDialog(open);
        }}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Map CSV Columns to Database Fields</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                Match each column from your CSV file to the corresponding database field. 
                Select "Skip this column" to ignore a column.
              </p>
              
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead className="font-semibold">CSV Column</TableHead>
                      <TableHead className="font-semibold">Sample Data</TableHead>
                      <TableHead className="font-semibold">Maps To</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {csvHeaders.map((header, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{header}</TableCell>
                        <TableCell className="text-sm text-slate-600 truncate max-w-[150px]">
                          {parsedData.length > 0 && parsedData[0]?.[columnMapping[header]] || '-'}
                        </TableCell>
                        <TableCell>
                          <Select
                            value={columnMapping[header] || 'skip'}
                            onValueChange={(value) => {
                              setColumnMapping(prev => ({ ...prev, [header]: value }));
                            }}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select field..." />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="skip">Skip this column</SelectItem>
                              {getEntityFields(importEntity).map(field => (
                                <SelectItem key={field} value={field}>
                                  {field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm font-semibold text-blue-900 mb-2">Import Preview</p>
                <p className="text-sm text-blue-800">
                  Ready to import <strong>{parsedData.length}</strong> records into <strong>{importEntity}</strong>
                </p>
                <p className="text-xs text-blue-700 mt-2">
                  Estimated time: ~{Math.ceil(parsedData.length / 50 * 0.5)} seconds (importing in batches to avoid rate limits)
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <Button 
                  variant="outline" 
                  onClick={() => setShowMappingDialog(false)}
                  className="flex-1"
                  disabled={isImporting}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleConfirmImport}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                  disabled={isImporting || parsedData.length === 0}
                >
                  {isImporting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    'Confirm & Import'
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
