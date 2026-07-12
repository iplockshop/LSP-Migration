import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ExternalLink } from "lucide-react";

export default function StripeSetupGuide() {
  const backendFunctionCode = `/**
 * Backend Function: sendStripeInvoiceSMS
 * 
 * This function:
 * 1. Creates a Stripe invoice
 * 2. Generates a secure payment link
 * 3. Sends SMS with invoice details and payment link
 */

export default async function sendStripeInvoiceSMS(params) {
  const {
    invoice_id,
    customer_name,
    customer_email,
    phone,
    description,
    amount,
    due_date,
    invoice_number
  } = params;

  try {
    // Initialize Stripe
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    
    // Initialize Twilio
    const twilio = require('twilio')(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );

    // Step 1: Create or retrieve Stripe customer
    let stripeCustomer;
    const existingCustomers = await stripe.customers.list({
      email: customer_email,
      limit: 1
    });

    if (existingCustomers.data.length > 0) {
      stripeCustomer = existingCustomers.data[0];
    } else {
      stripeCustomer = await stripe.customers.create({
        name: customer_name,
        email: customer_email,
        phone: phone
      });
    }

    // Step 2: Create Stripe invoice
    const stripeInvoice = await stripe.invoices.create({
      customer: stripeCustomer.id,
      description: description,
      due_date: Math.floor(new Date(due_date).getTime() / 1000),
      metadata: {
        app_invoice_id: invoice_id,
        app_invoice_number: invoice_number
      }
    });

    // Step 3: Add invoice items
    await stripe.invoiceItems.create({
      customer: stripeCustomer.id,
      invoice: stripeInvoice.id,
      amount: Math.round(amount * 100), // Convert to cents
      currency: 'usd',
      description: description
    });

    // Step 4: Finalize the invoice
    const finalizedInvoice = await stripe.invoices.finalizeInvoice(
      stripeInvoice.id
    );

    // Step 5: Get the hosted invoice URL (secure payment link)
    const paymentLink = finalizedInvoice.hosted_invoice_url;

    // Step 6: Format SMS message
    const smsMessage = \`\${customer_name},

You have a new invoice:

Invoice #\${invoice_number}
Amount: $\${amount.toFixed(2)}
Due: \${new Date(due_date).toLocaleDateString()}

\${description}

Pay securely: \${paymentLink}

Thank you!\`;

    // Step 7: Send SMS via Twilio
    const smsResponse = await twilio.messages.create({
      body: smsMessage,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phone
    });

    // Step 8: Return success
    return {
      success: true,
      stripe_invoice_id: finalizedInvoice.id,
      payment_link: paymentLink,
      sms_sid: smsResponse.sid,
      message: 'Invoice sent successfully via SMS'
    };

  } catch (error) {
    console.error('Stripe SMS Invoice Error:', error);
    return {
      success: false,
      error: error.message || 'Failed to send invoice'
    };
  }
}`;

  return (
    <div className="space-y-4">
      <Card className="border-blue-200 bg-blue-50">
        <CardHeader>
          <CardTitle className="text-lg">📋 Stripe SMS Invoicing Setup Guide</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <AlertDescription>
              <strong>Required Setup Steps:</strong>
            </AlertDescription>
          </Alert>

          <div className="space-y-3">
            <div className="flex items-start gap-3 p-3 bg-white rounded-lg border">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">
                1
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900">Enable Backend Functions</h4>
                <p className="text-sm text-gray-600 mt-1">
                  Go to Dashboard → Settings → Backend Functions and enable them for your app.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-white rounded-lg border">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">
                2
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900">Create Stripe Account</h4>
                <p className="text-sm text-gray-600 mt-1">
                  Sign up at <a href="https://stripe.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline inline-flex items-center gap-1">
                    stripe.com <ExternalLink className="w-3 h-3" />
                  </a> and get your API keys.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-white rounded-lg border">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">
                3
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900">Add Stripe Integration</h4>
                <p className="text-sm text-gray-600 mt-1">
                  Contact base44 support via the feedback button to add Stripe integration to your app.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-white rounded-lg border">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">
                4
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900">Create Twilio Account</h4>
                <p className="text-sm text-gray-600 mt-1">
                  Sign up at <a href="https://twilio.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline inline-flex items-center gap-1">
                    twilio.com <ExternalLink className="w-3 h-3" />
                  </a> to get SMS capabilities and a phone number.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-white rounded-lg border">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">
                5
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900">Add Twilio Integration</h4>
                <p className="text-sm text-gray-600 mt-1">
                  Contact base44 support to add Twilio integration with your account credentials.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-white rounded-lg border">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">
                6
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900">Create Backend Function</h4>
                <p className="text-sm text-gray-600 mt-1">
                  In Dashboard → Backend Functions, create a new function named <code className="bg-gray-100 px-1 rounded">sendStripeInvoiceSMS</code> and copy the code below.
                </p>
              </div>
            </div>
          </div>

          <Alert className="bg-green-50 border-green-200">
            <AlertDescription className="text-sm text-green-800">
              <strong>What the function does:</strong>
              <ul className="list-disc ml-5 mt-2 space-y-1">
                <li>Creates a Stripe invoice with the specified amount and due date</li>
                <li>Generates a secure hosted payment link</li>
                <li>Sends an SMS with invoice details and the payment link</li>
                <li>Tracks the invoice in both Stripe and your app</li>
              </ul>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Backend Function Code</span>
            <button
              onClick={() => {
                navigator.clipboard.writeText(backendFunctionCode);
                alert('Code copied to clipboard!');
              }}
              className="text-sm bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
            >
              Copy Code
            </button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600 mb-4">
            Copy this code and paste it when creating the backend function in Dashboard → Backend Functions.
          </p>
          
          <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-xs overflow-x-auto max-h-96 overflow-y-auto">
            <pre>{backendFunctionCode}</pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}