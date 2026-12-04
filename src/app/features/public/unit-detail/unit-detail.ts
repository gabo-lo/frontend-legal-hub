import { Component, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { getApiErrorMessage } from '@core/api/http-error';
import { PublicApiService, Subtopic, Unit } from '@core/public';
import { PageHeader } from '@shared';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-unit-detail',
  imports: [RouterLink, MatIconModule, PageHeader],
  templateUrl: './unit-detail.html',
  styleUrl: './unit-detail.scss',
})
export class UnitDetail implements OnInit {
  private readonly api = inject(PublicApiService);
  private readonly route = inject(ActivatedRoute);

  protected readonly unitId = Number(this.route.snapshot.paramMap.get('unitId'));
  protected readonly unit = signal<Unit | null>(null);
  protected readonly subtopics = signal<Subtopic[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    if (!Number.isFinite(this.unitId)) {
      this.error.set('La unidad solicitada no es válida.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      units: this.api.listUnits(),
      subtopics: this.api.listSubtopics(this.unitId),
    }).subscribe({
      next: ({ units, subtopics }) => {
        this.unit.set(units.find((item) => item.id === this.unitId) ?? null);
        this.subtopics.set(subtopics);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(getApiErrorMessage(err, 'No se pudo cargar la unidad.'));
      },
    });
  }
}
