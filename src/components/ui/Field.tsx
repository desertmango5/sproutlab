export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  /** Right-aligned note beside the label — plain text, or a live readout. */
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="label-micro">{label}</span>
        {hint !== undefined && hint !== null && (
          <span className="text-[12px] text-faint">{hint}</span>
        )}
      </div>
      {children}
    </div>
  );
}
