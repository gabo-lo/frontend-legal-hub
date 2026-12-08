import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { AdminApiService, UnitRequest, UnitResponse } from '@core/admin';
import { AuthService } from '@core/auth';
import { getApiErrorMessage } from '@core/api/http-error';
import { ConfirmDialogService, PageHeader, ToastService } from '@shared';

@Component({
  selector: 'app-units-admin',
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    PageHeader,
  ],
  templateUrl: './units-admin.html',
  styleUrl: './units-admin.scss',
})
export class UnitsAdmin implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly toastService = inject(ToastService);

  protected readonly units = signal<UnitResponse[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly editingId = signal<number | null>(null);

  protected readonly form = new FormGroup({
    unitNumber: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(1)],
    }),
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)],
    }),
    objective: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  ngOnInit(): void {
    this.loadUnits();
  }

  protected loadUnits(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listUnits().subscribe({
      next: (units) => {
        this.units.set(units);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const message = getApiErrorMessage(err, 'No se pudieron cargar las unidades.');
        this.error.set(message);
        this.toastService.error('Error al cargar unidades', message);
      },
    });
  }

  protected edit(unit: UnitResponse): void {
    this.editingId.set(unit.id);
    this.form.setValue({
      unitNumber: unit.unitNumber,
      title: unit.title,
      objective: unit.objective,
    });
    this.form.markAsPristine();
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
    this.form.reset({ unitNumber: null, title: '', objective: '' });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastService.warning(
        'Faltan datos por capturar',
        'Revisa los campos marcados en rojo antes de guardar.',
      );
      return;
    }
    const value = this.form.getRawValue();
    const request: UnitRequest = {
      unitNumber: value.unitNumber!,
      title: value.title,
      objective: value.objective,
    };
    const id = this.editingId();
    const action = id ? this.api.updateUnit(id, request) : this.api.createUnit(request);
    this.saving.set(true);
    this.error.set(null);
    action.subscribe({
      next: () => {
        this.saving.set(false);
        this.toastService.success(
          id ? 'Unidad actualizada' : 'Unidad creada',
          id
            ? 'Los cambios de la unidad se guardaron correctamente.'
            : 'La unidad ya está disponible en el listado.',
        );
        this.cancelEdit();
        this.loadUnits();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const message = getApiErrorMessage(err, 'No se pudo guardar la unidad.');
        this.error.set(message);
        this.toastService.error('No se pudo guardar la unidad', message);
      },
    });
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty && !this.saving() && this.auth.isLoggedIn();
  }

  protected async remove(unit: UnitResponse): Promise<void> {
    if (!(await this.confirmDialog.askDelete(`la unidad ${unit.unitNumber}`))) return;
    this.error.set(null);
    this.api.deleteUnit(unit.id).subscribe({
      next: () => {
        this.toastService.success(
          'Unidad eliminada',
          `La unidad ${unit.unitNumber} fue eliminada.`,
        );
        this.loadUnits();
      },
      error: (err: unknown) => {
        const message = getApiErrorMessage(err, 'No se pudo eliminar la unidad.');
        this.error.set(message);
        this.toastService.error('No se pudo eliminar la unidad', message);
      },
    });
  }
}
