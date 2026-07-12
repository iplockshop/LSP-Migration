import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, CheckCircle, Loader2, RefreshCw } from 'lucide-react';

export default function FixImportedData() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleFix = async () => {
    try {
      setLoading(true);
      setError(null);
      setResult(null);

      const response = await base44.functions.invoke('fixImportedCustomerLinks', {});
      
      if (response.data.success) {
        setResult(response.data);
      } else {
        setError(response.data.error || 'Failed to fix data');
      }
    } catch (err) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="w-6 h-6" />
              Fix Imported Customer Links
            </CardTitle>
            <CardDescription>
              This tool will scan all imported invoices and estimates and fix broken customer links.
              It will match records by customer name and update all customer fields correctly.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-blue-900 mb-2">What this does:</h3>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Scans all customers, invoices, and estimates</li>
                <li>• Matches invoices/estimates to customers by name</li>
                <li>• Updates customer_id and all customer fields</li>
                <li>• Fixes blank customer names in lists</li>
                <li>• Makes imported records work like new ones</li>
              </ul>
            </div>

            <Button
              onClick={handleFix}
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 h-12 text-base"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Fixing Customer Links...
                </>
              ) : (
                <>
                  <RefreshCw className="w-5 h-5 mr-2" />
                  Fix Customer Links Now
                </>
              )}
            </Button>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-semibold text-red-900">Error</h4>
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              </div>
            )}

            {result && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-start gap-3 mb-3">
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold text-green-900">Success!</h4>
                    <p className="text-sm text-green-800">{result.message}</p>
                  </div>
                </div>
                
                <div className="bg-white rounded-lg p-3 mt-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Customers Scanned:</span>
                    <span className="font-semibold">{result.report.scanned.customers}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Invoices Scanned:</span>
                    <span className="font-semibold">{result.report.scanned.invoices}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Estimates Scanned:</span>
                    <span className="font-semibold">{result.report.scanned.estimates}</span>
                  </div>
                  <div className="border-t pt-2 mt-2">
                    <div className="flex justify-between text-green-700">
                      <span className="font-semibold">Invoices Fixed:</span>
                      <span className="font-bold">{result.report.fixed.invoices}</span>
                    </div>
                    <div className="flex justify-between text-green-700">
                      <span className="font-semibold">Estimates Fixed:</span>
                      <span className="font-bold">{result.report.fixed.estimates}</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-green-700 mt-3">
                  ✓ Customer names should now appear in all invoice and estimate lists
                </p>
              </div>
            )}

            {result && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h4 className="font-semibold text-yellow-900 mb-2">Next Steps:</h4>
                <ol className="text-sm text-yellow-800 space-y-1 list-decimal list-inside">
                  <li>Refresh your Invoices page to see customer names</li>
                  <li>Refresh your Estimates page to verify</li>
                  <li>Open an imported invoice to confirm the customer dropdown is populated</li>
                  <li>Check customer profiles to see their invoices/estimates</li>
                </ol>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}