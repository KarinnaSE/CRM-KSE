import { test, expect } from "@playwright/test";

/**
 * Smoke E2E de la puerta de entrada (KAR-7 / KAR-111).
 *
 * No toca el backend: solo comprueba que la pantalla de login renderiza y que el
 * primer paso —el correo, y solo el correo (KAR-111)— se comporta como debe en
 * el cliente. Es la base sobre la que colgar flujos con Convex más adelante.
 */

test("la raíz redirige a /login", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login/);
});

test("el primer paso pide el correo y solo el correo", async ({ page }) => {
  await page.goto("/login");

  // Título del paso "email".
  await expect(
    page.getByRole("heading", { name: "Iniciar sesión" }),
  ).toBeVisible();

  // Está el campo de correo y el botón de continuar…
  await expect(page.getByLabel("Correo electrónico")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuar", exact: true })).toBeVisible();

  // …y NO se pide todavía la contraseña (login en dos pasos).
  await expect(page.getByLabel("Contraseña", { exact: true })).toHaveCount(0);

  // La alternativa con Google también está presente.
  await expect(
    page.getByRole("button", { name: /Continuar con Google/ }),
  ).toBeVisible();
});

test("un correo vacío no avanza de paso", async ({ page }) => {
  await page.goto("/login");

  await page.getByRole("button", { name: "Continuar", exact: true }).click();

  // Sigue en el paso del correo y aparece el aviso de cliente.
  await expect(
    page.getByRole("heading", { name: "Iniciar sesión" }),
  ).toBeVisible();
  await expect(
    page.getByText("Escribe tu correo electrónico."),
  ).toBeVisible();
});
