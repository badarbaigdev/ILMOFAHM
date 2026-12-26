"use client";

const OPTIONS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
] as const;

export function StudentGenderField({
  name = "gender",
  defaultValue,
  variant = "dialog",
}: {
  name?: string;
  defaultValue?: string | null;
  variant?: "dialog" | "profile";
}) {
  const checked = defaultValue === "female" || defaultValue === "male" ? defaultValue : undefined;
  const labelClass = variant === "profile" ? "text-sm font-medium text-ink" : "text-sm font-medium text-ink";
  const wrapClass = variant === "profile" ? "space-y-2" : "space-y-2";

  return (
    <fieldset className={wrapClass}>
      <legend className={labelClass}>
        Gender<span className="text-red-700"> *</span>
      </legend>
      <div className="flex flex-wrap gap-4">
        {OPTIONS.map((opt) => (
          <label key={opt.value} className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink">
            <input
              type="radio"
              name={name}
              value={opt.value}
              required
              defaultChecked={checked === opt.value}
              className="size-4 border-line text-teal focus-visible:outline-teal"
            />
            {opt.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
