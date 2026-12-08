import { Component, inject, OnInit, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  AdminApiService,
  ContentTarget,
  QuestionRequest,
  QuestionResponse,
  SubtopicResponse,
  TopicResponse,
  UnitResponse,
} from '@core/admin';
import { AuthService } from '@core/auth';
import { getApiErrorMessage } from '@core/api/http-error';
import { ConfirmDialogService, PageHeader, ToastService } from '@shared';

type OptionGroup = FormGroup<{ optionText: FormControl<string>; isCorrect: FormControl<boolean> }>;

@Component({
  selector: 'app-questions-admin',
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    PageHeader,
  ],
  templateUrl: './questions-admin.html',
  styleUrl: './questions-admin.scss',
})
export class QuestionsAdmin implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly toastService = inject(ToastService);

  protected readonly units = signal<UnitResponse[]>([]);
  protected readonly topics = signal<TopicResponse[]>([]);
  protected readonly subtopics = signal<SubtopicResponse[]>([]);
  protected readonly questions = signal<QuestionResponse[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly editingId = signal<number | null>(null);

  protected readonly form = new FormGroup({
    unitId: new FormControl<number | null>(null, { validators: [Validators.required] }),
    topicId: new FormControl<number | null>(null, { validators: [Validators.required] }),
    target: new FormControl<ContentTarget>('TOPIC', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    subtopicId: new FormControl<number | null>(null),
    reagent: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    explanation: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    options: new FormArray<OptionGroup>([this.createOption(), this.createOption()]),
  });

  ngOnInit(): void {
    this.api.listUnits().subscribe({ next: (units) => this.units.set(units) });
  }

  protected get options(): FormArray<OptionGroup> {
    return this.form.controls.options;
  }

  protected get target(): ContentTarget {
    return this.form.controls.target.value;
  }

  protected destinationId(): number | null {
    return this.target === 'TOPIC'
      ? this.form.controls.topicId.value
      : this.form.controls.subtopicId.value;
  }

  private createOption(optionText = '', isCorrect = false): OptionGroup {
    return new FormGroup({
      optionText: new FormControl(optionText, {
        nonNullable: true,
        validators: [Validators.required],
      }),
      isCorrect: new FormControl(isCorrect, { nonNullable: true }),
    });
  }

  protected addOption(): void {
    if (this.options.length < 4) this.options.push(this.createOption());
  }

  protected removeOption(index: number): void {
    if (this.options.length > 2) this.options.removeAt(index);
  }

  protected onUnitChange(unitId: number): void {
    this.form.patchValue({ topicId: null, subtopicId: null });
    this.topics.set([]);
    this.subtopics.set([]);
    this.questions.set([]);
    this.api.listTopics(unitId).subscribe({ next: (items) => this.topics.set(items) });
  }

  protected onTopicChange(topicId: number): void {
    this.form.patchValue({ subtopicId: null });
    this.subtopics.set([]);
    if (this.target === 'SUBTOPIC') {
      this.loadSubtopics(topicId);
    }
    this.loadQuestions();
  }

  protected onTargetChange(): void {
    this.form.patchValue({ subtopicId: null });
    this.subtopics.set([]);
    this.questions.set([]);
    const topicId = this.form.controls.topicId.value;
    if (this.target === 'SUBTOPIC' && topicId) {
      this.loadSubtopics(topicId);
    }
    this.loadQuestions();
  }

  protected onSubtopicChange(): void {
    this.loadQuestions();
  }

  private loadSubtopics(topicId: number): void {
    this.api.listSubtopics(topicId).subscribe({ next: (items) => this.subtopics.set(items) });
  }

  protected loadQuestions(): void {
    const id = this.destinationId();
    if (!id) {
      this.questions.set([]);
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    const request =
      this.target === 'TOPIC' ? this.api.getTopicContent(id) : this.api.getSubtopicContent(id);

    request.subscribe({
      next: (res) => {
        this.questions.set(res.questions);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const message = getApiErrorMessage(err, 'No se pudieron cargar las preguntas.');
        this.error.set(message);
        this.toastService.error('Error al cargar preguntas', message);
      },
    });
  }

  protected edit(item: QuestionResponse): void {
    this.editingId.set(item.id);
    this.form.patchValue({ reagent: item.reagent, explanation: item.explanation });
    this.options.clear();
    item.options.forEach((o) => this.options.push(this.createOption(o.optionText, o.isCorrect)));
    this.markClean();
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
    this.form.patchValue({ reagent: '', explanation: '' });
    this.options.clear();
    this.options.push(this.createOption());
    this.options.push(this.createOption());
    this.markClean();
  }

  hasUnsavedChanges(): boolean {
    const { reagent, explanation } = this.form.controls;
    const dirty = reagent.dirty || explanation.dirty || this.options.dirty;
    return dirty && !this.saving() && this.auth.isLoggedIn();
  }

  private markClean(): void {
    this.form.controls.reagent.markAsPristine();
    this.form.controls.explanation.markAsPristine();
    this.options.markAsPristine();
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastService.warning(
        'Faltan datos por capturar',
        'Completa el reactivo, la explicación y las opciones.',
      );
      return;
    }

    const id = this.destinationId();
    if (!id) {
      const message = this.target === 'TOPIC' ? 'Selecciona un tema.' : 'Selecciona un subtema.';
      this.error.set(message);
      this.toastService.warning('Falta seleccionar destino', message);
      return;
    }

    const v = this.form.getRawValue();
    const correctCount = v.options.filter((o) => o.isCorrect).length;
    if (correctCount !== 1) {
      const message = 'Debes marcar exactamente una opción como correcta.';
      this.error.set(message);
      this.toastService.warning('Opciones inválidas', message);
      return;
    }

    const request: QuestionRequest = {
      reagent: v.reagent,
      explanation: v.explanation,
      options: v.options.map((o) => ({ optionText: o.optionText, isCorrect: o.isCorrect })),
    };

    const editingId = this.editingId();
    let action;
    if (editingId) {
      action = this.api.updateQuestion(editingId, request);
    } else if (this.target === 'TOPIC') {
      action = this.api.createTopicQuestion(id, request);
    } else {
      action = this.api.createSubtopicQuestion(id, request);
    }

    this.saving.set(true);
    this.error.set(null);
    action.subscribe({
      next: () => {
        this.saving.set(false);
        this.toastService.success(
          editingId ? 'Pregunta actualizada' : 'Pregunta creada',
          editingId
            ? 'Los cambios de la pregunta se guardaron correctamente.'
            : 'La pregunta ya está disponible en el cuestionario.',
        );
        this.cancelEdit();
        this.loadQuestions();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const message = getApiErrorMessage(err, 'No se pudo guardar la pregunta.');
        this.error.set(message);
        this.toastService.error('No se pudo guardar la pregunta', message);
      },
    });
  }

  protected async remove(item: QuestionResponse): Promise<void> {
    if (!this.destinationId()) return;
    if (!(await this.confirmDialog.askDelete('esta pregunta'))) return;
    this.api.deleteQuestion(item.id).subscribe({
      next: () => {
        this.toastService.success(
          'Pregunta eliminada',
          'La pregunta fue eliminada del cuestionario.',
        );
        this.loadQuestions();
      },
      error: (err: unknown) => {
        const message = getApiErrorMessage(err, 'No se pudo eliminar la pregunta.');
        this.error.set(message);
        this.toastService.error('No se pudo eliminar la pregunta', message);
      },
    });
  }
}
