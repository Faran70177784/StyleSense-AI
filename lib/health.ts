export interface HealthServicesStatus {
  authSecret: boolean;
  databaseConnected: boolean;
  cloudinaryConfigured: boolean;
  geminiConfigured: boolean;
  tryOnProviderConfigured: boolean;
  cronConfigured: boolean;
}

/**
 * Evaluates core readiness:
 * - Required for database-backed operation: AUTH_SECRET + live MongoDB connection.
 * - Optional services (Cloudinary, Gemini, experimental FLUX, Cron) NEVER mark the
 *   entire application unhealthy when intentionally disabled/unconfigured.
 */
export function evaluateHealthReadiness(services: HealthServicesStatus) {
  const ready = services.authSecret && services.databaseConnected;
  return {
    status: ready ? ("ok" as const) : ("degraded" as const),
    httpStatus: ready ? (200 as const) : (503 as const),
  };
}
