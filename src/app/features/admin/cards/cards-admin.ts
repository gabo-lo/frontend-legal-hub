import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  AdminApiService,
  CardResponse,
  ContentTarget,
  SubtopicResponse,
  TopicResponse,
  UnitResponse,
} from '@core/admin';
import { AuthService } from '@core/auth';
import { getApiErrorMessage } from '@core/api/http-error';
import { ConfirmDialogService, PageHeader, ToastService } from '@shared';

@Component({
  selector: 'app-cards-admin',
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
  templateUrl: './cards-admin.html',
  styleUrl: './cards-admin.scss',
})
export class CardsAdmin implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly toastService = inject(ToastService);

  protected readonly units = signal<UnitResponse[]>([]);
  protected readonly topics = signal<TopicResponse[]>([]);
  protected readonly subtopics = signal<SubtopicResponse[]>([]);
  protected readonly cards = signal<CardResponse[]>([]);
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
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(150)],
    }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  ngOnInit(): void {
    this.api.listUnits().subscribe({ next: (units) => this.units.set(units) });
  }

  protected get target(): ContentTarget {
    return this.form.controls.target.value;
  }

  protected destinationId(): number | null {
    return this.target === 'TOPIC'
      ? this.form.controls.topicId.value
      : this.form.controls.subtopicId.value;
  }

  protected onUnitChange(unitId: number): void {
    this.form.patchValue({ topicId: null, subtopicId: null });
    this.topics.set([]);
    this.subtopics.set([]);
    this.cards.set([]);
    this.api.listTopics(unitId).subscribe({ next: (items) => this.topics.set(items) });
  }

  protected onTopicChange(topicId: number): void {
    this.form.patchValue({ subtopicId: null });
    this.subtopics.set([]);
    if (this.target === 'SUBTOPIC') {
      this.loadSubtopics(topicId);
    }
    this.loadCards();
  }

  protected onTargetChange(): void {
    this.form.patchValue({ subtopicId: null });
    this.subtopics.set([]);
    this.cards.set([]);
    const topicId = this.form.controls.topicId.value;
    if (this.target === 'SUBTOPIC' && topicId) {
      this.loadSubtopics(topicId);
    }
    this.loadCards();
  }

  protected onSubtopicChange(): void {
    this.loadCards();
  }

  private loadSubtopics(topicId: number): void {
    this.api.listSubtopics(topicId).subscribe({ next: (items) => this.subtopics.set(items) });
  }

  protected loadCards(): void {
    const id = this.destinationId();
    if (!id) {
      this.cards.set([]);
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    const request =
      this.target === 'TOPIC' ? this.api.getTopicContent(id) : this.api.getSubtopicContent(id);

    request.subscribe({
      next: (res) => {
        this.cards.set(res.cards);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const message = getApiErrorMessage(err, 'No se pudieron cargar las tarjetas.');
        this.error.set(message);
        this.toastService.error('Error al cargar tarjetas', message);
      },
    });
  }

  protected edit(item: CardResponse): void {
    this.editingId.set(item.id);
    this.form.patchValue({ title: item.title, description: item.description });
    this.markClean();
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
    this.form.patchValue({ title: '', description: '' });
    this.markClean();
  }

  hasUnsavedChanges(): boolean {
    const { title, description } = this.form.controls;
    return (title.dirty || description.dirty) && !this.saving() && this.auth.isLoggedIn();
  }

  private markClean(): void {
    this.form.controls.title.markAsPristine();
    this.form.controls.description.markAsPristine();
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastService.warning(
        'Faltan datos por capturar',
        'Revisa los campos requeridos antes de guardar.',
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
    const request = { title: v.title, description: v.description };
    const editingId = this.editingId();

    let action;
    if (editingId) {
      action = this.api.updateCard(editingId, request);
    } else if (this.target === 'TOPIC') {
      action = this.api.createTopicCard(id, request);
    } else {
      action = this.api.createSubtopicCard(id, request);
    }

    this.saving.set(true);
    this.error.set(null);
    action.subscribe({
      next: () => {
        this.saving.set(false);
        this.toastService.success(
          editingId ? 'Tarjeta actualizada' : 'Tarjeta creada',
          editingId
            ? 'Los cambios de la tarjeta se guardaron correctamente.'
            : 'La tarjeta de refuerzo ya está disponible.',
        );
        this.cancelEdit();
        this.loadCards();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const message = getApiErrorMessage(err, 'No se pudo guardar la tarjeta.');
        this.error.set(message);
        this.toastService.error('No se pudo guardar la tarjeta', message);
      },
    });
  }

  protected async remove(item: CardResponse): Promise<void> {
    if (!this.destinationId()) return;
    if (!(await this.confirmDialog.askDelete(`la tarjeta "${item.title}"`))) return;
    this.api.deleteCard(item.id).subscribe({
      next: () => {
        this.toastService.success('Tarjeta eliminada', `La tarjeta "${item.title}" fue eliminada.`);
        this.loadCards();
      },
      error: (err: unknown) => {
        const message = getApiErrorMessage(err, 'No se pudo eliminar la tarjeta.');
        this.error.set(message);
        this.toastService.error('No se pudo eliminar la tarjeta', message);
      },
    });
  }
}
