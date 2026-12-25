export function AgeConfirm({
  checked,
  onChange,
  id = "age-confirm",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  id?: string;
}) {
  return (
    <label
      htmlFor={id}
      style={{
        display: "flex",
        gap: 10,
        alignItems: "flex-start",
        cursor: "pointer",
        lineHeight: 1.45,
      }}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        required
        style={{ marginTop: 3, width: 18, height: 18, accentColor: "var(--gold)", flex: "0 0 auto" }}
      />
      <span className="muted" style={{ fontSize: 14 }}>
        I confirm I am 18 or older. Soraya Club is an adults-only lounge, and its companions are AI characters, not real people.
      </span>
    </label>
  );
}
