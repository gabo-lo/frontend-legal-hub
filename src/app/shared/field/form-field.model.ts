import { ValidatorFn } from '@angular/forms';

export interface FormFieldOption {
  value: unknown;
  label: string;
}

export interface FormField {
  name: string;
  label: string;
  type: 'text' | 'number' | 'boolean' | 'date' | 'select' | 'email' | 'password' | 'textarea';
  value?: FormFieldValue;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  options?: FormFieldOption[];
  validators?: ValidatorFn[];
  errorMessages?: Record<string, string>;
  grids?: string;
  maxLength?: number;
  min?: number;
  max?: number;
  rows?: number;
}

export type FormFieldValue = string | number | boolean | Date | null;
