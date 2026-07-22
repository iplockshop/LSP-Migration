import React from "react";
import { api } from "@/api/apiClient";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";

function normalizeEstimate(raw) {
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
    estimate_number: raw.estimate_number || raw.quote_number,
    quote_number: raw.quote_number || raw.estimate_number,
    customer_name: customerName,
    customer_address: customerAddress,
    customer_phone: customerPhone,
    customer_email: customerEmail,
    items: normalizedItems,
  };
}

export default function EstimatePDF({ estimate: rawEstimate }) {
  const estimate = normalizeEstimate(rawEstimate);
  const { data: appSettings } = useQuery({
    queryKey: ["app-settings"],
    queryFn: async () => {
      const results = await api.get("/app-settings");
      return results.length > 0 ? results[0] : null;
    },
  });

  if (!estimate) {
    return (
      <div className="p-8 text-center text-red-600">
        No estimate data provided
      </div>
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
        boxSizing: "border-box",
        margin: "0 auto",
        padding: "0.6in 0.7in",
        backgroundColor: "#ffffff",
        fontFamily: "Arial, sans-serif",
        fontSize: "9pt",
        color: "#000000",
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

        {/* Estimate Metadata */}
        <div style={{ textAlign: "right", paddingTop: "8px" }}>
          <div
            style={{
              fontWeight: "bold",
              fontSize: "24pt",
              marginBottom: "12px",
              color: "#1f2937",
            }}
          >
            ESTIMATE
          </div>
          <div style={{ fontSize: "9pt", lineHeight: 1.6 }}>
            <div>
              <strong>Estimate #:</strong> {estimate.quote_number || "N/A"}
            </div>
            <div>
              <strong>Date:</strong>{" "}
              {estimate.date ? format(new Date(estimate.date), "MM/dd/yyyy") : "N/A"}
            </div>
            {estimate.valid_until && (
              <div>
                <strong>Valid Until:</strong>{" "}
                {format(new Date(estimate.valid_until), "MM/dd/yyyy")}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CUSTOMER & JOB LOCATION - Side by Side Boxes */}
      <table
        style={{
          width: "100%",
          marginBottom: "20px",
          fontSize: "9pt",
          borderCollapse: "collapse",
        }}
      >
        <thead>
          <tr>
            <th
              style={{
                backgroundColor: "#e5e7eb",
                padding: "8px 10px",
                textAlign: "left",
                fontWeight: "bold",
                border: "1px solid #9ca3af",
                width: "50%",
                fontSize: "10pt",
              }}
            >
              Customer
            </th>
            <th
              style={{
                backgroundColor: "#e5e7eb",
                padding: "8px 10px",
                textAlign: "left",
                fontWeight: "bold",
                border: "1px solid #9ca3af",
                width: "50%",
                fontSize: "10pt",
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
              <div
                style={{ fontWeight: "bold", marginBottom: "4px" }}
              >
                {estimate.customer_name || "N/A"}
              </div>
              {estimate.customer_address && (
                <div style={{ whiteSpace: "pre-line", marginBottom: "4px" }}>
                  {estimate.customer_address}
                </div>
              )}
              {estimate.customer_phone && (
                <div style={{ marginTop: "4px" }}>
                  Phone: {estimate.customer_phone}
                </div>
              )}
              {estimate.customer_email && (
                <div>Email: {estimate.customer_email}</div>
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
              {estimate.job_location_name && (
                <div
                  style={{
                    fontWeight: "bold",
                    marginBottom: "4px",
                  }}
                >
                  {estimate.job_location_name}
                </div>
              )}
              {estimate.job_location ? (
                <div style={{ whiteSpace: "pre-line" }}>
                  {estimate.job_location}
                </div>
              ) : estimate.customer_address ? (
                <>
                  <div>{estimate.customer_name}</div>
                  <div style={{ whiteSpace: "pre-line" }}>
                    {estimate.customer_address}
                  </div>
                </>
              ) : null}
            </td>
          </tr>
        </tbody>
      </table>

      {/* LINE ITEMS - Clean Professional Layout */}
      <table
        style={{
          width: "100%",
          marginBottom: "20px",
          fontSize: "9pt",
          borderCollapse: "collapse",
        }}
      >
        <thead>
          <tr style={{ backgroundColor: "#e5e7eb" }}>
            <th
              style={{
                padding: "8px",
                textAlign: "left",
                fontWeight: "bold",
                border: "1px solid #9ca3af",
                width: "50%",
              }}
            >
              Item / Description
            </th>
            <th
              style={{
                padding: "8px",
                textAlign: "center",
                fontWeight: "bold",
                border: "1px solid #9ca3af",
                width: "10%",
              }}
            >
              Qty
            </th>
            <th
              style={{
                padding: "8px",
                textAlign: "right",
                fontWeight: "bold",
                border: "1px solid #9ca3af",
                width: "20%",
              }}
            >
              Unit Price
            </th>
            <th
              style={{
                padding: "8px",
                textAlign: "right",
                fontWeight: "bold",
                border: "1px solid #9ca3af",
                width: "20%",
              }}
            >
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {(estimate.items || []).length === 0 ? (
            <tr>
              <td
                colSpan="4"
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
            (estimate.items || estimate.line_items || []).map((item, index) => (
              <tr key={index}>
                <td
                  style={{
                    padding: "8px",
                    border: "1px solid #9ca3af",
                  }}
                >
                  <div style={{ fontWeight: "bold" }}>
                    {item.product_name || "N/A"}
                  </div>
                  {item.description && (
                    <div
                      style={{
                        color: "#6b7280",
                        marginTop: "2px",
                        fontSize: "8pt",
                      }}
                    >
                      {item.description}
                    </div>
                  )}
                </td>
                <td
                  style={{
                    padding: "8px",
                    border: "1px solid #9ca3af",
                    textAlign: "center",
                  }}
                >
                  {item.quantity || 0}
                </td>
                <td
                  style={{
                    padding: "8px",
                    border: "1px solid #9ca3af",
                    textAlign: "right",
                  }}
                >
                  {formatCurrency(item.unit_price)}
                </td>
                <td
                  style={{
                    padding: "8px",
                    border: "1px solid #9ca3af",
                    textAlign: "right",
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

      {/* TOTALS - Right Aligned */}
      <table
        style={{
          marginLeft: "auto",
          width: "280px",
          marginBottom: "20px",
          fontSize: "9pt",
          borderCollapse: "collapse",
        }}
      >
        <tbody>
          <tr>
            <td
              style={{
                backgroundColor: "#e5e7eb",
                padding: "6px",
                fontWeight: "bold",
                border: "1px solid #9ca3af",
                textAlign: "right",
              }}
            >
              Subtotal
            </td>
            <td
              style={{
                padding: "6px",
                border: "1px solid #9ca3af",
                textAlign: "right",
              }}
            >
              {formatCurrency(estimate.subtotal)}
            </td>
          </tr>
          {!estimate.tax_exempt && estimate.tax_rate > 0 && (
            <tr>
              <td
                style={{
                  backgroundColor: "#e5e7eb",
                  padding: "6px",
                  fontWeight: "bold",
                  border: "1px solid #9ca3af",
                  textAlign: "right",
                }}
              >
                Sales Tax ({estimate.tax_rate}%)
              </td>
              <td
                style={{
                  padding: "6px",
                  border: "1px solid #9ca3af",
                  textAlign: "right",
                }}
              >
                {formatCurrency(estimate.tax_amount)}
              </td>
            </tr>
          )}
          {estimate.tax_exempt && (
            <tr>
              <td
                style={{
                  backgroundColor: "#e5e7eb",
                  padding: "6px",
                  fontWeight: "bold",
                  border: "1px solid #9ca3af",
                  textAlign: "right",
                }}
              >
                Sales Tax
              </td>
              <td
                style={{
                  padding: "6px",
                  border: "1px solid #9ca3af",
                  textAlign: "right",
                  color: "#10b981",
                  fontWeight: "bold",
                }}
              >
                TAX EXEMPT
              </td>
            </tr>
          )}
          <tr>
            <td
              style={{
                backgroundColor: "#d1d5db",
                padding: "8px",
                fontWeight: "bold",
                border: "1px solid #9ca3af",
                textAlign: "right",
                fontSize: "11pt",
              }}
            >
              Total
            </td>
            <td
              style={{
                backgroundColor: "#f3f4f6",
                padding: "8px",
                border: "1px solid #9ca3af",
                textAlign: "right",
                fontWeight: "bold",
                fontSize: "11pt",
              }}
            >
              {formatCurrency(estimate.total)}
            </td>
          </tr>
        </tbody>
      </table>

      {/* NOTES */}
      {estimate.notes && (
        <div
          style={{
            marginBottom: "20px",
            padding: "10px",
            backgroundColor: "#f9fafb",
            border: "1px solid #d1d5db",
            borderRadius: "6px",
            fontSize: "9pt",
          }}
        >
          <div
            style={{ fontWeight: "bold", marginBottom: "6px" }}
          >
            Notes:
          </div>
          <div style={{ whiteSpace: "pre-wrap" }}>
            {estimate.notes}
          </div>
        </div>
      )}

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
