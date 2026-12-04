import { inject, Injector } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';

export interface PendingChanges {
  hasUnsavedChanges(): boolean;
}

export const pendingChangesGuard: CanDeactivateFn<PendingChanges> = async (component) => {
  if (!component.hasUnsavedChanges()) {
    return true;
  }
  const injector = inject(Injector);
  const { ConfirmDialogService } = await import('@shared/confirm-dialog/confirm-dialog.service');
  return injector.get(ConfirmDialogService).askLeave();
};
