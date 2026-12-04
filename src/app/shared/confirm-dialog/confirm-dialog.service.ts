import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom, map } from 'rxjs';
import { ConfirmDialog, ConfirmDialogData } from './confirm-dialog';

@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  private readonly dialog = inject(MatDialog);

  confirm(data: ConfirmDialogData): Promise<boolean> {
    const ref = this.dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
      data,
      width: 'min(92vw, 420px)',
      autoFocus: 'first-tabbable',
      restoreFocus: true,
    });
    return firstValueFrom(ref.afterClosed().pipe(map((result) => result === true)));
  }

  askLeave(): Promise<boolean> {
    return this.confirm({
      title: '¿Deseas salir?',
      message: 'Si sales ahora, se perderán los datos que escribiste sin guardar.',
      icon: 'logout',
      confirmLabel: 'Salir',
      cancelLabel: 'Quedarme',
      tone: 'danger',
    });
  }

  askLogout(): Promise<boolean> {
    return this.confirm({
      title: 'Cerrar sesión',
      message: '¿Deseas salir del panel de administración?',
      icon: 'logout',
      confirmLabel: 'Salir',
      cancelLabel: 'Cancelar',
      tone: 'danger',
    });
  }

  askDelete(subject: string): Promise<boolean> {
    return this.confirm({
      title: 'Eliminar',
      message: `¿Seguro que deseas eliminar ${subject}? Esta acción no se puede deshacer.`,
      icon: 'delete',
      confirmLabel: 'Eliminar',
      tone: 'danger',
    });
  }
}
