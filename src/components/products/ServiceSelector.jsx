import React, { useState, useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";
import { api } from "@/api/apiClient";

export default function ServiceSelector({
  services = [],
  value,
  onValueChange,
  onCreated
}) {
  const queryClient = useQueryClient();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [rate, setRate] = useState("");
  const [description, setDescription] = useState("");

  // -----------------------------
  // LOCAL MERGE (for instant UI)
  // -----------------------------
  const mergedServices = useMemo(() => {
    return services;
  }, [services]);

  // -----------------------------
  // CREATE SERVICE (BACKGROUND)
  // -----------------------------
  const createServiceMutation = useMutation({
    mutationFn: (payload) => api.post("/services", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["services"] });
    }
  });

  // -----------------------------
  // SAVE SERVICE (INSTANT UI)
  // -----------------------------
  const handleSaveService = () => {
    if (!name.trim()) {
      alert("Service name is required");
      return;
    }

    const tempService = {
      id: `TEMP-${Date.now()}`,
      name,
      description,
      default_rate: Number(rate) || 0
    };

    // 1️⃣ CLOSE MODAL IMMEDIATELY
    setOpen(false);

    // 2️⃣ SELECT SERVICE IMMEDIATELY
    onValueChange(tempService.id);
    onCreated?.(tempService);

    // 3️⃣ SAVE IN BACKGROUND
    createServiceMutation.mutate({
      name,
      description,
      default_rate: Number(rate) || 0
    });

    // reset form
    setName("");
    setRate("");
    setDescription("");
  };

  return (
    <>
      {/* SERVICE SELECT */}
      <div className="flex items-center gap-2">
        <select
          className="w-full border rounded-md p-2"
          value={value || ""}
          onChange={(e) => onValueChange(e.target.value)}
        >
          <option value="">Select service</option>

          {mergedServices.map(service => (
            <option key={service.id} value={service.id}>
              {service.name}
            </option>
          ))}

          <option value="_CUSTOM_ITEM">+ Custom Service</option>
        </select>

        <Button
          size="icon"
          variant="outline"
          onClick={() => setOpen(true)}
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      {/* ADD NEW SERVICE MODAL */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md z-[100000]">
          <DialogHeader>
            <DialogTitle>Add New Service</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label>Service Name *</Label>
              <Input
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>

            <div>
              <Label>Rate</Label>
              <Input
                type="number"
                value={rate}
                onChange={e => setRate(e.target.value)}
              />
            </div>

            <div>
              <Label>Description</Label>
              <Textarea
                rows={2}
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-black text-white"
              onClick={handleSaveService}
            >
              Save Service
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
