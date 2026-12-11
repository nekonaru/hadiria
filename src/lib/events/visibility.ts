import type { FormField } from '@/lib/db/types'
import { fieldVisible, joinMultiValue } from './schema'

type FieldElement = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

function readFormValues(
  form: HTMLFormElement,
  fields: FormField[],
  prefix: string,
): Record<string, string> {
  const values: Record<string, string> = {}
  for (const field of fields) {
    if (field.type === 'section') continue
    const name = `${prefix}${field.key}`
    const elements = form.querySelectorAll<FieldElement>(`[name="${name}"]`)
    const first = elements[0]
    if (!first) continue
    const other = form.querySelector<FieldElement>(`[name="${name}__other"]`)
    if (first instanceof HTMLInputElement && first.type === 'checkbox') {
      values[field.key] = joinMultiValue(
        [...elements]
          .filter((element): element is HTMLInputElement => element instanceof HTMLInputElement)
          .filter((element) => element.checked)
          .map((element) => element.value),
      )
    } else if (first instanceof HTMLInputElement && first.type === 'radio') {
      const checked = [...elements].find(
        (element): element is HTMLInputElement =>
          element instanceof HTMLInputElement && element.checked,
      )
      values[field.key] = other?.value.trim() || checked?.value || ''
    } else {
      values[field.key] = other?.value.trim() || first.value
    }
  }
  return values
}

// Hides conditional fields and disables their inputs, so a hidden required
// field neither blocks native validation nor gets submitted. DOM-only on
// purpose: no React state, so it is safe to call from effects and handlers.
export function syncConditionalFields(
  form: HTMLFormElement,
  fields: FormField[],
  prefix = '',
): void {
  if (!fields.some((field) => field.showIf)) return
  const values = readFormValues(form, fields, prefix)
  for (const field of fields) {
    const wrapper = form.querySelector<HTMLElement>(`[data-conditional-field="${field.key}"]`)
    if (!wrapper) continue
    const visible = fieldVisible(field, values)
    wrapper.hidden = !visible
    wrapper
      .querySelectorAll<FieldElement>('input, select, textarea')
      .forEach((element) => {
        element.disabled = !visible
      })
  }
}
