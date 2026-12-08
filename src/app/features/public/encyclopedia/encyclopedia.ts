import { Component, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { getApiErrorMessage } from '@core/api/http-error';
import { PublicApiService, Unit } from '@core/public';
import { PageHeader, ToastService } from '@shared';

@Component({
  selector: 'app-encyclopedia',
  imports: [RouterLink, MatIconModule, PageHeader],
  templateUrl: './encyclopedia.html',
  styleUrl: './encyclopedia.scss',
})
export class Encyclopedia implements OnInit {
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
        const message = getApiErrorMessage(err, 'No se pudo cargar la enciclopedia.');
        this.error.set(message);
        this.toastService.error('Error al cargar la enciclopedia', message);
      },
    });
  }
}
