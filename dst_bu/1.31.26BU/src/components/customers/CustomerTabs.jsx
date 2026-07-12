
import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Building2, Key, User, Settings } from "lucide-react"; // Added Settings icon
import { format } from "date-fns";

export default function CustomerTabs({ customer, formData, setFormData }) {
  const addKeyCode = () => {
    const newKeyCodes = [...(formData.key_codes || []), {
      code_type: '',
      code_value: '',
      location: '',
      notes: '',
      date_added: new Date().toISOString().split('T')[0]
    }];
    setFormData({ ...formData, key_codes: newKeyCodes });
  };

  const removeKeyCode = (index) => {
    const newKeyCodes = formData.key_codes.filter((_, i) => i !== index);
    setFormData({ ...formData, key_codes: newKeyCodes });
  };

  const updateKeyCode = (index, field, value) => {
    const newKeyCodes = [...formData.key_codes];
    newKeyCodes[index][field] = value;
    setFormData({ ...formData, key_codes: newKeyCodes });
  };

  return (
    <Tabs defaultValue="basic" className="w-full">
      <TabsList className="grid w-full grid-cols-4"> {/* Changed grid-cols-3 to grid-cols-4 */}
        <TabsTrigger value="basic" className="flex items-center gap-2">
          <User className="w-4 h-4" />
          Basic Info
        </TabsTrigger>
        <TabsTrigger value="company" className="flex items-center gap-2">
          <Building2 className="w-4 h-4" />
          Company Info
        </TabsTrigger>
        <TabsTrigger value="codes" className="flex items-center gap-2">
          <Key className="w-4 h-4" />
          Key Codes
        </TabsTrigger>
        <TabsTrigger value="preferences" className="flex items-center gap-2"> {/* New Tab Trigger */}
          <Settings className="w-4 h-4" />
          Preferences
        </TabsTrigger>
      </TabsList>

      <TabsContent value="basic" className="space-y-4 mt-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Name *</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Customer name"
              required
            />
          </div>
          <div className="space-y-2">
            <Label>Email</Label>
            <Input
              type="email"
              value={formData.email || ''}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="customer@email.com"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Phone</Label>
            <Input
              value={formData.phone || ''}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="(555) 123-4567"
            />
          </div>
          <div className="space-y-2">
            <Label>Address</Label>
            <Input
              value={formData.address || ''}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="123 Main St, City, State"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Notes</Label>
          <Textarea
            value={formData.notes || ''}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Additional notes..."
            rows={3}
          />
        </div>
      </TabsContent>

      <TabsContent value="company" className="space-y-4 mt-4">
        <div className="space-y-2">
          <Label>Company Name</Label>
          <Input
            value={formData.company_name || ''}
            onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
            placeholder="ABC Corporation"
          />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Tax ID / Business Registration</Label>
            <Input
              value={formData.company_tax_id || ''}
              onChange={(e) => setFormData({ ...formData, company_tax_id: e.target.value })}
              placeholder="XX-XXXXXXX"
            />
          </div>
          <div className="space-y-2">
            <Label>Contact Person</Label>
            <Input
              value={formData.company_contact_person || ''}
              onChange={(e) => setFormData({ ...formData, company_contact_person: e.target.value })}
              placeholder="John Smith"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Billing Address</Label>
          <Textarea
            value={formData.company_billing_address || ''}
            onChange={(e) => setFormData({ ...formData, company_billing_address: e.target.value })}
            placeholder="If different from service address..."
            rows={3}
          />
        </div>
      </TabsContent>

      <TabsContent value="codes" className="space-y-4 mt-4">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-slate-600">
            Store key codes, alarm codes, and other security information
          </p>
          <Button type="button" onClick={addKeyCode} variant="outline" size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Add Code
          </Button>
        </div>

        {(!formData.key_codes || formData.key_codes.length === 0) && (
          <Card className="border-dashed">
            <CardContent className="py-8 text-center text-slate-500">
              No key codes saved. Click "Add Code" to start.
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          {formData.key_codes?.map((keyCode, index) => (
            <Card key={index} className="border-slate-200">
              <CardContent className="pt-6 space-y-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Key className="w-5 h-5 text-orange-600" />
                    <span className="font-medium text-slate-900">Code #{index + 1}</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeKeyCode(index)}
                  >
                    <Trash2 className="w-4 h-4 text-rose-500" />
                  </Button>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Code Type</Label>
                    <Input
                      value={keyCode.code_type}
                      onChange={(e) => updateKeyCode(index, 'code_type', e.target.value)}
                      placeholder="e.g., Key Code, Alarm Code, Gate Code"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Location</Label>
                    <Input
                      value={keyCode.location}
                      onChange={(e) => updateKeyCode(index, 'location', e.target.value)}
                      placeholder="e.g., Front Door, Master Key"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Code Value</Label>
                  <Input
                    value={keyCode.code_value}
                    onChange={(e) => updateKeyCode(index, 'code_value', e.target.value)}
                    placeholder="Enter the code"
                    className="font-mono"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Textarea
                    value={keyCode.notes}
                    onChange={(e) => updateKeyCode(index, 'notes', e.target.value)}
                    placeholder="Additional notes about this code..."
                    rows={2}
                  />
                </div>

                <div className="text-xs text-slate-500">
                  Added: {format(new Date(keyCode.date_added), 'MMM d, yyyy')}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </TabsContent>

      <TabsContent value="preferences" className="space-y-4 mt-4"> {/* New TabsContent for Preferences */}
        <div className="space-y-2">
          <Label htmlFor="notificationPreferences">Notification Preferences</Label>
          <Textarea
            id="notificationPreferences"
            value={formData.notification_preferences || ''}
            onChange={(e) => setFormData({ ...formData, notification_preferences: e.target.value })}
            placeholder="e.g., Email for billing, SMS for service updates."
            rows={3}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="servicePreferences">Service Preferences</Label>
          <Textarea
            id="servicePreferences"
            value={formData.service_preferences || ''}
            onChange={(e) => setFormData({ ...formData, service_preferences: e.target.value })}
            placeholder="e.g., Preferred technician, best time for service."
            rows={3}
          />
        </div>
        <p className="text-sm text-slate-600">
          This section can be used to store customer-specific preferences and settings.
        </p>
      </TabsContent>
    </Tabs>
  );
}
