import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { createAccount } from "@convex-dev/auth/server";
import { normalizeEmail, validatePassword } from "./authShared";

/**
 * Usuario NORMAL de prueba dedicado, para desarrollo y E2E (Playwright).
 *
 * Ejecutar: `npx convex run seedTestUsers:seedTestUsers`
 *
 * A diferencia de `seed:seedDemo`, esta función:
 *   - NO es destructiva: no borra clientes, seguimientos ni otras cuentas. Solo
 *     crea la cuenta de test si falta (idempotente: correrla dos veces no duplica
 *     nada ni pisa la contraseña ya fijada).
 *   - Usa un correo de TEST (`@test.local`), no un correo personal real. Así los
 *     E2E no dependen de una cuenta de verdad ni de Google.
 *
 * SOLO SE CREA EL VENDEDOR, no un admin. El CRM impone por diseño UNA sola cuenta
 * con rol `duena` (guardia en convex/auth.ts: "Ya existe una cuenta con rol
 * dueña."), así que no puede haber un `admin@test.local` conviviendo con la dueña
 * real. Para las pruebas de admin se usa la dueña existente. Si algún día se
 * quiere una dueña de test limpia, hay que reasignar el rol, no crear una segunda.
 *
 * Es una `internalAction` (NO invocable desde el cliente/frontend), porque
 * `createAccount` de Convex Auth exige contexto de acción. Guardada por
 * `ALLOW_DEMO_SEED` para que no pueda ejecutarse por accidente contra prod.
 *
 * La contraseña es FIJA y cumple la política de convex/authShared.ts (mínimo 12,
 * mayúscula + número, sin palabras de la denylist). Se valida aquí antes de crear
 * la cuenta para que un cambio futuro de la política falle ruidoso en vez de
 * dejar una cuenta con la que luego no se puede entrar.
 *
 * CREDENCIALES (solo dev):
 *   Normal (vendedor): vendedor@test.local / Pruebas!Ventas2026
 */
const TEST_USER = {
  email: "vendedor@test.local",
  name: "Vendedor Prueba",
  role: "vendedor" as const,
  secret: "Pruebas!Ventas2026",
};

export const seedTestUsers = internalAction({
  args: {},
  handler: async (ctx) => {
    if (!process.env.ALLOW_DEMO_SEED) {
      throw new Error(
        "seedTestUsers deshabilitado: falta la variable ALLOW_DEMO_SEED (solo dev).",
      );
    }

    const email = normalizeEmail(TEST_USER.email);

    // Guardia temprana: si la contraseña de test dejara de cumplir la política,
    // que falle aquí y no al intentar entrar con ella.
    validatePassword(TEST_USER.secret);

    // Idempotencia: si ya existe la cuenta, no se toca (ni contraseña ni rol).
    const existing = await ctx.runQuery(internal.provisionUsers.userIdByEmail, {
      email,
    });
    if (existing) {
      return {
        created: 0,
        note: `El usuario de test ${email} ya existía; no se ha tocado.`,
      };
    }

    await createAccount(ctx, {
      provider: "password",
      account: { id: email, secret: TEST_USER.secret },
      profile: {
        name: TEST_USER.name,
        email,
        role: TEST_USER.role,
        active: true,
      },
    });

    return {
      created: 1,
      note: `Usuario de test ${email} (vendedor) creado. No destructivo.`,
    };
  },
});
