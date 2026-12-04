import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AdminApiService, ContentRequest, MediaType, SubtopicResponse, UnitResponse } from '@core/admin';
import { getApiErrorMessage } from '@core/api/http-error';
import { PageHeader } from '@shared';

@Component({
  selector: 'app-content-admin',
  imports: [ReactiveFormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, PageHeader],
  templateUrl: './content-admin.html',
  styleUrl: './content-admin.scss',
})
export class ContentAdmin implements OnInit {
  private readonly api = inject(AdminApiService);

  protected readonly units = signal<UnitResponse[]>([]);
  protected readonly subtopics = signal<SubtopicResponse[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);

  protected readonly form = new FormGroup({
    unitId: new FormControl<number | null>(null, { validators: [Validators.required] }),
    subtopicId: new FormControl<number | null>(null, { validators: [Validators.required] }),
    htmlBody: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    apaReferences: new FormControl('', { nonNullable: true }),
    extraData: new FormControl('', { nonNullable: true }),
    mediaUrl: new FormControl('', { nonNullable: true }),
    mediaType: new FormControl<MediaType>('NONE', { nonNullable: true, validators: [Validators.required] }),
  });

  ngOnInit(): void {
    this.api.listUnits().subscribe({ next: (units) => this.units.set(units) });
  }

  protected onUnitChange(unitId: number): void {
    this.form.patchValue({ subtopicId: null });
    this.subtopics.set([]);
    this.api.listSubtopics(unitId).subscribe({ next: (items) => this.subtopics.set(items) });
  }

  protected onSubtopicChange(subtopicId: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.message.set(null);
    this.api.getContent(subtopicId).subscribe({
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
      error: (err: unknown) => { this.loading.set(false); this.error.set(getApiErrorMessage(err, 'No se pudo cargar el contenido.')); },
    });
  }

  protected save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const request: ContentRequest = {
      htmlBody: v.htmlBody,
      apaReferences: v.apaReferences || null,
      extraData: v.extraData || null,
      mediaUrl: v.mediaUrl || null,
      mediaType: v.mediaType,
    };
    this.saving.set(true);
    this.error.set(null);
    this.message.set(null);
    this.api.upsertContent(v.subtopicId!, request).subscribe({
      next: () => { this.saving.set(false); this.message.set('Contenido guardado.'); },
      error: (err: unknown) => { this.saving.set(false); this.error.set(getApiErrorMessage(err, 'No se pudo guardar el contenido.')); },
    });
  }
}
