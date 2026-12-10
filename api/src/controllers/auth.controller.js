import "dotenv/config";
import jwt from "jsonwebtoken";
import { UniqueConstraintError } from "sequelize";
import { sendEmail } from "../general/sendMail.js";

function getBearerToken(req) {
  const authorization = req.get?.("authorization") ?? req.headers?.authorization;
  return typeof authorization === "string"
    ? authorization.match(/^Bearer\s+(\S+)$/i)?.[1] ?? null
    : null;
}

function createEmailChangeNotice(isNewAddress) {
  const heading = isNewAddress
    ? "Este correo ya está asociado a tu cuenta"
    : "El correo de tu cuenta fue cambiado";
  const description = isNewAddress
    ? "Esta dirección quedó registrada como el correo de acceso de tu cuenta de Wordcar. Ya puedes usarla para iniciar sesión."
    : "La dirección de correo asociada a tu cuenta de Wordcar fue reemplazada por una nueva.";
  const subject = isNewAddress
    ? "Tu correo fue asociado a una cuenta Wordcar"
    : "Aviso de cambio de correo en Wordcar";
  const text = `Hola,\n\n${description}\n\nSi no reconoces este cambio, contacta de inmediato con el administrador de tu cuenta.\n\nEl equipo de Wordcar`;

  return {
    subject,
    text,
    html: `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${heading}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#172033;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:24px 36px;background-color:#102a43;color:#ffffff;">
                <p style="margin:0;font-size:21px;font-weight:700;letter-spacing:0.4px;">WORDCAR</p>
                <p style="margin:6px 0 0;color:#cbd5e1;font-size:12px;letter-spacing:1.5px;">AVISO DE SEGURIDAD</p>
              </td>
            </tr>
            <tr>
              <td style="padding:40px 36px 36px;">
                <p style="margin:0 0 12px;color:#0f766e;font-size:13px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">Correo actualizado</p>
                <h1 style="margin:0 0 20px;color:#102a43;font-size:28px;line-height:1.25;">${heading}</h1>
                <p style="margin:0 0 20px;color:#475569;font-size:16px;line-height:1.7;">${description}</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:24px 0;background-color:#f0fdfa;border-left:4px solid #0f766e;border-radius:6px;">
                  <tr>
                    <td style="padding:16px 18px;color:#334155;font-size:14px;line-height:1.6;">
                      Si no reconoces este cambio, contacta de inmediato con el administrador de tu cuenta.
                    </td>
                  </tr>
                </table>
                <p style="margin:24px 0 0;color:#475569;font-size:15px;line-height:1.7;">Saludos,<br><strong style="color:#102a43;">El equipo de Wordcar</strong></p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 36px;background-color:#f8fafc;color:#94a3b8;font-size:12px;line-height:1.5;text-align:center;">
                Este es un correo automático de Wordcar. Por favor, no respondas a este mensaje.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
  };
}

function getAuthDependencies(req, res) {
  const Account = req.app?.locals?.models?.Account;
  const emailSender = req.app?.locals?.emailSender ?? sendEmail;

  if (!Account) {
    console.error("No se configuró el modelo Account en app.locals.models.");
    res.status(500).json({ message: "El modelo de cuentas no está configurado." });
    return null;
  }

  return { Account, emailSender };
}

function getJwtSecret(res) {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    console.error("JWT_SECRET debe estar configurada y tener al menos 32 bytes.");
    res.status(500).json({ message: "La autenticación no está configurada." });
    return null;
  }
  return secret;
}

export async function login(req, res) {
  const { email, password } = req.body ?? {};

  if (
    typeof email !== "string" ||
    email.trim().length === 0 ||
    typeof password !== "string" ||
    password.length === 0 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({
      message: "Se requieren un email válido y una contraseña de hasta 72 bytes.",
    });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    console.error("JWT_SECRET debe estar configurada y tener al menos 32 bytes.");
    return res.status(500).json({ message: "La autenticación no está configurada." });
  }

  const Account = req.app?.locals?.models?.Account;
  if (!Account) {
    console.error("No se configuró el modelo Account en app.locals.models.");
    return res.status(500).json({ message: "El modelo de cuentas no está configurado." });
  }

  try {
    const account = await Account.findOne({ where: { email: email.trim() } });

    if (!account || !(await account.comparePassword(password))) {
      return res.status(401).json({ message: "Email o contraseña incorrectos." });
    }

    if (!account.isActive) {
      return res.status(403).json({ message: "La cuenta no está activada." });
    }

    const token = jwt.sign(
      { roleId: account.roleId, accountId: account.id },
      secret,
      {
        algorithm: "HS256",
        expiresIn: "8h",
        subject: String(account.id),
      },
    );

    const accountData = account.get({ plain: true });
    delete accountData.password;

    return res.status(200).json({
      message: "Inicio de sesión correcto.",
      token,
      account: accountData,
    });
  } catch (error) {
    console.error("Error al iniciar sesión:", error);
    return res.status(500).json({ message: "No se pudo iniciar sesión." });
  }
}

export async function forgotPassword(req, res) {
  const { email } = req.body ?? {};
  if (typeof email !== "string" || email.trim().length === 0 || email.length > 120) {
    return res.status(400).json({ message: "Se requiere un email válido." });
  }

  const secret = getJwtSecret(res);
  if (!secret) {
    return;
  }

  const dependencies = getAuthDependencies(req, res);
  if (!dependencies) {
    return;
  }

  try {
    const account = await dependencies.Account.findOne({
      where: { email: email.trim() },
    });

    if (account) {
      const token = jwt.sign(
        { purpose: "password-reset" },
        secret,
        {
          algorithm: "HS256",
          expiresIn: "15m",
          subject: String(account.id),
        },
      );

      const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");
      await dependencies.emailSender({
        to: account.email,
        subject: "Recuperación de contraseña",
        text: `Hola ${account.username}, usa este enlace para restablecer tu contraseña: ${frontendUrl}/reset-password?token=${token}`,
        html: `<p>Hola ${account.username}, usa este enlace para restablecer tu contraseña:</p><p><a href="${frontendUrl}/reset-password?token=${encodeURIComponent(token)}">Restablecer contraseña</a></p><p>El enlace expira en 15 minutos.</p>`,
      });
    }

    return res.status(200).json({
      message: "Si existe una cuenta con ese email, recibirás un enlace para restablecer la contraseña.",
    });
  } catch (error) {
    console.error("Error al solicitar recuperación de contraseña:", error);
    return res.status(502).json({
      message: "No se pudo procesar la solicitud de recuperación.",
    });
  }
}

export async function resetPassword(req, res) {
  const { token, password, newPassword } = req.body ?? {};
  const nextPassword = password ?? newPassword;

  if (
    typeof token !== "string" ||
    token.trim().length === 0 ||
    typeof nextPassword !== "string" ||
    nextPassword.length === 0 ||
    Buffer.byteLength(nextPassword, "utf8") > 72
  ) {
    return res.status(400).json({
      message: "Se requieren un token válido y una contraseña de hasta 72 bytes.",
    });
  }

  const secret = getJwtSecret(res);
  if (!secret) {
    return;
  }

  const dependencies = getAuthDependencies(req, res);
  if (!dependencies) {
    return;
  }

  let payload;
  try {
    payload = jwt.verify(token, secret, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    return res.status(400).json({
      message: "El enlace de recuperación es inválido o ha expirado.",
    });
  }

  if (payload.purpose !== "password-reset" || !payload.sub) {
    return res.status(400).json({
      message: "El enlace de recuperación es inválido.",
    });
  }

  const accountId = Number(payload.sub);
  if (!Number.isInteger(accountId) || accountId < 1) {
    return res.status(400).json({ message: "El enlace de recuperación es inválido." });
  }

  try {
    const account = await dependencies.Account.findByPk(accountId);
    if (!account) {
      return res.status(404).json({ message: "Cuenta no encontrada." });
    }

    account.password = nextPassword;
    await account.save();

    return res.status(200).json({
      message: "Contraseña restablecida correctamente.",
    });
  } catch (error) {
    console.error("Error al restablecer la contraseña:", error);
    return res.status(500).json({ message: "No se pudo restablecer la contraseña." });
  }
}

export async function updatePassword(req, res) {
  const { currentPassword, newPassword } = req.body ?? {};

  if (
    typeof currentPassword !== "string" ||
    currentPassword.length === 0 ||
    Buffer.byteLength(currentPassword, "utf8") > 72 ||
    typeof newPassword !== "string" ||
    newPassword.length === 0 ||
    Buffer.byteLength(newPassword, "utf8") > 72
  ) {
    return res.status(400).json({
      message: "Se requieren la contraseña actual y la nueva; ambas deben tener hasta 72 bytes.",
    });
  }

  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ message: "Se requiere un token Bearer válido." });
  }

  const secret = getJwtSecret(res);
  if (!secret) {
    return;
  }

  const dependencies = getAuthDependencies(req, res);
  if (!dependencies) {
    return;
  }

  let payload;
  try {
    payload = jwt.verify(token, secret, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    return res.status(401).json({ message: "El token es inválido o ha expirado." });
  }

  const accountId = Number(payload.accountId);
  if (
    !Number.isInteger(accountId) ||
    accountId < 1 ||
    payload.sub !== String(accountId)
  ) {
    return res.status(401).json({ message: "El token no contiene una cuenta válida." });
  }

  let account;
  try {
    account = await dependencies.Account.findByPk(accountId);
    if (!account) {
      return res.status(404).json({ message: "Cuenta no encontrada." });
    }

    if (!account.isActive) {
      return res.status(403).json({ message: "La cuenta no está activada." });
    }

    if (!(await account.comparePassword(currentPassword))) {
      return res.status(401).json({ message: "La contraseña actual es incorrecta." });
    }

    account.password = newPassword;
    await account.save();
  } catch (error) {
    console.error("Error al actualizar la contraseña:", error);
    return res.status(500).json({ message: "No se pudo actualizar la contraseña." });
  }

  try {
    await dependencies.emailSender({
      to: account.email,
      subject: "Aviso de seguridad: contraseña actualizada",
      text: "Hola,\n\nLa contraseña de tu cuenta de Wordcar se actualizó correctamente.\n\nSi no realizaste este cambio, contacta de inmediato con el administrador de tu cuenta.\n\nEl equipo de Wordcar",
      html: `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Contraseña actualizada</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#172033;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:24px 36px;background-color:#102a43;color:#ffffff;">
                <p style="margin:0;font-size:21px;font-weight:700;letter-spacing:0.4px;">WORDCAR</p>
                <p style="margin:6px 0 0;color:#cbd5e1;font-size:12px;letter-spacing:1.5px;">AVISO DE SEGURIDAD</p>
              </td>
            </tr>
            <tr>
              <td style="padding:40px 36px 36px;">
                <p style="margin:0 0 12px;color:#0f766e;font-size:13px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">Cambio confirmado</p>
                <h1 style="margin:0 0 20px;color:#102a43;font-size:28px;line-height:1.25;">Tu contraseña fue actualizada</h1>
                <p style="margin:0 0 20px;color:#475569;font-size:16px;line-height:1.7;">La contraseña de acceso a tu cuenta de Wordcar se cambió correctamente.</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:24px 0;background-color:#f0fdfa;border-left:4px solid #0f766e;border-radius:6px;">
                  <tr>
                    <td style="padding:16px 18px;color:#334155;font-size:14px;line-height:1.6;">
                      Por seguridad, este correo no incluye tu contraseña. Si no realizaste este cambio, contacta de inmediato con el administrador de tu cuenta.
                    </td>
                  </tr>
                </table>
                <p style="margin:24px 0 0;color:#475569;font-size:15px;line-height:1.7;">Saludos,<br><strong style="color:#102a43;">El equipo de Wordcar</strong></p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 36px;background-color:#f8fafc;color:#94a3b8;font-size:12px;line-height:1.5;text-align:center;">
                Este es un correo automático de Wordcar. Por favor, no respondas a este mensaje.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
    });
  } catch (error) {
    console.error("La contraseña se actualizó, pero no se pudo enviar el correo:", error);
    return res.status(502).json({
      message: "La contraseña se actualizó, pero no se pudo enviar el correo de confirmación.",
    });
  }

  return res.status(200).json({
    message: "Contraseña actualizada correctamente. Se envió un correo de confirmación.",
  });
}

export async function updateEmail(req, res) {
  const { currentEmail, newEmail, currentPassword } = req.body ?? {};
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (
    typeof currentEmail !== "string" ||
    currentEmail.trim().length === 0 ||
    currentEmail.length > 120 ||
    !emailPattern.test(currentEmail.trim()) ||
    typeof newEmail !== "string" ||
    newEmail.trim().length === 0 ||
    newEmail.length > 120 ||
    !emailPattern.test(newEmail.trim()) ||
    typeof currentPassword !== "string" ||
    currentPassword.length === 0 ||
    Buffer.byteLength(currentPassword, "utf8") > 72
  ) {
    return res.status(400).json({
      message: "Se requieren un email actual, un email nuevo y la contraseña actual válidos.",
    });
  }

  if (currentEmail.trim().toLowerCase() === newEmail.trim().toLowerCase()) {
    return res.status(400).json({ message: "El email nuevo debe ser diferente al actual." });
  }

  let previousEmail;
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ message: "Se requiere un token Bearer válido." });
  }

  const secret = getJwtSecret(res);
  if (!secret) {
    return;
  }

  const dependencies = getAuthDependencies(req, res);
  if (!dependencies) {
    return;
  }

  let payload;
  try {
    payload = jwt.verify(token, secret, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    return res.status(401).json({ message: "El token es inválido o ha expirado." });
  }

  const accountId = Number(payload.accountId);
  if (
    !Number.isInteger(accountId) ||
    accountId < 1 ||
    payload.sub !== String(accountId)
  ) {
    return res.status(401).json({ message: "El token no contiene una cuenta válida." });
  }

  try {
    const account = await dependencies.Account.findByPk(accountId);
    if (!account) {
      return res.status(404).json({ message: "Cuenta no encontrada." });
    }

    if (!account.isActive) {
      return res.status(403).json({ message: "La cuenta no está activada." });
    }

    if (account.email.toLowerCase() !== currentEmail.trim().toLowerCase()) {
      return res.status(400).json({ message: "El email actual no coincide con la cuenta." });
    }

    if (!(await account.comparePassword(currentPassword))) {
      return res.status(401).json({ message: "La contraseña actual es incorrecta." });
    }

    previousEmail = account.email;
    account.email = newEmail.trim();
    await account.save();
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      return res.status(409).json({ message: "Ya existe una cuenta con ese email." });
    }

    console.error("Error al actualizar el email:", error);
    return res.status(500).json({ message: "No se pudo actualizar el email." });
  }

  const notifications = [
    {
      to: previousEmail,
      ...createEmailChangeNotice(false),
    },
    {
      to: newEmail.trim(),
      ...createEmailChangeNotice(true),
    },
  ];

  const results = await Promise.allSettled(
    notifications.map((message) =>
      Promise.resolve().then(() => dependencies.emailSender(message))
    ),
  );
  const failedNotifications = results.filter((result) => result.status === "rejected");

  if (failedNotifications.length > 0) {
    for (const result of failedNotifications) {
      console.error("No se pudo enviar una notificación del cambio de email:", result.reason);
    }

    return res.status(502).json({
      message: "El email se actualizó, pero no se pudieron enviar todas las notificaciones.",
    });
  }

  return res.status(200).json({
    message: "Email actualizado y notificado a ambas direcciones.",
  });
}
