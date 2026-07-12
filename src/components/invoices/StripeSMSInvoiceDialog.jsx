import React, { useState, useEffect } from 'react';
import { api } from "@/api/apiClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MessageSquare, CreditCard, Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function StripeSMSInvoiceDialog({ invoice, open, onClose }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [smsData, setSmsData] = useState({
    phone: '',
    description: '',
    amount: 0,
    due_date: ''
  });

  // Update form data when invoice changes
  useEffect(() => {
    if (invoice) {
      setSmsData({
        phone: invoice.customer_phone || '',
        description: invoice.notes || `Invoice for ${invoice.customer_name}`,
        amount: invoice.total || 0,
        due_date: invoice.due_date || ''
      });
    }
  }, [invoice]);

  const handleSendStripeInvoice = async () => {
    setLoading(true);
    setError('');
    
    try {
      // This requires backend functions to be enabled
      // The backend function should:
      // 1. Create a Stripe invoice
      // 2. Generate a secure payment link
      // 3. Send SMS with invoice details and payment link
      
      const response = await api.post("/functions/sendStripeInvoiceSMS", {
        invoice_id: invoice.id,
        customer_name: invoice.customer_name,
        customer_email: invoice.customer_email,
        phone: smsData.phone,
        description: smsData.description,
        amount: smsData.amount,
        due_date: smsData.due_date,
        invoice_number: invoice.invoice_number
      });
      
      if (response.success) {
        setSuccess(true);
        setTimeout(() => {
          onClose();
          setSuccess(false);
        }, 2000);
      } else {
        setError(response.error || 'Failed to send invoice');
      }
    } catch (err) {
      console.error('Stripe SMS Invoice Error:', err);
      setError('Backend functions not enabled. Please enable backend functions in Dashboard → Settings to use Stripe invoicing.');
    } finally {
      setLoading(false);
    }
  };

  // Don't render if no invoice
  if (!invoice) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-blue-600" />
            Send Invoice via SMS with Stripe Payment Link
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          <Alert className="bg-blue-50 border-blue-200">
            <AlertDescription className="text-sm text-blue-800">
              <strong>Note:</strong> This feature requires backend functions to be enabled and Stripe + SMS (Twilio) integrations configured.
              Go to Dashboard → Settings → Backend Functions to enable.
            </AlertDescription>
          </Alert>

          {error && (
            <Alert className="bg-red-50 border-red-200">
              <AlertDescription className="text-sm text-red-800">
                {error}
              </AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert className="bg-green-50 border-green-200">
              <AlertDescription className="text-sm text-green-800">
                ✓ Invoice sent successfully via SMS with Stripe payment link!
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label>Customer Phone Number *</Label>
            <Input
              value={smsData.phone}
              onChange={(e) => setSmsData({ ...smsData, phone: e.target.value })}
              placeholder="+1 (555) 123-4567"
              required
            />
            <p className="text-xs text-gray-500">Must include country code (e.g., +1 for US)</p>
          </div>

          <div className="space-y-2">
            <Label>Invoice Description *</Label>
            <Textarea
              value={smsData.description}
              onChange={(e) => setSmsData({ ...smsData, description: e.target.value })}
              placeholder="Description of services provided..."
              rows={3}
              required
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Amount *</Label>
              <Input
                type="number"
                step="0.01"
                value={smsData.amount}
                onChange={(e) => setSmsData({ ...smsData, amount: parseFloat(e.target.value) })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Due Date *</Label>
              <Input
                type="date"
                value={smsData.due_date}
                onChange={(e) => setSmsData({ ...smsData, due_date: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <h4 className="font-semibold text-sm text-gray-900 mb-2">SMS Preview:</h4>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">
              {`${invoice.customer_name || 'Customer'},\n\nYou have a new invoice:\n\nInvoice #${invoice.invoice_number}\nAmount: $${smsData.amount?.toFixed(2)}\nDue: ${smsData.due_date}\n\n${smsData.description}\n\nPay securely: [Stripe Payment Link]\n\nThank you!`}
            </p>
          </div>

          <div className="flex gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSendStripeInvoice}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
              disabled={loading || !smsData.phone || !smsData.amount || !smsData.due_date}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Send Invoice via SMS
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}