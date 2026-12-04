import { Component, input, OnInit, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { Field } from '../field/field';
import { FormField, FormFieldValue } from '../field/form-field.model';

interface FormFieldValueChangeEvent {
  readonly name: string;
  readonly value: unknown;
}

@Component({
  selector: 'app-form-builder',
  imports: [ReactiveFormsModule, MatButtonModule, Field],
  templateUrl: './form-builder.html',
  styleUrl: './form-builder.scss',
})
export class FormBuilder implements OnInit {
  readonly fields = input.required<FormField[]>();
  readonly showButtons = input<boolean>(true);
  readonly submitLabel = input<string>('Guardar');
  readonly valueChange = output<FormFieldValueChangeEvent>();
  readonly formSubmit = output<Record<string, unknown>>();

  formGroup!: FormGroup;

  ngOnInit(): void {
    this.buildForm();
  }

  private buildForm(): void {
    const controls: Record<string, FormControl> = {};
    this.fields().forEach((field) => {
      controls[field.name] = this.createFormControl(field);
    });
    this.formGroup = new FormGroup(controls);
  }

  private createFormControl(field: FormField): FormControl {
    return new FormControl(
      { value: (field.value ?? null) as FormFieldValue, disabled: field.disabled ?? false },
      this.getValidators(field),
    );
  }

  private getValidators(field: FormField): ValidatorFn[] {
    const validators: ValidatorFn[] = [];
    if (field.required) {
      validators.push(Validators.required);
    }
    if (field.type === 'number') {
      if (field.min !== undefined) validators.push(Validators.min(field.min));
      if (field.max !== undefined) validators.push(Validators.max(field.max));
    }
    if (field.validators) {
      validators.push(...field.validators);
    }
    return validators;
  }

  emitValueChange(event: FormFieldValueChangeEvent): void {
    this.valueChange.emit(event);
  }

  submitForm(): void {
    if (this.formGroup.valid) {
      this.formSubmit.emit(this.formGroup.getRawValue());
    } else {
      Object.keys(this.formGroup.controls).forEach((key) => this.formGroup.get(key)?.markAsTouched());
    }
  }
}
