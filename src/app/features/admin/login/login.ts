import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { AuthService } from '@core/auth';
import { getApiErrorMessage } from '@core/api/http-error';
import { ToastService } from '@shared';

@Component({
  selector: 'app-admin-login',
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class AdminLogin {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);

  protected readonly hidePassword = signal(true);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  private loginSucceeded = false;

  protected readonly form = new FormGroup({
    username: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  hasUnsavedChanges(): boolean {
    if (this.loginSucceeded) {
      return false;
    }
    const { username, password } = this.form.getRawValue();
    return username.length > 0 || password.length > 0;
  }

  protected togglePassword(event: MouseEvent): void {
    event.stopPropagation();
    this.hidePassword.update((value) => !value);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastService.warning(
        'Faltan datos por capturar',
        'Ingresa tu usuario y contraseña para continuar.',
      );
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.authService.login(this.form.getRawValue()).subscribe({
      next: () => {
        this.loading.set(false);
        this.loginSucceeded = true;
        this.toastService.success('Sesión iniciada', 'Bienvenido al panel de administración.');
        void this.router.navigate(['/admin']);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const message = getApiErrorMessage(err, 'No se pudo iniciar sesión.');
        this.error.set(message);
        this.toastService.error('No se pudo iniciar sesión', message);
      },
    });
  }
}
