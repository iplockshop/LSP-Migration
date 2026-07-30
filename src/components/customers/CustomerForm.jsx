import React, { useState, useRef, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { X, Lock, Unlock, Camera } from "lucide-react";
import { PhoneInput } from "@/components/shared/ui/PhoneInput";
import { api } from "@/api/apiClient";
import { safeJsonArray } from "@/lib/utils";

export default function CustomerForm({ customer, onSubmit, onCancel }) {

  // ----------------------------
  // CUSTOMER FORM STATE
  // ----------------------------
  const [formData, setFormData] = useState({
    payee: '',
    last_name: '',
    first_name: '',
    organization: '',
    position: '',
    attn_line: '',
    id_number: '',
    street: '',
    city: '',
    state: '',
    zip: '',
    work_phone: '',
    email: '',
    mobile_phone: '',
    notes: '',
    ...(customer || {}),
    key_codes: safeJsonArray(customer?.key_codes)
  });

  const [payeeAutoFilled, setPayeeAutoFilled] = useState(false);
  const [nameAutoFilled, setNameAutoFilled] = useState(false);
  const [userEditedPayee, setUserEditedPayee] = useState(false);
  const [userEditedName, setUserEditedName] = useState(false);

  // ZIP Autofill
  const [locationAutoFilled, setLocationAutoFilled] = useState(false);
  const [userEditedLocation, setUserEditedLocation] = useState(false);
  const [previousLocation, setPreviousLocation] = useState({ city: '', state: '' });

  // Business card scanning state
  const [isScanning, setIsScanning] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const businessPatterns = /\b(LLC|Inc|Incorporated|Ltd|Limited|Corp|Corporation|Co\.|Company|Locksmith|Rentals|Realty|Services|Group|Holdings|Property|Enterprises)\b/i;

  // ZIP lookup function
  const lookupZip = async (zip) => {
    if (!zip || zip.length !== 5) return null;
    try {
      const response = await fetch(`https://api.zippopotam.us/us/${zip}`);
      if (!response.ok) return null;
      const data = await response.json();
      if (data.places && data.places.length > 0) {
        return {
          city: data.places[0]['place name'],
          state: data.places[0]['state abbreviation']
        };
      }
    } catch (error) {
      return null;
    }
    return null;
  };

  const handleZipBlur = async () => {
    if (formData.zip && formData.zip.length === 5 && !formData.city && !formData.state && !userEditedLocation) {
      const location = await lookupZip(formData.zip);
      if (location) {
        setPreviousLocation({ city: formData.city, state: formData.state });
        setFormData(prev => ({ ...prev, city: location.city, state: location.state }));
        setLocationAutoFilled(true);
      }
    }
  };

  const handleUndoLocation = () => {
    setFormData(prev => ({ ...prev, city: previousLocation.city, state: previousLocation.state }));
    setLocationAutoFilled(false);
    setUserEditedLocation(true);
  };

  const handleResumeLocationSync = () => {
    setUserEditedLocation(false);
    setLocationAutoFilled(false);
  };

  // ----------------------------
  // BUSINESS CARD PARSE WORKFLOW
  // ----------------------------
  const handleBusinessCardScan = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);

    try {
      const uploadResult = await api.integrations.Core.UploadFile({ file });
      const imageUrl = uploadResult.file_url;

      const extractionPrompt = `
Extract contact information from this business card image. Return ONLY JSON:
{
  "full_name": null,
  "company": null,
  "phone": null,
  "mobile": null,
  "email": null,
  "street": null,
  "city": null,
  "state": null,
  "zip": null
}`;

      const result = await api.integrations.Core.InvokeLLM({
        prompt: extractionPrompt,
        file_urls: imageUrl,
        response_json_schema: {
          type: "object",
          properties: {
            full_name: { type: ["string", "null"] },
            company: { type: ["string", "null"] },
            phone: { type: ["string", "null"] },
            mobile: { type: ["string", "null"] },
            email: { type: ["string", "null"] },
            street: { type: ["string", "null"] },
            city: { type: ["string", "null"] },
            state: { type: ["string", "null"] },
            zip: { type: ["string", "null"] }
          }
        }
      });

      const updates = {};

      if (result.full_name && !formData.payee && !userEditedPayee) {
        updates.payee = result.full_name;
        setPayeeAutoFilled(true);

        const words = result.full_name.trim().split(/\s+/);
        if (!businessPatterns.test(result.full_name) && words.length === 2) {
          if (!formData.first_name && !formData.last_name && !userEditedName) {
            updates.first_name = words[0];
            updates.last_name = words[1];
            setNameAutoFilled(true);
          }
        }
      }

      if (result.company && !formData.organization) updates.organization = result.company;
      if (result.phone && !formData.work_phone) updates.work_phone = result.phone;
      if (result.mobile && !formData.mobile_phone) updates.mobile_phone = result.mobile;
      if (result.email && !formData.email) updates.email = result.email;
      if (result.street && !formData.street) updates.street = result.street;
      if (result.city && !formData.city && !userEditedLocation) updates.city = result.city;
      if (result.state && !formData.state && !userEditedLocation) updates.state = result.state;
      if (result.zip && !formData.zip) updates.zip = result.zip;

      updates.business_card_image = imageUrl;

      setFormData(prev => ({ ...prev, ...updates }));

      if ((result.city || result.state) && !userEditedLocation) {
        setLocationAutoFilled(true);
        setPreviousLocation({ city: formData.city, state: formData.state });
      }

    } catch (error) {
      console.error("Business card scan error:", error);
      alert("Failed to scan card.");
    } finally {
      setIsScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // ----------------------------
  // NAME AUTO-FILL LOGIC
  // ----------------------------
  const handleNameBlur = () => {
    if (formData.first_name && formData.last_name && !formData.payee && !userEditedPayee) {
      setFormData(prev => ({ ...prev, payee: `${formData.first_name} ${formData.last_name}` }));
      setPayeeAutoFilled(true);
    }
  };

  const handlePayeeBlur = () => {
    if (formData.payee && !formData.first_name && !formData.last_name && !userEditedName) {
      const words = formData.payee.trim().split(/\s+/);
      if (words.length === 2 && !businessPatterns.test(formData.payee)) {
        setFormData(prev => ({ ...prev, first_name: words[0], last_name: words[1] }));
        setNameAutoFilled(true);
      }
    }
  };

  // ----------------------------
  // FIX: SANITIZE OUTGOING PAYLOAD
  // ----------------------------
  function sanitizeCustomerPayload(data) {
    return {
      payee: data.payee || "",
      first_name: data.first_name || "",
      last_name: data.last_name || "",
      organization: data.organization || "",
      position: data.position || "",
      street: data.street || "",
      city: data.city || "",
      state: data.state || "",
      zip: data.zip || "",
      work_phone: data.work_phone || "",
      mobile_phone: data.mobile_phone || "",
      email: data.email || "",
      notes: data.notes || ""
    };
  }

 const handleSubmit = async (e) => {
  e.preventDefault();
  const cleanedData = sanitizeCustomerPayload(formData);

  const created = await onSubmit(cleanedData);

  // 🔥 INLINE MODE (Job / Invoice / Estimate)
  if (onCreated && created?.id) {
    onCreated(created);
  }
};

  // ----------------------------
  // RENDER COMPONENT
  // ----------------------------
  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-2xl font-bold text-gray-900">
            {customer ? 'Edit Client' : 'New Client'}
          </CardTitle>
          <Button variant="ghost" size="icon" onClick={onCancel}>
            <X className="w-5 h-5" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-6">

          {/* BUSINESS CARD SCAN — MOBILE ONLY */}
          {isMobile && !customer && (
            <div className="pb-4 border-b border-gray-200">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleBusinessCardScan}
                className="hidden"
              />
              <Button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isScanning}
                variant="outline"
                className="w-full border-2 border-dashed border-blue-300 hover:border-blue-500 hover:bg-blue-50"
              >
                <Camera className="w-5 h-5 mr-2" />
                {isScanning ? "Scanning..." : "📇 Scan Business Card"}
              </Button>
            </div>
          )}

          {/* PAYEE */}
          <div className="space-y-1">
            <Label>Payee Name (Bill To) *</Label>
            <Input
              value={formData.payee}
              onChange={(e) => {
                setFormData({ ...formData, payee: e?.target?.value || '' });
                if (payeeAutoFilled) {
                  setUserEditedPayee(true);
                  setPayeeAutoFilled(false);
                }
              }}
              onBlur={handlePayeeBlur}
              required
            />
          </div>

          {/* NAME FIELDS */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>First Name</Label>
              <Input
                value={formData.first_name}
                onChange={(e) => {
                  setFormData({ ...formData, first_name: e?.target?.value || '' });
                  if (nameAutoFilled) {
                    setUserEditedName(true);
                    setNameAutoFilled(false);
                  }
                }}
                onBlur={handleNameBlur}
              />
            </div>

            <div className="space-y-1">
              <Label>Last Name</Label>
              <Input
                value={formData.last_name}
                onChange={(e) => {
                  setFormData({ ...formData, last_name: e?.target?.value || '' });
                  if (nameAutoFilled) {
                    setUserEditedName(true);
                    setNameAutoFilled(false);
                  }
                }}
                onBlur={handleNameBlur}
              />
            </div>
          </div>

          {/* ORGANIZATION + POSITION */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Organization</Label>
              <Input
                value={formData.organization}
                onChange={(e) => setFormData({ ...formData, organization: e?.target?.value || '' })}
              />
            </div>

            <div className="space-y-1">
              <Label>Position</Label>
              <Input
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: e?.target?.value || '' })}
              />
            </div>
          </div>

          {/* ADDRESS */}
          <div className="space-y-1">
            <Label>Street Address</Label>
            <Input
              value={formData.street}
              onChange={(e) => setFormData({ ...formData, street: e?.target?.value || '' })}
            />
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <Label>City</Label>
              <Input
                value={formData.city}
                onChange={(e) => {
                  setFormData({ ...formData, city: e?.target?.value || '' });
                  if (locationAutoFilled) {
                    setUserEditedLocation(true);
                    setLocationAutoFilled(false);
                  }
                }}
              />
            </div>

            <div className="space-y-1">
              <Label>State</Label>
              <Input
                maxLength={2}
                value={formData.state}
                onChange={(e) => {
                  setFormData({ ...formData, state: e?.target?.value || '' });
                  if (locationAutoFilled) {
                    setUserEditedLocation(true);
                    setLocationAutoFilled(false);
                  }
                }}
              />
            </div>

            <div className="space-y-1">
              <Label>ZIP Code</Label>
              <Input
                maxLength={5}
                value={formData.zip}
                onChange={(e) => setFormData({ ...formData, zip: e?.target?.value || '' })}
                onBlur={handleZipBlur}
              />
            </div>
          </div>

          {/* PHONES */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Work Phone</Label>
              <PhoneInput
                value={formData.work_phone}
                onChange={(e) => setFormData({ ...formData, work_phone: e?.target?.value || '' })}
              />
            </div>

            <div className="space-y-1">
              <Label>Mobile Phone</Label>
              <PhoneInput
                value={formData.mobile_phone}
                onChange={(e) => setFormData({ ...formData, mobile_phone: e?.target?.value || '' })}
              />
            </div>
          </div>

          {/* EMAIL */}
          <div className="space-y-1">
            <Label>Email</Label>
            <Input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e?.target?.value || '' })}
            />
          </div>

          {/* NOTES */}
          <div className="space-y-1">
            <Label>Notes</Label>
            <Textarea
              rows={3}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e?.target?.value || '' })}
            />
          </div>

          {/* ACTIONS */}
          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" className="flex-1 bg-red-600 hover:bg-red-700">
              {customer ? "Update" : "Create"} Client
            </Button>
          </div>

        </form>
      </CardContent>
    </Card>
  );
}
