import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Mail, Globe, Monitor, Apple, MoreHorizontal, Check } from "lucide-react";

const EMAIL_CLIENTS = [
  { id: 'outlook-desktop', label: 'Outlook Desktop', icon: Monitor, platform: 'all' },
  { id: 'outlook-web', label: 'Outlook Web', icon: Globe, platform: 'all' },
  { id: 'gmail-web', label: 'Gmail Web', icon: Mail, platform: 'all' },
  { id: 'apple-mail', label: 'Apple Mail', icon: Apple, platform: 'mac' },
  { id: 'other', label: 'Other Email App', icon: MoreHorizontal, platform: 'all' },
];

export default function EmailClientModal({ 
  open, 
  onOpenChange, 
  emailData, // { to, subject, body }
  onDownloadPDF, // function to trigger PDF download
  documentName // e.g., "Invoice_INV-123.pdf"
}) {
  const [preferredClient, setPreferredClient] = useState(() => {
    return localStorage.getItem('preferredEmailOption') || null;
  });
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    // Detect Mac platform
    const userAgent = navigator.userAgent.toLowerCase();
    setIsMac(userAgent.includes('mac'));
  }, []);

  const getAvailableClients = () => {
    return EMAIL_CLIENTS.filter(client => {
      if (client.platform === 'mac') return isMac;
      return true;
    });
  };

  const handleSelectClient = (clientId) => {
    localStorage.setItem('preferredEmailOption', clientId);
    setPreferredClient(clientId);
    
    const { to, subject, body } = emailData;
    const encodedSubject = encodeURIComponent(subject);
    const encodedBody = encodeURIComponent(body);

    switch (clientId) {
      case 'outlook-desktop':
        // Download PDF first, then attempt to open Outlook desktop
        onDownloadPDF?.();
        // Try ms-outlook protocol (won't attach but will open Outlook)
        setTimeout(() => {
          window.location.href = `ms-outlook://compose?to=${encodeURIComponent(to)}&subject=${encodedSubject}&body=${encodedBody}`;
          alert(`PDF downloaded as "${documentName}". Please attach it manually in Outlook.`);
        }, 500);
        break;

      case 'outlook-web':
        // Download PDF first
        onDownloadPDF?.();
        // Open Outlook Web composer
        setTimeout(() => {
          const outlookUrl = `https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(to)}&subject=${encodedSubject}&body=${encodedBody}`;
          window.open(outlookUrl, '_blank');
          alert(`PDF downloaded as "${documentName}". Please attach it manually in the email.`);
        }, 500);
        break;

      case 'gmail-web':
        // Download PDF first
        onDownloadPDF?.();
        // Open Gmail composer
        setTimeout(() => {
          const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodedSubject}&body=${encodedBody}`;
          window.open(gmailUrl, '_blank');
          alert(`PDF downloaded as "${documentName}". Please attach it manually in the email.`);
        }, 500);
        break;

      case 'apple-mail':
        // Download PDF first
        onDownloadPDF?.();
        // Open Apple Mail via mailto
        setTimeout(() => {
          window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodedSubject}&body=${encodedBody}`;
          alert(`PDF downloaded as "${documentName}". Please attach it manually in Apple Mail.`);
        }, 500);
        break;

      case 'other':
      default:
        // Download PDF first
        onDownloadPDF?.();
        // Open default mailto
        setTimeout(() => {
          window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodedSubject}&body=${encodedBody}`;
          alert(`PDF downloaded as "${documentName}". Please attach it manually before sending.`);
        }, 500);
        break;
    }

    onOpenChange(false);
  };

  const availableClients = getAvailableClients();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-center">Send Email Using:</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-2 mt-4">
          {availableClients.map((client) => {
            const Icon = client.icon;
            const isPreferred = preferredClient === client.id;
            
            return (
              <Button
                key={client.id}
                variant={isPreferred ? "default" : "outline"}
                className={`justify-start h-12 ${isPreferred ? 'bg-blue-600 hover:bg-blue-700' : ''}`}
                onClick={() => handleSelectClient(client.id)}
              >
                <Icon className="w-5 h-5 mr-3" />
                <span className="flex-1 text-left">{client.label}</span>
                {isPreferred && <Check className="w-4 h-4 ml-2" />}
              </Button>
            );
          })}
        </div>
        <p className="text-xs text-gray-500 text-center mt-4">
          Your preference will be remembered for next time.
        </p>
      </DialogContent>
    </Dialog>
  );
}