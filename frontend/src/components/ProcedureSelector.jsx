import { useMemo, useState } from "react";

const CUSTOM_OPTION = "__CUSTOM__";

function ProcedureSelector({ services = [], value = "", onChange, error = "", label = "Procedure Name *" }) {
  const [search, setSearch] = useState("");
  const [customMode, setCustomMode] = useState(false);

  const inCatalog = useMemo(
    () => services.some((s) => s.serviceName.toLowerCase() === (value || "").trim().toLowerCase()),
    [services, value]
  );

  const showCustomInput = customMode || (Boolean(value) && !inCatalog && services.length > 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return services;
    return services.filter((s) =>
      s.serviceName.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
    );
  }, [services, search]);

  const selectValue = showCustomInput ? CUSTOM_OPTION : (inCatalog ? value : "");

  return (
    <div style={{ display: "grid", gap: 6 }}>
      <label style={{ display: "grid", gap: 6 }}>
        <span>{label}</span>
        {services.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: 8 }}>
            <input
              type="text"
              placeholder="Filter catalog..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              value={selectValue}
              aria-invalid={Boolean(error)}
              onChange={(e) => {
                const chosen = e.target.value;
                if (chosen === CUSTOM_OPTION) {
                  setCustomMode(true);
                  if (inCatalog) onChange("");
                } else {
                  setCustomMode(false);
                  onChange(chosen);
                }
              }}
            >
              <option value="">-- Select Procedure --</option>
              {filtered.map((s) => (
                <option key={s.id || s.serviceName} value={s.serviceName}>
                  {s.serviceName} ({s.category})
                </option>
              ))}
              <option value={CUSTOM_OPTION}>+ Custom Procedure...</option>
            </select>
          </div>
        )}
        {(showCustomInput || services.length === 0) && (
          <input
            type="text"
            maxLength="120"
            value={value}
            placeholder="Enter custom procedure name..."
            aria-invalid={Boolean(error)}
            onChange={(e) => onChange(e.target.value)}
          />
        )}
      </label>
      {error && <small className="appointment-field-error">{error}</small>}
    </div>
  );
}

export default ProcedureSelector;
