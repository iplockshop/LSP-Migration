import { Dialog, DialogContent } from "@/components/ui/dialog";
import React, { useState, useMemo, useEffect } from "react";
import { Check, ChevronsUpDown, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { BottomSheet } from "@/components/shared/ui/BottomSheet";
import CustomerForm from "./CustomerForm";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/apiClient";

export default function CustomerCombobox({
  customers,
  value,
  onValueChange,
  placeholder = "Select customer..."
}) {
  const [open, setOpen] = useState(false);
  const [showAddNew, setShowAddNew] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDesktop, setIsDesktop] = useState(false);

  const queryClient = useQueryClient();

  // -----------------------------
  // DESKTOP DETECTION
  // -----------------------------
  useEffect(() => {
    const checkDesktop = () => setIsDesktop(window.innerWidth >= 1024);
    checkDesktop();
    window.addEventListener("resize", checkDesktop);
    return () => window.removeEventListener("resize", checkDesktop);
  }, []);

  // -----------------------------
  // FILTER CUSTOMERS
  // -----------------------------
  const filteredCustomers = useMemo(() => {
    if (!searchTerm.trim()) return customers;

    const search = searchTerm.toLowerCase().trim();
    return customers.filter((customer) => {
      const payee = (customer.payee || "").toLowerCase();
      const firstName = (customer.first_name || "").toLowerCase();
      const lastName = (customer.last_name || "").toLowerCase();
      const organization = (customer.organization || "").toLowerCase();
      const email = (customer.email || "").toLowerCase();

      return (
        payee.includes(search) ||
        firstName.includes(search) ||
        lastName.includes(search) ||
        organization.includes(search) ||
        email.includes(search) ||
        `${firstName} ${lastName}`.includes(search)
      );
    });
  }, [customers, searchTerm]);

  // -----------------------------
  // CREATE CUSTOMER MUTATION
  // -----------------------------
  const createMutation = useMutation({
    mutationFn: (data) => api.post("/customers", data),
  });

  // -----------------------------
  // HANDLE CREATE CUSTOMER
  // ✅ MODAL CLOSES ONLY AFTER SUCCESS
  // -----------------------------
  const handleCreateCustomer = (data) => {
    createMutation.mutate(data, {
      onSuccess: (res) => {
        const customer =
          res?.customer ||
          res?.data?.customer ||
          res?.data ||
          res;

        if (!customer?.id) {
          console.error("Customer created but no id returned", res);
          alert("Customer saved but response is missing id");
          return;
        }

        queryClient.invalidateQueries({ queryKey: ["customers"] });

        // ✅ select customer
        onValueChange(customer.id);

        // ✅ close modal AFTER save completes
        setShowAddNew(false);
      },
      onError: (err) => {
        console.error("Create customer failed", err);
        alert("Failed to create customer");
      },
    });
  };

  return (
    <>
      {/* CUSTOMER SELECT */}
      <Popover
        open={open}
        onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) setSearchTerm("");
        }}
      >
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
          >
            {value
              ? customers.find((c) => c.id === value)?.payee ||
                `${customers.find((c) => c.id === value)?.first_name || ""} ${
                  customers.find((c) => c.id === value)?.last_name || ""
                }`.trim()
              : placeholder}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>

        <PopoverContent className="w-[350px] p-0 z-[10000]" align="start">
          <div className="p-2 border-b">
            <div className="relative">
              <Input
                placeholder="Search customers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value || "")}
                autoFocus
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-64 overflow-auto">
            <button
              onClick={() => {
                setOpen(false);
                setSearchTerm("");
                setShowAddNew(true);
              }}
              className="w-full flex items-center px-3 py-2 bg-blue-50 border-b border-blue-200 text-blue-700 font-medium hover:bg-blue-100"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add New Customer...
            </button>

            {filteredCustomers.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                No customers found
              </div>
            ) : (
              filteredCustomers.map((customer) => (
                <button
                  key={customer.id}
                  onClick={() => {
                    onValueChange(customer.id);
                    setOpen(false);
                    setSearchTerm("");
                  }}
                  className="w-full flex items-center px-3 py-2 hover:bg-gray-100 text-left"
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === customer.id
                        ? "opacity-100 text-blue-600"
                        : "opacity-0"
                    )}
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="font-medium truncate">
                      {customer.payee ||
                        `${customer.first_name || ""} ${
                          customer.last_name || ""
                        }`.trim() ||
                        "Unnamed Customer"}
                    </span>
                    {customer.organization && (
                      <span className="text-xs text-slate-500 truncate">
                        {customer.organization}
                      </span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </PopoverContent>
      </Popover>

      {/* MOBILE */}
      {!isDesktop && (
        <BottomSheet
          open={showAddNew}
          onOpenChange={setShowAddNew}
          title="New Client"
          showFooter={false}
          maxHeight="90vh"
        >
          <CustomerForm
            onSubmit={handleCreateCustomer}
            onCancel={() => setShowAddNew(false)}
          />
        </BottomSheet>
      )}

      {/* DESKTOP */}
      {isDesktop && (
  <Dialog open={showAddNew} onOpenChange={setShowAddNew}>
    <DialogContent className="max-w-4xl p-0 overflow-hidden">
      <div className="max-h-[90vh] overflow-y-auto">
        <CustomerForm
          onSubmit={handleCreateCustomer}
          onCancel={() => setShowAddNew(false)}
        />
      </div>
    </DialogContent>
  </Dialog>
)}

    </>
  );
}
