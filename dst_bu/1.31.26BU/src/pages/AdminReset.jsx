import React, { useState } from 'react';
import { api } from "@/api/apiClient"
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { AlertTriangle, Trash2, ShieldAlert, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { resetData } from '@/api/functions/resetData';

export default function AdminReset() {
  const [step, setStep] = useState(1);
  const [confirmText, setConfirmText] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [resetResult, setResetResult] = useState(null);
  const [error, setError] = useState(null);

  // No login required — fake user to avoid breaking UI
  const user = { anonymous: true };
  const isLoading = false;

  const handleInitiateReset = () => {
    setStep(2);
    setConfirmText('');
    setError(null);
  };

  const handleConfirmReset = async () => {
    if (confirmText !== 'RESET ALL DATA') {
      setError('You must type exactly: RESET ALL DATA');
      return;
    }

    setIsResetting(true);
    setError(null);

    try {
      const { data } = await resetData({ confirmation: confirmText });
      
      if (data.success) {
        setResetResult(data);
        setStep(3);
      } else {
        setError(data.error || 'Reset failed');
      }
    } catch (err) {
      console.error('Reset error:', err);
      if (err.response?.status === 403) {
        setError('Permission Denied - You must be an admin to perform this action');
      } else if (err.response?.status === 401) {
        setError('Unauthorized - Please log in as an admin');
      } else {
        setError(err.response?.data?.error || err.message || 'Failed to reset data');
      }
    } finally {
      setIsResetting(false);
    }
  };

  const handleCancel = () => {
    setStep(1);
    setConfirmText('');
    setError(null);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto">
        
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Trash2 className="w-8 h-8 text-red-600" />
            Admin Data Reset
          </h1>
          <p className="text-gray-600 mt-2">
            System Access: <span className="font-semibold">No Login Required</span>
          </p>
        </div>

        {/* Step 1: Initial Warning */}
        {step === 1 && (
          <Card className="border-red-300">
            <CardHeader className="bg-red-50">
              <CardTitle className="text-red-900 flex items-center gap-2">
                <AlertTriangle className="w-6 h-6" />
                ⚠️ DANGER ZONE - PERMANENT DATA DELETION
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="bg-yellow-50 border-2 border-yellow-400 rounded-lg p-4">
                  <p className="font-bold text-yellow-900 mb-2">
                    🔥 THIS ACTION WILL PERMANENTLY DELETE:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-yellow-800">
                    <li>All Invoices</li>
                    <li>All Estimates/Quotes</li>
                    <li>All Jobs</li>
                    <li>All Customers/Clients</li>
                    <li>All Schedule Entries & Reminders</li>
                    <li>All Tasks & Calendar Items</li>
                    <li>All Expenses & Transactions</li>
                    <li>All Products</li>
                    <li>All Client Documents</li>
                    <li>All Budgets</li>
                  </ul>
                </div>

                <div className="bg-red-100 border-2 border-red-500 rounded-lg p-4">
                  <p className="font-bold text-red-900 mb-2">
                    ⛔ THIS CANNOT BE UNDONE
                  </p>
                  <p className="text-red-800">
                    All data will be permanently erased. There is no recovery option.
                    Make sure you have a backup if needed.
                  </p>
                </div>

                <div className="bg-gray-100 border border-gray-300 rounded-lg p-4">
                  <p className="text-sm text-gray-700">
                    <strong>Note:</strong> User accounts will NOT be deleted.
                    Only business data will be removed.
                  </p>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={() => window.history.back()}
                    variant="outline"
                    className="flex-1"
                  >
                    ← Go Back
                  </Button>
                  <Button
                    onClick={handleInitiateReset}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                  >
                    I Understand, Continue →
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Confirmation */}
        {step === 2 && (
          <Card className="border-red-300">
            <CardHeader className="bg-red-50">
              <CardTitle className="text-red-900 flex items-center gap-2">
                <ShieldAlert className="w-6 h-6" />
                Final Confirmation Required
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="bg-red-50 border border-red-300 rounded-lg p-4">
                  <p className="font-bold text-red-900 mb-2">
                    🚨 LAST CHANCE TO CANCEL
                  </p>
                  <p className="text-red-800 text-sm">
                    Type the following text exactly to confirm permanent deletion:
                  </p>
                </div>

                <div className="bg-gray-800 text-green-400 font-mono p-4 rounded-lg text-center text-lg">
                  RESET ALL DATA
                </div>

                <Input
                  value={confirmText}
                  onChange={(e) => {
                    setConfirmText(e.target.value);
                    setError(null);
                  }}
                  placeholder="Type confirmation text here..."
                  className="h-12 text-center text-lg font-mono"
                  disabled={isResetting}
                />

                {error && (
                  <div className="bg-red-100 border border-red-400 rounded-lg p-3">
                    <p className="text-red-800 text-sm flex items-center gap-2">
                      <XCircle className="w-4 h-4" />
                      {error}
                    </p>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={handleCancel}
                    variant="outline"
                    className="flex-1"
                    disabled={isResetting}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleConfirmReset}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                    disabled={isResetting || confirmText !== 'RESET ALL DATA'}
                  >
                    {isResetting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Deleting All Data...
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4 mr-2" />
                        DELETE EVERYTHING
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Success */}
        {step === 3 && resetResult && (
          <Card className="border-green-300">
            <CardHeader className="bg-green-50">
              <CardTitle className="text-green-900 flex items-center gap-2">
                <CheckCircle className="w-6 h-6" />
                Data Reset Complete
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="bg-green-50 border border-green-300 rounded-lg p-4">
                  <p className="font-bold text-green-900 mb-2">
                    ✅ Successfully deleted {resetResult.message}
                  </p>
                  <p className="text-green-800 text-sm">
                    Completed at: {new Date(resetResult.timestamp).toLocaleString()}
                  </p>
                </div>

                <div className="bg-white border border-gray-300 rounded-lg p-4">
                  <p className="font-semibold text-gray-900 mb-3">Deletion Details:</p>
                  <div className="space-y-2">
                    {Object.entries(resetResult.details).map(([entity, count]) => (
                      <div key={entity} className="flex justify-between text-sm">
                        <span className="text-gray-700">{entity}:</span>
                        <span className={`font-semibold ${typeof count === 'number' ? 'text-green-600' : 'text-red-600'}`}>
                          {typeof count === 'number' ? `${count} deleted` : count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <Button
                  onClick={() => window.location.href = '/Dashboard'}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  Return to Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

      </div>
    </div>
  );
}
