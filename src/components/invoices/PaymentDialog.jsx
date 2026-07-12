import React, { useState, useEffect, useMemo } from 'react';
import { BottomSheet } from "@/components/shared/ui/BottomSheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AlertCircle } from "lucide-react";
import { CurrencyInput } from "@/components/shared/ui/CurrencyInput";

export default function PaymentDialog({ invoice, open, onClose, onSubmit }) {
  const [paymentData, setPaymentData] = useState({
    amount: '',
    method: 'cash',
    details: '',
    date: new Date().toISOString().split('T')[0]
  });
  const [paymentMode, setPaymentMode] = useState('custom');
  const [validationError, setValidationError] = useState('');

  // Parse payment amount
  const paymentAmount = useMemo(() => {
    if (paymentData.amount === '' || paymentData.amount === null) return 0;
    const parsed = typeof paymentData.amount === 'number' 
      ? paymentData.amount 
      : parseFloat(paymentData.amount);
    return isNaN(parsed) ? 0 : parsed;
  }, [paymentData.amount]);

  // Reset form when dialog opens with a new invoice
  useEffect(() => {
    if (open && invoice) {
      setPaymentData({
        amount: '',
        method: 'cash',
        details: '',
        date: new Date().toISOString().split('T')[0]
      });
      setPaymentMode('custom');
      setValidationError('');
    }
  }, [open, invoice?.id]);

  if (!invoice) return null;

  const invoiceTotal = invoice.total || 0;
  const previouslyPaid = invoice.amount_paid || 0;
  const remainingBalance = invoiceTotal - previouslyPaid;

  // Calculate new values
  const newTotalPaid = previouslyPaid + paymentAmount;
  const newRemainingBalance = invoiceTotal - newTotalPaid;

  // Determine status
  const getResultingStatus = () => {
    if (paymentAmount <= 0) return null;
    if (Math.abs(newRemainingBalance) < 0.01) return 'paid';
    if (newRemainingBalance > 0) return 'partial';
    return 'overpaid';
  };

  const resultingStatus = getResultingStatus();

  // Handle payment mode change
  const handlePaymentModeChange = (mode) => {
    setPaymentMode(mode);
    setValidationError('');
    
    if (mode === 'full_balance' || mode === 'mark_paid') {
      setPaymentData(prev => ({ ...prev, amount: remainingBalance }));
    } else {
      setPaymentData(prev => ({ ...prev, amount: '' }));
    }
  };

  // Handle amount change
  const handleAmountChange = (value) => {
    setValidationError('');
    const numValue = typeof value === 'number' ? value : parseFloat(value) || 0;
    setPaymentData(prev => ({ ...prev, amount: numValue }));
    
    // Switch to custom mode if user manually edits
    if (paymentMode !== 'custom') {
      setPaymentMode('custom');
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();

    if (paymentAmount <= 0) {
      setValidationError('Please enter a valid payment amount');
      return;
    }

    if (paymentAmount > remainingBalance + 0.01) {
      setValidationError('Payment exceeds remaining balance.');
      return;
    }

    await onSubmit({
      ...paymentData,
      amount: paymentAmount
    });
    
    // Reset form
    setPaymentData({
      amount: '',
      method: 'cash',
      details: '',
      date: new Date().toISOString().split('T')[0]
    });
    setPaymentMode('custom');
    setValidationError('');
  };

  const formatCurrency = (value) => {
    return `$${value.toFixed(2)}`;
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}
      title="Receive Payment"
      onSubmit={handleSubmit}
      onCancel={onClose}
      submitLabel="Record Payment"
      cancelLabel="Cancel"
      submitDisabled={!!validationError || paymentAmount <= 0}
    >
      <div className="space-y-4">
        {/* Invoice Summary */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <div className="flex justify-between items-center mb-3 pb-3 border-b border-gray-200">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide">Invoice</p>
              <p className="font-semibold text-gray-900">{invoice.invoice_number}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500 uppercase tracking-wide">Customer</p>
              <p className="font-semibold text-gray-900">{invoice.customer_name}</p>
            </div>
          </div>
          
          {/* Live Calculation Display */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">Invoice Total</span>
              <span className="font-medium text-gray-900">{formatCurrency(invoiceTotal)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">Previously Paid</span>
              <span className="font-medium text-green-600">{formatCurrency(previouslyPaid)}</span>
            </div>
            <div className="flex justify-between items-center text-sm pt-2 border-t border-gray-200">
              <span className="text-gray-600">Remaining Balance</span>
              <span className="font-bold text-red-600">{formatCurrency(remainingBalance)}</span>
            </div>
          </div>
        </div>

        {/* Payment Mode Selector */}
        <div className="space-y-2">
          <Label>Payment Option</Label>
          <Select
            value={paymentMode}
            onValueChange={handlePaymentModeChange}
            modal={false}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>

            <SelectContent
              position="popper"
              side="bottom"
              className="z-[19999]"
            >
              <SelectItem value="custom">Custom Amount</SelectItem>
              <SelectItem value="full_balance">Pay Full Remaining Balance</SelectItem>
              <SelectItem value="mark_paid">Mark Paid in Full</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Payment Date */}
        <div className="space-y-2">
          <Label>Payment Date</Label>
          <Input
            type="date"
            value={paymentData.date}
            onChange={(e) => setPaymentData({ ...paymentData, date: e.target.value })}
            required
          />
        </div>

        {/* Payment Amount */}
        <div className="space-y-2">
          <Label className="text-base">Payment Amount <span className="text-red-500">*</span></Label>
          <CurrencyInput
            value={paymentData.amount}
            onChange={handleAmountChange}
            required
            className="h-12 text-lg font-semibold"
            disabled={paymentMode === 'mark_paid'}
          />
          
          {/* Quick Fill Buttons */}
          {paymentMode === 'custom' && remainingBalance > 0 && (
            <div className="flex gap-2 mt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPaymentData({ ...paymentData, amount: remainingBalance })}
              >
                Full Balance ({formatCurrency(remainingBalance)})
              </Button>
              {remainingBalance > 100 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPaymentData({ ...paymentData, amount: Math.round(remainingBalance / 2 * 100) / 100 })}
                >
                  Half ({formatCurrency(remainingBalance / 2)})
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Live Calculation Preview */}
        {paymentAmount > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-2">
            <p className="text-xs text-blue-700 uppercase tracking-wide font-semibold">After This Payment</p>
            <div className="flex justify-between items-center text-sm">
              <span className="text-blue-800">New Total Paid</span>
              <span className="font-semibold text-blue-900">{formatCurrency(newTotalPaid)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-blue-800">New Remaining Balance</span>
              <span className={`font-semibold ${newRemainingBalance <= 0 ? 'text-green-600' : 'text-blue-900'}`}>
                {formatCurrency(Math.max(0, newRemainingBalance))}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm pt-2 border-t border-blue-200">
              <span className="text-blue-800">Status</span>
              <span className={`font-semibold px-2 py-0.5 rounded text-xs uppercase ${
                resultingStatus === 'paid' ? 'bg-green-100 text-green-700' :
                resultingStatus === 'partial' ? 'bg-yellow-100 text-yellow-700' :
                'bg-gray-100 text-gray-700'
              }`}>
                {resultingStatus === 'paid' ? 'Paid in Full' : 
                 resultingStatus === 'partial' ? 'Partial Payment' : 
                 'Pending'}
              </span>
            </div>
          </div>
        )}

        {/* Validation Error */}
        {validationError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <p className="text-sm text-red-700">{validationError}</p>
          </div>
        )}

        {/* Payment Method */}
        <div className="space-y-2">
          <Label>Payment Method *</Label>
          <Select
            value={paymentData.method}
            onValueChange={(value) => setPaymentData({ ...paymentData, method: value })}
            modal={false}
            required
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent
              position="popper"
              side="bottom"
              className="z-[19999]"
            >
              <SelectItem value="cash">Cash</SelectItem>
              <SelectItem value="check">Check</SelectItem>
              <SelectItem value="credit_card">Credit Card</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>

          </Select>
        </div>

        {/* Details */}
        <div className="space-y-2">
          <Label>
            {paymentData.method === 'check' ? 'Check Number' : 
             paymentData.method === 'credit_card' ? 'Confirmation Number' : 
             'Details'}
          </Label>
          <Textarea
            value={paymentData.details}
            onChange={(e) => setPaymentData({ ...paymentData, details: e.target.value })}
            placeholder={
              paymentData.method === 'check' ? 'Enter check number' :
              paymentData.method === 'credit_card' ? 'Enter confirmation number' :
              paymentData.method === 'other' ? 'Enter payment details' :
              'Optional details'
            }
            rows={2}
          />
        </div>
      </div>
    </BottomSheet>
  );
}