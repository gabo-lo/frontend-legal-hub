import { Component, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { getApiErrorMessage } from '@core/api/http-error';
import { PublicApiService, Topic, Unit } from '@core/public';
import { PageHeader, ToastService } from '@shared';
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
  private readonly toastService = inject(ToastService);

  protected readonly unitId = Number(this.route.snapshot.paramMap.get('unitId'));
  protected readonly unit = signal<Unit | null>(null);
  protected readonly topics = signal<Topic[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    if (!Number.isFinite(this.unitId)) {
      const message = 'La unidad solicitada no es válida.';
      this.error.set(message);
      this.toastService.error('Unidad no válida', message);
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      units: this.api.listUnits(),
      topics: this.api.listTopics(this.unitId),
    }).subscribe({
      next: ({ units, topics }) => {
        this.unit.set(units.find((item) => item.id === this.unitId) ?? null);
        this.topics.set(topics);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const message = getApiErrorMessage(err, 'No se pudo cargar la unidad.');
        this.error.set(message);
        this.toastService.error('Error al cargar la unidad', message);
      },
    });
  }
}
