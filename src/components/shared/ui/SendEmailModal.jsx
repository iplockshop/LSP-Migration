import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Mail, X } from "lucide-react";
import { api } from "@/api/apiClient";

export default function SendEmailModal({ 
  open, 
  onClose, 
  documentId,
  type
}) {
  const [sending, setSending] = useState(false);
  const [formData, setFormData] = useState({
    to: ''
  });
  const [document, setDocument] = useState(null);

  useEffect(() => {
    if (open && documentId && type) {
      const fetchDoc = async () => {
        try {
          let doc;

          if (type === 'invoice') {
            doc = await api.get(`/invoices/${documentId}`).then(res => res.data);
          } else if (type === 'estimate') {
            doc = await api.get(`/quotes/${documentId}`).then(res => res.data);
          }

          if (doc) {
            setDocument(doc);
            setFormData({
              to: doc.customer_email || ''
            });
          }
        } catch (error) {
          console.error('Error loading document:', error);
        }
      };
      
      fetchDoc();
    }
  }, [open, documentId, type]);

  const handleSend = async () => {
    if (!formData.to) {
      alert('Please enter recipient email');
      return;
    }

    setSending(true);
    try {
      await api.post(`/email/send`, {
        id: documentId,
        type,
        to: formData.to
      });

      alert('Email sent successfully!');
      onClose();
    } catch (error) {
      console.error('Error sending email:', error);
      alert('Failed to send email. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              Send {type === 'invoice' ? 'Invoice' : 'Estimate'} by Email
            </DialogTitle>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-900">
              The {type === 'invoice' ? 'invoice' : 'estimate'} PDF will be generated and sent automatically.
            </p>
          </div>

          <div className="space-y-2">
            <Label>Send to *</Label>
            <Input
              type="email"
              value={formData.to}
              onChange={(e) => setFormData({ ...formData, to: e.target.value })}
              placeholder="customer@email.com"
              required
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={sending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSend}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
              disabled={sending || !formData.to}
            >
              {sending ? 'Sending...' : 'Send Email'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
