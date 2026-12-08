import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  AdminApiService,
  ContentRequest,
  ContentTarget,
  MediaType,
  SubtopicResponse,
  TopicResponse,
  UnitResponse,
} from '@core/admin';
import { AuthService } from '@core/auth';
import { getApiErrorMessage } from '@core/api/http-error';
import { PageHeader, ToastService } from '@shared';

@Component({
  selector: 'app-content-admin',
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    PageHeader,
  ],
  templateUrl: './content-admin.html',
  styleUrl: './content-admin.scss',
})
export class ContentAdmin implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly toastService = inject(ToastService);

  protected readonly units = signal<UnitResponse[]>([]);
  protected readonly topics = signal<TopicResponse[]>([]);
  protected readonly subtopics = signal<SubtopicResponse[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);

  protected readonly form = new FormGroup({
    unitId: new FormControl<number | null>(null, { validators: [Validators.required] }),
    topicId: new FormControl<number | null>(null, { validators: [Validators.required] }),
    target: new FormControl<ContentTarget>('TOPIC', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    subtopicId: new FormControl<number | null>(null),
    htmlBody: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    apaReferences: new FormControl('', { nonNullable: true }),
    extraData: new FormControl('', { nonNullable: true }),
    mediaUrl: new FormControl('', { nonNullable: true }),
    mediaType: new FormControl<MediaType>('NONE', {
      nonNullable: true,
      validators: [Validators.required],
    }),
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
    this.clearFields();
    this.api.listTopics(unitId).subscribe({ next: (items) => this.topics.set(items) });
  }

  protected onTopicChange(topicId: number): void {
    this.form.patchValue({ subtopicId: null });
    this.subtopics.set([]);
    if (this.target === 'SUBTOPIC') {
      this.loadSubtopics(topicId);
    }
    this.loadContent();
  }

  protected onTargetChange(): void {
    this.form.patchValue({ subtopicId: null });
    this.subtopics.set([]);
    const topicId = this.form.controls.topicId.value;
    if (this.target === 'SUBTOPIC' && topicId) {
      this.loadSubtopics(topicId);
    }
    this.loadContent();
  }

  protected onSubtopicChange(): void {
    this.loadContent();
  }

  private loadSubtopics(topicId: number): void {
    this.api.listSubtopics(topicId).subscribe({ next: (items) => this.subtopics.set(items) });
  }

  private loadContent(): void {
    this.error.set(null);
    this.message.set(null);
    this.clearFields();

    const id = this.destinationId();
    if (!id) {
      return;
    }

    this.loading.set(true);
    const request =
      this.target === 'TOPIC' ? this.api.getTopicContent(id) : this.api.getSubtopicContent(id);

    request.subscribe({
      next: (res) => {
        const c = res.content;
        this.form.patchValue({
          htmlBody: c?.htmlBody ?? '',
          apaReferences: c?.apaReferences ?? '',
          extraData: c?.extraData ?? '',
          mediaUrl: c?.mediaUrl ?? '',
          mediaType: c?.mediaType ?? 'NONE',
        });
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const message = getApiErrorMessage(err, 'No se pudo cargar el contenido.');
        this.error.set(message);
        this.toastService.error('Error al cargar contenido', message);
      },
    });
  }

  private clearFields(): void {
    this.form.patchValue({
      htmlBody: '',
      apaReferences: '',
      extraData: '',
      mediaUrl: '',
      mediaType: 'NONE',
    });
    this.markClean();
  }

  hasUnsavedChanges(): boolean {
    const { htmlBody, apaReferences, extraData, mediaUrl, mediaType } = this.form.controls;
    const dirty =
      htmlBody.dirty || apaReferences.dirty || extraData.dirty || mediaUrl.dirty || mediaType.dirty;
    return dirty && !this.saving() && this.auth.isLoggedIn();
  }

  private markClean(): void {
    const { htmlBody, apaReferences, extraData, mediaUrl, mediaType } = this.form.controls;
    htmlBody.markAsPristine();
    apaReferences.markAsPristine();
    extraData.markAsPristine();
    mediaUrl.markAsPristine();
    mediaType.markAsPristine();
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
    const request: ContentRequest = {
      htmlBody: v.htmlBody,
      apaReferences: v.apaReferences || null,
      extraData: v.extraData || null,
      mediaUrl: v.mediaUrl || null,
      mediaType: v.mediaType,
    };

    const action =
      this.target === 'TOPIC'
        ? this.api.upsertTopicContent(id, request)
        : this.api.upsertSubtopicContent(id, request);

    this.saving.set(true);
    this.error.set(null);
    this.message.set(null);
    action.subscribe({
      next: () => {
        this.saving.set(false);
        this.markClean();
        this.message.set('Contenido guardado.');
        this.toastService.success(
          'Contenido guardado',
          'Los cambios del contenido quedaron registrados.',
        );
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const message = getApiErrorMessage(err, 'No se pudo guardar el contenido.');
        this.error.set(message);
        this.toastService.error('No se pudo guardar el contenido', message);
      },
    });
  }
}
