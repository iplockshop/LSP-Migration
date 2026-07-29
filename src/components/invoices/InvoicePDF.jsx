import React from "react";
import { api } from "@/api/apiClient";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";

function normalizeInvoice(raw) {
  if (!raw) return raw;

  const customer = raw.customer || {};
  const customerName =
    raw.customer_name ||
    customer.payee ||
    `${customer.first_name || ""} ${customer.last_name || ""}`.trim() ||
    "N/A";
  const customerAddress =
    raw.customer_address ||
    [customer.street, customer.city, customer.state, customer.zip]
      .filter(Boolean)
      .join(", ") ||
    "";
  const customerPhone =
    raw.customer_phone || customer.work_phone || customer.mobile_phone || "";
  const customerEmail = raw.customer_email || customer.email || "";

  const items = raw.items || raw.line_items || raw.services || [];
  const normalizedItems = items.map((item) => {
    const rawItem = item || {};
    const quantity = rawItem.quantity || rawItem.qty || 1;
    const unitPrice =
      rawItem.unit_price || rawItem.price || rawItem.rate || 0;
    return {
      product_name:
        rawItem.product_name ||
        rawItem.name ||
        rawItem.item_name ||
        rawItem.description ||
        "N/A",
      description: rawItem.description || rawItem.note || "",
      quantity,
      unit_price: unitPrice,
      total:
        rawItem.total ||
        rawItem.amount ||
        rawItem.line_total ||
        quantity * unitPrice,
    };
  });

  return {
    ...raw,
    customer_name: customerName,
    customer_address: customerAddress,
    customer_phone: customerPhone,
    customer_email: customerEmail,
    items: normalizedItems,
  };
}

export default function InvoicePDF({ invoice: rawInvoice }) {
  const invoice = normalizeInvoice(rawInvoice);
  const { data: appSettings } = useQuery({
    queryKey: ["app-settings"],
    queryFn: async () => {
      const results = await api.get("/app-settings")
      return results.length > 0 ? results[0] : null;
    },
  });

  if (!invoice) {
    return (
      <div className="p-8 text-center text-red-600">No invoice data provided</div>
    );
  }

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(amount || 0);

  return (
    <div
      style={{
        width: "8.5in",
        minHeight: "11in",
        backgroundColor: "#ffffff",
        margin: "0 auto",
        padding: "0.6in 0.7in",
        fontFamily: "Arial, sans-serif",
        fontSize: "9pt",
        color: "#000000",
        boxSizing: "border-box",
      }}
    >
      {/* HEADER - Larger & More Professional */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          width: "100%",
          marginBottom: "25px",
          paddingBottom: "15px",
          borderBottom: "3px solid #9ca3af",
          minHeight: "120px",
        }}
      >
        {/* Logo + Company Info */}
        <div style={{ display: "flex", alignItems: "flex-start", gap: "15px" }}>
          {appSettings?.invoice_logo ? (
            <img
              src={appSettings.invoice_logo}
              alt="Logo"
              style={{
                width: "120px",
                height: "120px",
                objectFit: "contain",
              }}
            />
          ) : (
            <div
              style={{
                width: "120px",
                height: "120px",
                background: "linear-gradient(135deg, #0B1F3F, #2C3E50)",
                borderRadius: "8px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#D4AF37",
                fontSize: "48pt",
                fontWeight: "bold",
              }}
            >
              {(appSettings?.company_name || "L").charAt(0)}
            </div>
          )}

          <div style={{ paddingTop: "8px" }}>
            <div style={{ fontWeight: "bold", fontSize: "14pt", marginBottom: "6px" }}>
              {appSettings?.company_name || "Locksmith Pro"}
            </div>
            <div style={{ fontSize: "9pt", lineHeight: 1.4, color: "#374151" }}>
              <div>{appSettings?.company_address_line_1}</div>
              <div>{appSettings?.company_city_state_zip}</div>
              <div style={{ marginTop: "4px" }}>Phone: {appSettings?.company_phone}</div>
              <div>Email: {appSettings?.company_email}</div>
            </div>
          </div>
        </div>

        {/* Invoice Metadata */}
        <div style={{ textAlign: "right", paddingTop: "8px" }}>
          <div
            style={{
              fontWeight: "bold",
              fontSize: "24pt",
              marginBottom: "12px",
              color: "#1f2937",
            }}
          >
            INVOICE
          </div>
          <div style={{ fontSize: "9pt", lineHeight: 1.6 }}>
            <div>
              <strong>Invoice #:</strong> {invoice.invoice_number}
            </div>
            <div>
              <strong>Date:</strong>{" "}
              {invoice.date ? format(new Date(invoice.date), "MM/dd/yyyy") : "N/A"}
            </div>
            {invoice.due_date && (
              <div>
                <strong>Due Date:</strong>{" "}
                {format(new Date(invoice.due_date), "MM/dd/yyyy")}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* BILL TO + JOB LOCATION - Side by Side Boxes */}
      <table
        style={{
          width: "100%",
          fontSize: "9pt",
          borderCollapse: "collapse",
          marginBottom: "20px",
        }}
      >
        <thead>
          <tr>
            <th
              style={{
                backgroundColor: "#e5e7eb",
                padding: "8px 10px",
                textAlign: "left",
                border: "1px solid #9ca3af",
                fontWeight: "bold",
                fontSize: "10pt",
                width: "50%",
              }}
            >
              Bill To
            </th>
            <th
              style={{
                backgroundColor: "#e5e7eb",
                padding: "8px 10px",
                textAlign: "left",
                border: "1px solid #9ca3af",
                fontWeight: "bold",
                fontSize: "10pt",
                width: "50%",
              }}
            >
              Job Location
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td
              style={{
                padding: "10px",
                border: "1px solid #9ca3af",
                verticalAlign: "top",
                backgroundColor: "#fefefe",
              }}
            >
              <div style={{ fontWeight: "bold", marginBottom: "4px" }}>
                {invoice.customer_name || "N/A"}
              </div>
              {invoice.customer_address && (
                <div style={{ whiteSpace: "pre-line", marginBottom: "4px" }}>
                  {invoice.customer_address}
                </div>
              )}
              {invoice.customer_phone && (
                <div style={{ marginTop: "4px" }}>Phone: {invoice.customer_phone}</div>
              )}
              {invoice.customer_email && (
                <div>Email: {invoice.customer_email}</div>
              )}
            </td>

            <td
              style={{
                padding: "10px",
                border: "1px solid #9ca3af",
                verticalAlign: "top",
                backgroundColor: "#fefefe",
              }}
            >
              {invoice.job_location_name && (
                <div style={{ fontWeight: "bold", marginBottom: "4px" }}>
                  {invoice.job_location_name}
                </div>
              )}

              {invoice.job_location ? (
                <div style={{ whiteSpace: "pre-line" }}>
                  {invoice.job_location}
                </div>
              ) : invoice.customer_address ? (
                <>
                  <div>{invoice.customer_name}</div>
                  <div style={{ whiteSpace: "pre-line" }}>{invoice.customer_address}</div>
                </>
              ) : null}
            </td>
          </tr>
        </tbody>
      </table>

      {/* LINE ITEMS TABLE - Clean Professional Layout */}
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          marginBottom: "20px",
          fontSize: "9pt",
        }}
      >
        <thead>
          <tr style={{ backgroundColor: "#e5e7eb" }}>
            <th
              style={{
                padding: "8px",
                border: "1px solid #9ca3af",
                textAlign: "left",
                fontWeight: "bold",
                width: "50%",
              }}
            >
              Item / Description
            </th>
            <th
              style={{
                padding: "8px",
                border: "1px solid #9ca3af",
                textAlign: "center",
                fontWeight: "bold",
                width: "10%",
              }}
            >
              Qty
            </th>
            <th
              style={{
                padding: "8px",
                border: "1px solid #9ca3af",
                textAlign: "right",
                fontWeight: "bold",
                width: "20%",
              }}
            >
              Unit Price
            </th>
            <th
              style={{
                padding: "8px",
                border: "1px solid #9ca3af",
                textAlign: "right",
                fontWeight: "bold",
                width: "20%",
              }}
            >
              Amount
            </th>
          </tr>
        </thead>

        <tbody>
          {((invoice.items || invoice.line_items || [])).length === 0 ? (
            <tr>
              <td
                colSpan={4}
                style={{
                  padding: "15px",
                  textAlign: "center",
                  border: "1px solid #9ca3af",
                }}
              >
                No items
              </td>
            </tr>
          ) : (
            (invoice.items || invoice.line_items || []).map((item, index) => (
              <tr key={index}>
                <td style={{ border: "1px solid #9ca3af", padding: "8px" }}>
                  <div style={{ fontWeight: "bold" }}>
                    {item.product_name || "N/A"}
                  </div>
                  {item.description && (
                    <div style={{ fontSize: "8pt", color: "#6b7280", marginTop: "2px" }}>
                      {item.description}
                    </div>
                  )}
                </td>
                <td
                  style={{
                    border: "1px solid #9ca3af",
                    textAlign: "center",
                    padding: "8px",
                  }}
                >
                  {item.quantity}
                </td>
                <td
                  style={{
                    border: "1px solid #9ca3af",
                    textAlign: "right",
                    padding: "8px",
                  }}
                >
                  {formatCurrency(item.unit_price)}
                </td>
                <td
                  style={{
                    border: "1px solid #9ca3af",
                    textAlign: "right",
                    padding: "8px",
                    fontWeight: "bold",
                  }}
                >
                  {formatCurrency(item.total)}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* TOTALS BLOCK - Right Aligned */}
      <table
        style={{
          width: "280px",
          marginLeft: "auto",
          borderCollapse: "collapse",
          fontSize: "9pt",
          marginBottom: "20px",
        }}
      >
        <tbody>
          <tr>
            <td
              style={{
                backgroundColor: "#e5e7eb",
                border: "1px solid #9ca3af",
                padding: "6px",
                fontWeight: "bold",
                textAlign: "right",
              }}
            >
              Subtotal
            </td>
            <td
              style={{
                border: "1px solid #9ca3af",
                padding: "6px",
                textAlign: "right",
              }}
            >
              {formatCurrency(invoice.subtotal)}
            </td>
          </tr>

          {!invoice.tax_exempt && invoice.tax_rate > 0 && (
            <tr>
              <td
                style={{
                  backgroundColor: "#e5e7eb",
                  border: "1px solid #9ca3af",
                  padding: "6px",
                  fontWeight: "bold",
                  textAlign: "right",
                }}
              >
                Sales Tax ({invoice.tax_rate}%)
              </td>
              <td
                style={{
                  border: "1px solid #9ca3af",
                  padding: "6px",
                  textAlign: "right",
                }}
              >
                {formatCurrency(invoice.tax_amount)}
              </td>
            </tr>
          )}

          {invoice.tax_exempt && (
            <tr>
              <td
                style={{
                  backgroundColor: "#e5e7eb",
                  border: "1px solid #9ca3af",
                  padding: "6px",
                  fontWeight: "bold",
                  textAlign: "right",
                }}
              >
                Sales Tax
              </td>
              <td
                style={{
                  border: "1px solid #9ca3af",
                  padding: "6px",
                  textAlign: "right",
                  color: "#10b981",
                  fontWeight: "bold",
                }}
              >
                EXEMPT
              </td>
            </tr>
          )}

          <tr>
            <td
              style={{
                backgroundColor: "#d1d5db",
                border: "1px solid #9ca3af",
                padding: "8px",
                fontWeight: "bold",
                fontSize: "11pt",
                textAlign: "right",
              }}
            >
              Total
            </td>
            <td
              style={{
                backgroundColor: "#f3f4f6",
                border: "1px solid #9ca3af",
                padding: "8px",
                fontWeight: "bold",
                fontSize: "11pt",
                textAlign: "right",
              }}
            >
              {formatCurrency(invoice.total)}
            </td>
          </tr>

          {invoice.amount_paid > 0 && (
            <>
              <tr>
                <td
                  style={{
                    backgroundColor: "#e5e7eb",
                    border: "1px solid #9ca3af",
                    padding: "6px",
                    fontWeight: "bold",
                    textAlign: "right",
                  }}
                >
                  Paid
                </td>
                <td
                  style={{
                    border: "1px solid #9ca3af",
                    padding: "6px",
                    textAlign: "right",
                    color: "#10b981",
                    fontWeight: "bold",
                  }}
                >
                  {formatCurrency(invoice.amount_paid)}
                </td>
              </tr>

              <tr>
                <td
                  style={{
                    backgroundColor: "#d1d5db",
                    border: "1px solid #9ca3af",
                    padding: "8px",
                    fontWeight: "bold",
                    textAlign: "right",
                    fontSize: "11pt",
                  }}
                >
                  Balance Due
                </td>
                <td
                  style={{
                    backgroundColor: "#fef3c7",
                    border: "1px solid #9ca3af",
                    padding: "8px",
                    textAlign: "right",
                    fontWeight: "bold",
                    color: "#dc2626",
                    fontSize: "11pt",
                  }}
                >
                  {formatCurrency(invoice.total - invoice.amount_paid)}
                </td>
              </tr>
            </>
          )}
        </tbody>
      </table>

      {/* FOOTER - Professional Terms */}
      <div
        style={{
          marginTop: "30px",
          paddingTop: "15px",
          borderTop: "2px solid #d1d5db",
          textAlign: "center",
          fontSize: "7pt",
          color: "#666",
          lineHeight: 1.5,
        }}
      >
        <p>
          Customer confirms satisfactory completion of service. All charges are undisputable.<br />
          All parts and labor are guaranteed for 90 days unless otherwise specified.<br />
          Manufacturer warranties beyond 90 days must be handled directly with the manufacturer.
        </p>
      </div>
    </div>
  );
}