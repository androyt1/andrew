export default function SectionLabel({ index, children }) {
  return (
    <div className="label mono">
      <span className="label-index">({index})</span>
      <span className="label-text">{children}</span>
      <span className="label-line" />
    </div>
  );
}
