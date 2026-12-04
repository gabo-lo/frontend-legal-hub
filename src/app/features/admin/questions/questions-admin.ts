import { Component, inject, OnInit, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AdminApiService, QuestionRequest, QuestionResponse, SubtopicResponse, UnitResponse } from '@core/admin';
import { getApiErrorMessage } from '@core/api/http-error';
import { PageHeader } from '@shared';

type OptionGroup = FormGroup<{ optionText: FormControl<string>; isCorrect: FormControl<boolean> }>;

@Component({
  selector: 'app-questions-admin',
  imports: [ReactiveFormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatIconModule, MatCheckboxModule, PageHeader],
  templateUrl: './questions-admin.html',
  styleUrl: './questions-admin.scss',
})
export class QuestionsAdmin implements OnInit {
  private readonly api = inject(AdminApiService);

  protected readonly units = signal<UnitResponse[]>([]);
  protected readonly subtopics = signal<SubtopicResponse[]>([]);
  protected readonly questions = signal<QuestionResponse[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly editingId = signal<number | null>(null);

  protected readonly form = new FormGroup({
    unitId: new FormControl<number | null>(null, { validators: [Validators.required] }),
    subtopicId: new FormControl<number | null>(null, { validators: [Validators.required] }),
    reagent: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    explanation: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    options: new FormArray<OptionGroup>([this.createOption(), this.createOption()]),
  });

  ngOnInit(): void { this.api.listUnits().subscribe({ next: (units) => this.units.set(units) }); }

  protected get options(): FormArray<OptionGroup> { return this.form.controls.options; }

  private createOption(optionText = '', isCorrect = false): OptionGroup {
    return new FormGroup({
      optionText: new FormControl(optionText, { nonNullable: true, validators: [Validators.required] }),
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
    this.form.patchValue({ subtopicId: null });
    this.questions.set([]);
    this.api.listSubtopics(unitId).subscribe({ next: (items) => this.subtopics.set(items) });
  }

  protected onSubtopicChange(subtopicId: number): void { this.loadQuestions(subtopicId); }

  protected loadQuestions(subtopicId: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getContent(subtopicId).subscribe({
      next: (res) => { this.questions.set(res.questions); this.loading.set(false); },
      error: (err: unknown) => { this.loading.set(false); this.error.set(getApiErrorMessage(err, 'No se pudieron cargar las preguntas.')); },
    });
  }

  protected edit(item: QuestionResponse): void {
    this.editingId.set(item.id);
    this.form.patchValue({ reagent: item.reagent, explanation: item.explanation });
    this.options.clear();
    item.options.forEach((o) => this.options.push(this.createOption(o.optionText, o.isCorrect)));
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
    this.form.patchValue({ reagent: '', explanation: '' });
    this.options.clear();
    this.options.push(this.createOption());
    this.options.push(this.createOption());
  }

  protected save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const correctCount = v.options.filter((o) => o.isCorrect).length;
    if (correctCount !== 1) { this.error.set('Debes marcar exactamente una opción como correcta.'); return; }
    const request: QuestionRequest = {
      reagent: v.reagent,
      explanation: v.explanation,
      options: v.options.map((o) => ({ optionText: o.optionText, isCorrect: o.isCorrect })),
    };
    const subtopicId = v.subtopicId!;
    const id = this.editingId();
    const action = id ? this.api.updateQuestion(id, request) : this.api.createQuestion(subtopicId, request);
    this.saving.set(true);
    this.error.set(null);
    action.subscribe({
      next: () => { this.saving.set(false); this.cancelEdit(); this.loadQuestions(subtopicId); },
      error: (err: unknown) => { this.saving.set(false); this.error.set(getApiErrorMessage(err, 'No se pudo guardar la pregunta.')); },
    });
  }

  protected remove(item: QuestionResponse): void {
    const subtopicId = this.form.controls.subtopicId.value;
    if (!subtopicId || !confirm('¿Eliminar esta pregunta?')) return;
    this.api.deleteQuestion(item.id).subscribe({
      next: () => this.loadQuestions(subtopicId),
      error: (err: unknown) => this.error.set(getApiErrorMessage(err, 'No se pudo eliminar la pregunta.')),
    });
  }
}
