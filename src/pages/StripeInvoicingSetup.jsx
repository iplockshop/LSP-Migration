import React from 'react';
import { Button } from "@/components/ui/button";
import { ArrowLeft, CreditCard } from "lucide-react";
import { useNavigate } from "react-router-dom";
import StripeSetupGuide from "../components/invoices/StripeSetupGuide";
import { Card, CardContent } from "@/components/ui/card";

export default function StripeInvoicingSetup() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <CreditCard className="w-8 h-8 text-blue-600" />
            Stripe SMS Invoicing Setup
          </h1>
          <p className="text-gray-600 mt-2">
            Enable automated invoice delivery via SMS with secure Stripe payment links
          </p>
        </div>

        <StripeSetupGuide />

        <Card className="border-amber-200 bg-amber-50 mt-6">
          <CardContent className="pt-6">
            <h3 className="font-semibold text-amber-900 mb-2">📞 Need Help?</h3>
            <p className="text-sm text-amber-800">
              Contact base44 support through the feedback button in the sidebar to:
            </p>
            <ul className="list-disc ml-5 mt-2 text-sm text-amber-800 space-y-1">
              <li>Enable backend functions for your app</li>
              <li>Add Stripe integration</li>
              <li>Add Twilio SMS integration</li>
              <li>Get help with deployment</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}