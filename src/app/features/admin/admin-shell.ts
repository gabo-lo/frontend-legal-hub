import { Component, inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '@core/auth';
import { ConfirmDialogService } from '@shared';

@Component({
  selector: 'app-admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatButtonModule, MatIconModule],
  templateUrl: './admin-shell.html',
  styleUrl: './admin-shell.scss',
})
export class AdminShell implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);

  protected readonly user = this.authService.user;

  ngOnInit(): void {
    if (!this.authService.user()) {
      this.authService.loadMe().subscribe({ error: () => undefined });
    }
  }

  protected async logout(): Promise<void> {
    if (!(await this.confirmDialog.askLogout())) return;
    this.authService.logout();
    void this.router.navigate(['/admin/login']);
  }
}
