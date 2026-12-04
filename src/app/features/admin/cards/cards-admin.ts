import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AdminApiService, CardResponse, SubtopicResponse, UnitResponse } from '@core/admin';
import { getApiErrorMessage } from '@core/api/http-error';
import { PageHeader } from '@shared';

@Component({
  selector: 'app-cards-admin',
  imports: [ReactiveFormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatIconModule, PageHeader],
  templateUrl: './cards-admin.html',
  styleUrl: './cards-admin.scss',
})
export class CardsAdmin implements OnInit {
  private readonly api = inject(AdminApiService);

  protected readonly units = signal<UnitResponse[]>([]);
  protected readonly subtopics = signal<SubtopicResponse[]>([]);
  protected readonly cards = signal<CardResponse[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly editingId = signal<number | null>(null);

  protected readonly form = new FormGroup({
    unitId: new FormControl<number | null>(null, { validators: [Validators.required] }),
    subtopicId: new FormControl<number | null>(null, { validators: [Validators.required] }),
    title: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(150)] }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  ngOnInit(): void { this.api.listUnits().subscribe({ next: (units) => this.units.set(units) }); }

  protected onUnitChange(unitId: number): void {
    this.form.patchValue({ subtopicId: null });
    this.cards.set([]);
    this.api.listSubtopics(unitId).subscribe({ next: (items) => this.subtopics.set(items) });
  }

  protected onSubtopicChange(subtopicId: number): void { this.loadCards(subtopicId); }

  protected loadCards(subtopicId: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getContent(subtopicId).subscribe({
      next: (res) => { this.cards.set(res.cards); this.loading.set(false); },
      error: (err: unknown) => { this.loading.set(false); this.error.set(getApiErrorMessage(err, 'No se pudieron cargar las tarjetas.')); },
    });
  }

  protected edit(item: CardResponse): void {
    this.editingId.set(item.id);
    this.form.patchValue({ title: item.title, description: item.description });
  }

  protected cancelEdit(): void { this.editingId.set(null); this.form.patchValue({ title: '', description: '' }); }

  protected save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const subtopicId = v.subtopicId!;
    const request = { title: v.title, description: v.description };
    const id = this.editingId();
    const action = id ? this.api.updateCard(id, request) : this.api.createCard(subtopicId, request);
    this.saving.set(true);
    this.error.set(null);
    action.subscribe({
      next: () => { this.saving.set(false); this.cancelEdit(); this.loadCards(subtopicId); },
      error: (err: unknown) => { this.saving.set(false); this.error.set(getApiErrorMessage(err, 'No se pudo guardar la tarjeta.')); },
    });
  }

  protected remove(item: CardResponse): void {
    const subtopicId = this.form.controls.subtopicId.value;
    if (!subtopicId || !confirm(`¿Eliminar la tarjeta "${item.title}"?`)) return;
    this.api.deleteCard(item.id).subscribe({
      next: () => this.loadCards(subtopicId),
      error: (err: unknown) => this.error.set(getApiErrorMessage(err, 'No se pudo eliminar la tarjeta.')),
    });
  }
}
