interface Props {
  value: number;
  max: number;
  kind: 'hp' | 'enemy' | 'xp';
  label?: string;
}

export const Bar = ({ value, max, kind, label }: Props) => {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className={`bar bar-${kind}`}>
      <div className="bar-fill" style={{ width: `${pct}%` }} />
      <span className="bar-text">{label ?? `${Math.ceil(value)} / ${Math.ceil(max)}`}</span>
    </div>
  );
};
