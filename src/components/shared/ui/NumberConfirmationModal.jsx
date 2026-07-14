import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle } from "lucide-react";

export default function NumberConfirmationModal({
  open,
  onOpenChange,
  documentType,
  generatedNumber,
  lastNumbers,
  allNumbers,
  onConfirm,
  onCancel
}) {
  const [editedNumber, setEditedNumber] = useState(generatedNumber);
  const [error, setError] = useState('');

  const handleNumberChange = (value) => {
    setEditedNumber(value);
    setError('');
  };

  const handleConfirm = () => {
    // Validate uniqueness against ALL existing numbers
    if (allNumbers && allNumbers.includes(editedNumber)) {
      setError('This number already exists. Please use a unique number.');
      return;
    }

    // Validate format
    if (!editedNumber || editedNumber.trim() === '') {
      setError('Please enter a valid number.');
      return;
    }

    // Validate format matches expected pattern
    const expectedPrefix = documentType === 'invoice' ? 'INV-' : 'EST-';
    if (!editedNumber.startsWith(expectedPrefix)) {
      setError(`Number must start with "${expectedPrefix}"`);
      return;
    }

    onConfirm(editedNumber);
  };

  const handleCancel = () => {
    setEditedNumber(generatedNumber);
    setError('');
    onCancel();
  };

  const handleOpenChange = (isOpen) => {
    if (!isOpen) {
      handleCancel();
    }
    onOpenChange(isOpen);
  };

  const documentLabel = documentType === 'invoice' ? 'Invoice' : 'Estimate';
  const numberPrefix = documentType === 'invoice' ? 'INV-' : 'EST-';

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md z-[10000]">
        <DialogHeader>
          <DialogTitle>Confirm {documentLabel} Number</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {/* Generated Number Display */}
          <div className="space-y-2">
            <Label htmlFor="document-number">{documentLabel} Number *</Label>
            <Input
              id="document-number"
              value={editedNumber}
              onChange={(e) => handleNumberChange(e?.target?.value || '')}
              placeholder={generatedNumber}
              className={error ? 'border-red-500' : ''}
            />
            {error && (
              <div className="flex items-center gap-2 text-sm text-red-600">
                <AlertCircle className="w-4 h-4" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Last Numbers Context */}
          <div className="bg-gray-50 rounded-lg p-3 border">
            <p className="text-sm font-medium text-gray-700 mb-2">
              Last 3 {documentLabel} Numbers:
            </p>
            {lastNumbers.length > 0 ? (
              <ul className="space-y-1">
                {lastNumbers.map((num, index) => (
                  <li key={index} className="text-sm text-gray-600">
                    {num}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-500">No previous {documentLabel.toLowerCase()}s found</p>
            )}
          </div>

          {/* Info Message */}
          <p className="text-xs text-gray-500">
            You can edit the number above if needed. The system will ensure it's unique before submission.
          </p>
        </div>

        <DialogFooter className="flex gap-3 sm:gap-3">
          <Button
            variant="outline"
            onClick={handleCancel}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            className="flex-1 bg-blue-600 hover:bg-blue-700"
            disabled={!!error || !editedNumber}
          >
            Confirm & Submit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
