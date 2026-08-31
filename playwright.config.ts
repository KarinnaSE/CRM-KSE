import { defineConfig, devices } from "@playwright/test";

/**
 * Configuración de Playwright para los E2E del CRM.
 *
 * Los tests viven en `e2e/`. Playwright arranca solo `next dev` (webServer) y
 * espera a que responda antes de lanzar los specs; si ya hay un dev server
 * escuchando en el puerto, lo reutiliza (`reuseExistingServer`) para no pelearse
 * con la sesión de desarrollo que puedas tener abierta.
 *
 * OJO con el HMR de `next dev` corrupto: si ves fallos raros que no cuadran con
 * el código, borra `.next` y vuelve a lanzar (ver la nota de auth E2E del repo).
 */
const PORT = Number(process.env.PLAYWRIGHT_PORT ?? 3000);
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  // Un fallo de red o de Convex no debe tumbar toda la suite en el primer intento.
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  timeout: 30_000,
  expect: { timeout: 10_000 },

  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],

  webServer: {
    command: "npm run dev",
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
