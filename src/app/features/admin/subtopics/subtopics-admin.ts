import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AdminApiService, SubtopicResponse, UnitResponse } from '@core/admin';
import { getApiErrorMessage } from '@core/api/http-error';
import { PageHeader } from '@shared';

@Component({
  selector: 'app-subtopics-admin',
  imports: [ReactiveFormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatIconModule, PageHeader],
  templateUrl: './subtopics-admin.html',
  styleUrl: './subtopics-admin.scss',
})
export class SubtopicsAdmin implements OnInit {
  private readonly api = inject(AdminApiService);

  protected readonly units = signal<UnitResponse[]>([]);
  protected readonly subtopics = signal<SubtopicResponse[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly editingId = signal<number | null>(null);

  protected readonly form = new FormGroup({
    unitId: new FormControl<number | null>(null, { validators: [Validators.required] }),
    code: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(20)] }),
    title: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(255)] }),
  });

  ngOnInit(): void {
    this.api.listUnits().subscribe({ next: (units) => this.units.set(units) });
  }

  protected onUnitChange(unitId: number): void {
    this.loadSubtopics(unitId);
  }

  protected loadSubtopics(unitId: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listSubtopics(unitId).subscribe({
      next: (items) => { this.subtopics.set(items); this.loading.set(false); },
      error: (err: unknown) => { this.loading.set(false); this.error.set(getApiErrorMessage(err, 'No se pudieron cargar los subtemas.')); },
    });
  }

  protected edit(item: SubtopicResponse): void {
    this.editingId.set(item.id);
    this.form.setValue({ unitId: item.unitId, code: item.code, title: item.title });
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
    this.form.patchValue({ code: '', title: '' });
  }

  protected save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const value = this.form.getRawValue();
    const unitId = value.unitId!;
    const id = this.editingId();
    const action = id
      ? this.api.updateSubtopic(id, { code: value.code, title: value.title })
      : this.api.createSubtopic({ unitId, code: value.code, title: value.title });
    this.saving.set(true);
    this.error.set(null);
    action.subscribe({
      next: () => { this.saving.set(false); this.cancelEdit(); this.loadSubtopics(unitId); },
      error: (err: unknown) => { this.saving.set(false); this.error.set(getApiErrorMessage(err, 'No se pudo guardar el subtema.')); },
    });
  }

  protected remove(item: SubtopicResponse): void {
    if (!confirm(`¿Eliminar el subtema ${item.code}?`)) return;
    this.api.deleteSubtopic(item.id).subscribe({
      next: () => this.loadSubtopics(item.unitId),
      error: (err: unknown) => this.error.set(getApiErrorMessage(err, 'No se pudo eliminar el subtema.')),
    });
  }
}
