import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AdminApiService, TopicResponse, UnitResponse } from '@core/admin';
import { AuthService } from '@core/auth';
import { getApiErrorMessage } from '@core/api/http-error';
import { ConfirmDialogService, PageHeader } from '@shared';

const TOPIC_CODE_PATTERN = /^[0-9]+\.[0-9]+$/;

@Component({
  selector: 'app-topics-admin',
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    PageHeader,
  ],
  templateUrl: './topics-admin.html',
  styleUrl: './topics-admin.scss',
})
export class TopicsAdmin implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  protected readonly units = signal<UnitResponse[]>([]);
  protected readonly topics = signal<TopicResponse[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly editingId = signal<number | null>(null);

  protected readonly form = new FormGroup({
    unitId: new FormControl<number | null>(null, { validators: [Validators.required] }),
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(20)],
    }),
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)],
    }),
  });

  ngOnInit(): void {
    this.api.listUnits().subscribe({ next: (units) => this.units.set(units) });
  }

  protected onUnitChange(unitId: number): void {
    this.loadTopics(unitId);
  }

  protected loadTopics(unitId: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listTopics(unitId).subscribe({
      next: (items) => {
        this.topics.set(items);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(getApiErrorMessage(err, 'No se pudieron cargar los temas.'));
      },
    });
  }

  protected edit(item: TopicResponse): void {
    this.editingId.set(item.id);
    this.form.controls.unitId.disable({ emitEvent: false });
    this.form.patchValue({ unitId: item.unitId, code: item.code, title: item.title });
    this.markClean();
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
    this.form.controls.unitId.enable({ emitEvent: false });
    this.form.patchValue({ code: '', title: '' });
    this.markClean();
  }

  hasUnsavedChanges(): boolean {
    const { code, title } = this.form.controls;
    return (code.dirty || title.dirty) && !this.saving() && this.auth.isLoggedIn();
  }

  private markClean(): void {
    this.form.controls.code.markAsPristine();
    this.form.controls.title.markAsPristine();
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const unitId = value.unitId!;
    const code = value.code.trim();
    const title = value.title.trim();

    if (!TOPIC_CODE_PATTERN.test(code)) {
      this.error.set('El código debe tener el formato 1.1 (unidad.tema).');
      return;
    }

    const unit = this.units().find((item) => item.id === unitId);
    if (unit && !code.startsWith(`${unit.unitNumber}.`)) {
      this.error.set(`El código debe empezar con ${unit.unitNumber}, el número de la unidad.`);
      return;
    }

    const id = this.editingId();
    const action = id
      ? this.api.updateTopic(id, { code, title })
      : this.api.createTopic({ unitId, code, title });

    this.saving.set(true);
    this.error.set(null);
    action.subscribe({
      next: () => {
        this.saving.set(false);
        this.cancelEdit();
        this.loadTopics(unitId);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(getApiErrorMessage(err, 'No se pudo guardar el tema.'));
      },
    });
  }

  protected async remove(item: TopicResponse): Promise<void> {
    if (!(await this.confirmDialog.askDelete(`el tema ${item.code}`))) return;
    this.api.deleteTopic(item.id).subscribe({
      next: () => this.loadTopics(item.unitId),
      error: (err: unknown) =>
        this.error.set(getApiErrorMessage(err, 'No se pudo eliminar el tema.')),
    });
  }
}
