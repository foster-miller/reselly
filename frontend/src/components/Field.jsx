import { useId } from 'react'

const control =
  'min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-muted focus:border-primary'

function Wrapper({ id, label, hint, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-sm text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm font-medium text-loss">
          {error}
        </p>
      )}
    </div>
  )
}

export function Input({ label, hint, error, className = '', ...rest }) {
  const id = useId()
  return (
    <Wrapper id={id} label={label} hint={hint} error={error}>
      <input id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} className={`${control} ${className}`} {...rest} />
    </Wrapper>
  )
}

// Money fields: decimal keypad on phones, never negative
export function MoneyInput(props) {
  return <Input type="number" inputMode="decimal" step="0.01" min="0" {...props} />
}

export function Select({ label, hint, error, className = '', children, ...rest }) {
  const id = useId()
  return (
    <Wrapper id={id} label={label} hint={hint} error={error}>
      <select id={id} aria-invalid={Boolean(error)} className={`${control} ${className}`} {...rest}>
        {children}
      </select>
    </Wrapper>
  )
}
