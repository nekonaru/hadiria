import type { FormField } from '@/lib/db/types'
import { splitMultiValue } from '@/lib/events/schema'

interface Props {
  field: FormField
  namePrefix?: string
  idSuffix?: string
  defaultValue?: string
  autoFocus?: boolean
}

function isChecked(defaultValue: string | undefined, option: string): boolean {
  if (!defaultValue) return false
  return splitMultiValue(defaultValue).includes(option)
}

export function FormFieldInput({ field, namePrefix = '', idSuffix, defaultValue, autoFocus }: Props) {
  const name = `${namePrefix}${field.key}`
  const id = idSuffix ? `${name}-${idSuffix}` : name
  const helpId = field.help ? `${id}-help` : undefined
  const label = (
    <>
      {field.label}
      {field.required ? ' *' : ''}
    </>
  )

  if (field.type === 'section') {
    return (
      <div className="form-section">
        <h3>{field.label}</h3>
        {field.help ? <p className="muted small">{field.help}</p> : null}
      </div>
    )
  }

  if (field.type === 'radio' || field.type === 'checkbox') {
    return (
      <fieldset className="choice-group field">
        <legend className="label">{label}</legend>
        {(field.options ?? []).map((option) => (
          <label className="choice-row" key={option}>
            <input
              type={field.type === 'radio' ? 'radio' : 'checkbox'}
              name={name}
              value={option}
              required={field.required && field.type === 'radio'}
              defaultChecked={isChecked(defaultValue, option)}
              autoFocus={autoFocus && option === (field.options ?? [])[0]}
            />
            {option}
          </label>
        ))}
        {field.allowOther ? (
          <input
            className="input mt-1"
            name={`${name}__other`}
            placeholder="Lainnya..."
            maxLength={field.maxLength ?? 200}
            aria-label={`${field.label} lainnya`}
          />
        ) : null}
        {field.help ? (
          <span className="field-hint" id={helpId}>
            {field.help}
          </span>
        ) : null}
      </fieldset>
    )
  }

  return (
    <div className="field">
      <label className="label" htmlFor={id}>
        {label}
      </label>
      {field.type === 'textarea' ? (
        <textarea
          className="textarea"
          id={id}
          name={name}
          required={field.required}
          maxLength={field.maxLength ?? 1000}
          placeholder={field.placeholder}
          aria-describedby={helpId}
          defaultValue={defaultValue}
          autoFocus={autoFocus}
        />
      ) : field.type === 'select' ? (
        <select
          className="select"
          id={id}
          name={name}
          required={field.required}
          defaultValue={defaultValue ?? ''}
          aria-describedby={helpId}
          autoFocus={autoFocus}
        >
          <option value="">Pilih...</option>
          {(field.options ?? []).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : (
        <input
          className="input"
          id={id}
          name={name}
          required={field.required}
          type={
            field.type === 'email'
              ? 'email'
              : field.type === 'phone'
                ? 'tel'
                : field.type === 'date'
                  ? 'date'
                  : field.type === 'time'
                    ? 'time'
                    : field.type === 'url'
                      ? 'url'
                      : 'text'
          }
          inputMode={field.type === 'number' ? 'numeric' : undefined}
          pattern={field.pattern}
          placeholder={field.placeholder}
          maxLength={field.maxLength ?? 200}
          aria-describedby={helpId}
          defaultValue={defaultValue}
          autoComplete={
            field.key === 'nama'
              ? 'name'
              : field.type === 'email'
                ? 'email'
                : field.type === 'phone'
                  ? 'tel'
                  : 'off'
          }
          autoCapitalize={field.type === 'email' || field.type === 'phone' ? 'none' : 'sentences'}
          spellCheck={field.type !== 'email' && field.type !== 'phone'}
          enterKeyHint="next"
          autoFocus={autoFocus}
        />
      )}
      {field.type === 'select' && field.allowOther ? (
        <input
          className="input"
          name={`${name}__other`}
          placeholder="Lainnya..."
          maxLength={field.maxLength ?? 200}
          aria-label={`${field.label} lainnya`}
        />
      ) : null}
      {field.help ? (
        <span className="field-hint" id={helpId}>
          {field.help}
        </span>
      ) : null}
    </div>
  )
}
