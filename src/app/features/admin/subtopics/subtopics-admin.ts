import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AdminApiService, SubtopicResponse, TopicResponse, UnitResponse } from '@core/admin';
import { AuthService } from '@core/auth';
import { getApiErrorMessage } from '@core/api/http-error';
import { ConfirmDialogService, PageHeader, ToastService } from '@shared';

const SUBTOPIC_CODE_PATTERN = /^[0-9]+\.[0-9]+\.[0-9]+$/;

@Component({
  selector: 'app-subtopics-admin',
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
  templateUrl: './subtopics-admin.html',
  styleUrl: './subtopics-admin.scss',
})
export class SubtopicsAdmin implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly toastService = inject(ToastService);

  protected readonly units = signal<UnitResponse[]>([]);
  protected readonly topics = signal<TopicResponse[]>([]);
  protected readonly subtopics = signal<SubtopicResponse[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly editingId = signal<number | null>(null);

  protected readonly form = new FormGroup({
    unitId: new FormControl<number | null>(null, { validators: [Validators.required] }),
    topicId: new FormControl<number | null>(null, { validators: [Validators.required] }),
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
    this.form.patchValue({ topicId: null });
    this.topics.set([]);
    this.subtopics.set([]);
    this.api.listTopics(unitId).subscribe({ next: (items) => this.topics.set(items) });
  }

  protected onTopicChange(topicId: number): void {
    this.loadSubtopics(topicId);
  }

  protected loadSubtopics(topicId: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listSubtopics(topicId).subscribe({
      next: (items) => {
        this.subtopics.set(items);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const message = getApiErrorMessage(err, 'No se pudieron cargar los subtemas.');
        this.error.set(message);
        this.toastService.error('Error al cargar subtemas', message);
      },
    });
  }

  protected edit(item: SubtopicResponse): void {
    this.editingId.set(item.id);
    this.form.controls.unitId.disable({ emitEvent: false });
    this.form.controls.topicId.disable({ emitEvent: false });
    this.form.patchValue({
      unitId: item.unitId,
      topicId: item.topicId,
      code: item.code,
      title: item.title,
    });
    this.markClean();
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
    this.form.controls.unitId.enable({ emitEvent: false });
    this.form.controls.topicId.enable({ emitEvent: false });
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
      this.toastService.warning(
        'Faltan datos por capturar',
        'Revisa los campos marcados en rojo antes de guardar.',
      );
      return;
    }

    const value = this.form.getRawValue();
    const topicId = value.topicId!;
    const code = value.code.trim();
    const title = value.title.trim();

    if (!SUBTOPIC_CODE_PATTERN.test(code)) {
      const message = 'El código debe tener el formato 1.1.1 (unidad.tema.subtema).';
      this.error.set(message);
      this.toastService.warning('Código inválido', message);
      return;
    }

    const topic = this.topics().find((item) => item.id === topicId);
    if (topic && !code.startsWith(`${topic.code}.`)) {
      const message = `El código debe empezar con ${topic.code}.`;
      this.error.set(message);
      this.toastService.warning('Código inválido', message);
      return;
    }

    const id = this.editingId();
    const action = id
      ? this.api.updateSubtopic(id, { code, title })
      : this.api.createSubtopic({ topicId, code, title });

    this.saving.set(true);
    this.error.set(null);
    action.subscribe({
      next: () => {
        this.saving.set(false);
        this.toastService.success(
          id ? 'Subtema actualizado' : 'Subtema creado',
          id
            ? 'Los cambios del subtema se guardaron correctamente.'
            : 'El subtema ya está disponible en el tema.',
        );
        this.cancelEdit();
        this.loadSubtopics(topicId);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const message = getApiErrorMessage(err, 'No se pudo guardar el subtema.');
        this.error.set(message);
        this.toastService.error('No se pudo guardar el subtema', message);
      },
    });
  }

  protected async remove(item: SubtopicResponse): Promise<void> {
    if (!(await this.confirmDialog.askDelete(`el subtema ${item.code}`))) return;
    this.api.deleteSubtopic(item.id).subscribe({
      next: () => {
        this.toastService.success('Subtema eliminado', `El subtema ${item.code} fue eliminado.`);
        this.loadSubtopics(item.topicId);
      },
      error: (err: unknown) => {
        const message = getApiErrorMessage(err, 'No se pudo eliminar el subtema.');
        this.error.set(message);
        this.toastService.error('No se pudo eliminar el subtema', message);
      },
    });
  }
}
