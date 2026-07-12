import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export default function KeyForm({ data, onSave, onCancel, THEME }) {
  if (!data) return null;

  const [form, setForm] = useState(data);
  const [imagePreview, setImagePreview] = useState(
    data.templateImage ? `/keys/images/${data.templateImage}` : null
  );

  useEffect(() => {
    setForm(data);
    setImagePreview(
      data.templateImage ? `/keys/images/${data.templateImage}` : null
    );
  }, [data]);

  const handleImageUpload = (file) => {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);

    setForm((prev) => ({
      ...prev,
      templateImage: file.name,
      _imageFile: file,
    }));
  };

  const LABEL_STYLE = {
    color: THEME.green,
    fontSize: "11px",
    fontWeight: "600",
    textTransform: "uppercase",
    marginBottom: "4px",
    display: "block",
  };

  const INPUT_STYLE = {
    background: "#020617",
    color: "#e5e7eb",
    border: "1px solid #334155",
    borderRadius: "4px",
    padding: "6px",
    fontSize: "13px",
    width: "100%",
  };

  return createPortal(
    <div
      onClick={onCancel}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.75)",
        zIndex: 999999,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        paddingTop: "20px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "560px",
          background: THEME.panel,
          borderRadius: "10px",
          padding: "18px",
          border: "1px solid #334155",
          boxShadow: "0 30px 80px rgba(0,0,0,0.8)",
          color: "#e5e7eb",
        }}
      >
        {/* HEADER */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "16px",
          }}
        >
          <h2 style={{ color: THEME.accent, margin: 0 }}>
            {form.id ? "Edit Key Details" : "Add New Key"}
          </h2>
          <button
            onClick={onCancel}
            style={{
              background: "#1f2933",
              color: "#e5e7eb",
              border: "1px solid #334155",
              borderRadius: "4px",
              padding: "4px 8px",
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>

        {/* FORM */}
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {/* Make / Keyway */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label style={LABEL_STYLE}>Make</label>
              <input
                style={INPUT_STYLE}
                value={form.make || ""}
                onChange={(e) => setForm({ ...form, make: e.target.value })}
              />
            </div>

            <div>
              <label style={LABEL_STYLE}>Keyway</label>
              <input
                style={INPUT_STYLE}
                value={form.keyway || ""}
                onChange={(e) => setForm({ ...form, keyway: e.target.value })}
              />
            </div>
          </div>

          {/* Spacing */}
          <div>
            <label style={LABEL_STYLE}>Spacing (Side A)</label>
            <input
              style={INPUT_STYLE}
              value={Array.isArray(form.spacingA) ? form.spacingA.join(", ") : ""}
              onChange={(e) =>
                setForm({
                  ...form,
                  spacingA: e.target.value
                    .split(",")
                    .map((n) => parseInt(n.trim()))
                    .filter((n) => !isNaN(n)),
                })
              }
            />
          </div>
          {/* Spacing Side B (only for double sided keys) */}
{form.sides === 2 && (
  <div>
    <label style={LABEL_STYLE}>Spacing (Side B)</label>
    <input
      style={INPUT_STYLE}
      value={Array.isArray(form.spacingB) ? form.spacingB.join(", ") : ""}
      onChange={(e) =>
        setForm({
          ...form,
          spacingB: e.target.value
            .split(",")
            .map((n) => parseInt(n.trim()))
            .filter((n) => !isNaN(n)),
        })
      }
    />
  </div>
)}

          {/* Depth / Sides */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label style={LABEL_STYLE}>Depth Levels</label>
              <input
                type="number"
                style={INPUT_STYLE}
                value={form.depthLevels || 4}
                onChange={(e) =>
                  setForm({ ...form, depthLevels: parseInt(e.target.value) || 0 })
                }
              />
            </div>

            <div>
              <label style={LABEL_STYLE}>Sides</label>
              <select
                style={INPUT_STYLE}
                value={form.sides || 1}
                onChange={(e) =>
                  setForm({ ...form, sides: parseInt(e.target.value) })
                }
              >
                <option value={1}>Single Sided</option>
                <option value={2}>Double Sided</option>
              </select>
            </div>
          </div>

          {/* Image */}
          <div
            style={{
              background: "#0f172a",
              padding: "10px",
              borderRadius: "6px",
              border: "1px solid #334155",
            }}
          >
            <label style={LABEL_STYLE}>Template Image</label>

            <input
              type="file"
              accept="image/*"
              style={{ color: "#e5e7eb", marginBottom: "8px" }}
              onChange={(e) => handleImageUpload(e.target.files[0])}
            />

            <div
              style={{
                height: "120px",
                background: "#020617",
                border: "1px solid #334155",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Preview"
                  style={{ maxHeight: "100%", maxWidth: "100%" }}
                />
              ) : (
                <span style={{ color: "#94a3b8", fontSize: "11px" }}>
                  No Image Preview
                </span>
              )}
            </div>

            <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "6px" }}>
              File: {form.templateImage || "—"}
            </div>
          </div>

          {/* SAVE */}
          <button
            onClick={() => onSave(form)}
            style={{
              background: THEME.green,
              color: "#020617",
              fontWeight: "bold",
              padding: "12px",
              borderRadius: "6px",
              border: "none",
              cursor: "pointer",
              fontSize: "14px",
            }}
          >
            💾 Save Key
          </button>
        </div>
      </div>
    </div>,
    document.getElementById("modal-root")
  );
}
