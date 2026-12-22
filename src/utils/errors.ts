import { ApiError } from '../services/api';

/** Único punto de traducción de errores para todas las pantallas. Nunca mostrar mensajes del servidor. */
export function friendlyError(error: unknown, action = 'completar la operación'): string {
  if (error instanceof ApiError) {
    const status = error.status;
    if (status === 0) return 'No se pudo establecer conexión. Revisá tu conexión e intentá nuevamente.';
    if (status === 401) return 'Tu sesión expiró o no es válida. Iniciá sesión nuevamente.';
    if (status === 403) return 'No tenés permisos para realizar esta acción.';
    if (status === 404) return 'No se encontró el registro solicitado. Actualizá la información e intentá nuevamente.';
    if (status === 409) return 'Ya existe un registro con esos datos. Revisalos e intentá nuevamente.';
    if (status === 413) return 'El archivo supera el tamaño permitido.';
    if (status === 415) return 'El formato del archivo no es compatible.';
    if (status === 400 || status === 422) return 'Revisá los datos ingresados e intentá nuevamente.';
    if (status === 429) return 'Se realizaron demasiadas solicitudes. Esperá un momento e intentá nuevamente.';
    return `No se pudo ${action}. Intentá nuevamente más tarde. Si el problema continúa, contactá al soporte técnico.`;
  }
  // Errores de validación generados localmente: nunca usar mensajes de red o servidor.
  if (error instanceof FormValidationError) return error.message;
  return `No se pudo ${action}. Intentá nuevamente más tarde. Si el problema continúa, contactá al soporte técnico.`;
}
export class FormValidationError extends Error {}
