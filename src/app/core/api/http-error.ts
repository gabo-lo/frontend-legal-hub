import { HttpErrorResponse } from '@angular/common/http';

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error as { message?: string; errors?: Record<string, string> } | null;
    if (body?.errors) {
      return Object.values(body.errors).join('. ');
    }
    if (body?.message) {
      return body.message;
    }
  }
  return fallback;
}
