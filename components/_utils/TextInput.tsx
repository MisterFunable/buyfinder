export default function TextInput ({ title, hint, value, name, type = 'text', placeholder = '', required, disabled, update }: {
  title: string,
  hint?: string,
  value: string,
  name: string,
  type?: string,
  placeholder?: string,
  required?: boolean,
  disabled?: boolean,
  update: (value: string) => void
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="font-bold">{title}</label>
      <input
        id={name}
        type={type}
        name={name}
        className="h-10 rounded-md border border-zinc-300 bg-white px-3 shadow-inner placeholder:text-zinc-500 dark:border-zinc-600 dark:bg-zinc-700 dark:placeholder:text-zinc-400"
        value={value}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        aria-describedby={hint ? `${name}-hint` : undefined}
        onChange={(e) => update(e.target.value)}
      />
      {!!hint && <p id={`${name}-hint`} className="muted text-sm">{hint}</p>}
    </div>
  )
}
