interface Props<T extends string> {
  value: T;
  options: { id: T; label: string; badge?: boolean }[];
  onChange: (id: T) => void;
}

/** Two- or three-way switch shown at the top of a tab. */
export const Segmented = <T extends string>({ value, options, onChange }: Props<T>) => (
  <div className="segmented" role="tablist">
    {options.map((o) => (
      <button
        key={o.id}
        role="tab"
        aria-selected={value === o.id}
        className={value === o.id ? 'active' : ''}
        onClick={() => onChange(o.id)}
      >
        {o.label}
        {o.badge && <span className="dot" aria-hidden />}
      </button>
    ))}
  </div>
);
