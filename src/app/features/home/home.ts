import { Component, inject, OnInit, signal } from '@angular/core';
import { getApiErrorMessage } from '@core/api/http-error';
import { PublicApiService, Unit } from '@core/public';
import { LegalAreaCard, ToastService } from '@shared';

@Component({
  selector: 'app-home',
  imports: [LegalAreaCard],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home implements OnInit {
  private readonly api = inject(PublicApiService);
  private readonly toastService = inject(ToastService);

  protected readonly units = signal<Unit[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.loadUnits();
  }

  protected loadUnits(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listUnits().subscribe({
      next: (units) => {
        this.units.set(units);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const message = getApiErrorMessage(err, 'No se pudieron cargar las unidades.');
        this.error.set(message);
        this.toastService.error('Error al cargar unidades', message);
      },
    });
  }

  protected unitSubtitle(unit: Unit): string {
    const objective = unit.objective?.trim();
    return objective ? `Unidad ${unit.unitNumber} · ${objective}` : `Unidad ${unit.unitNumber}`;
  }
}
