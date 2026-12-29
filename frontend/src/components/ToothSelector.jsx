import "./ToothSelector.css";

const UPPER_RIGHT = ["18", "17", "16", "15", "14", "13", "12", "11"];
const UPPER_LEFT = ["21", "22", "23", "24", "25", "26", "27", "28"];
const LOWER_RIGHT = ["48", "47", "46", "45", "44", "43", "42", "41"];
const LOWER_LEFT = ["31", "32", "33", "34", "35", "36", "37", "38"];

const ALL_TEETH = [...UPPER_RIGHT, ...UPPER_LEFT, ...LOWER_RIGHT, ...LOWER_LEFT];

const SCOPES = [
  "Full Mouth",
  "Upper Arch",
  "Lower Arch",
  "General (No Specific Tooth)",
];

function parseSelectedTeeth(value) {
  if (!value || SCOPES.includes(value)) return [];
  return value
    .split(",")
    .map((t) => t.trim())
    .filter((t) => ALL_TEETH.includes(t));
}

function ToothSelector({ value = "", onChange }) {
  const isScope = SCOPES.includes(value);
  const selectedTeeth = parseSelectedTeeth(value);

  const toggleScope = (scope) => {
    onChange(value === scope ? "" : scope);
  };

  const toggleTooth = (tooth) => {
    const next = selectedTeeth.includes(tooth)
      ? selectedTeeth.filter((t) => t !== tooth)
      : [...selectedTeeth, tooth];
    const ordered = ALL_TEETH.filter((t) => next.includes(t));
    onChange(ordered.join(", "));
  };

  return (
    <div className="tooth-selector">
      <div className="tooth-selector-head">
        <span>Tooth / Arch Selection</span>
        <small className="tooth-selector-summary">
          {value ? `Selected: ${value}` : "Optional — click teeth or scope"}
        </small>
      </div>

      <div className="tooth-scope-bar">
        {SCOPES.map((scope) => (
          <button
            key={scope}
            type="button"
            className={`tooth-scope-btn ${value === scope ? "active" : ""}`}
            onClick={() => toggleScope(scope)}
          >
            {scope}
          </button>
        ))}
        {value && (
          <button type="button" className="tooth-clear-btn" onClick={() => onChange("")}>
            Clear
          </button>
        )}
      </div>

      <div className={`tooth-grid-wrap ${isScope ? "scope-active" : ""}`}>
        <div className="tooth-arch-label">Upper Arch (Right 18–11 | Left 21–28)</div>
        <div className="tooth-arch-row">
          <div className="tooth-quadrant">
            {UPPER_RIGHT.map((t) => (
              <button
                key={t}
                type="button"
                className={`tooth-btn ${selectedTeeth.includes(t) ? "selected" : ""}`}
                onClick={() => toggleTooth(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <span className="tooth-midline" aria-hidden="true" />
          <div className="tooth-quadrant">
            {UPPER_LEFT.map((t) => (
              <button
                key={t}
                type="button"
                className={`tooth-btn ${selectedTeeth.includes(t) ? "selected" : ""}`}
                onClick={() => toggleTooth(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="tooth-arch-row">
          <div className="tooth-quadrant">
            {LOWER_RIGHT.map((t) => (
              <button
                key={t}
                type="button"
                className={`tooth-btn ${selectedTeeth.includes(t) ? "selected" : ""}`}
                onClick={() => toggleTooth(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <span className="tooth-midline" aria-hidden="true" />
          <div className="tooth-quadrant">
            {LOWER_LEFT.map((t) => (
              <button
                key={t}
                type="button"
                className={`tooth-btn ${selectedTeeth.includes(t) ? "selected" : ""}`}
                onClick={() => toggleTooth(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="tooth-arch-label">Lower Arch (Right 48–41 | Left 31–38)</div>
      </div>
    </div>
  );
}

export default ToothSelector;
