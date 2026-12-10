import { randomInt } from "node:crypto";
import {
  ForeignKeyConstraintError,
  UniqueConstraintError,
  ValidationError,
} from "sequelize";
import { createWelcomeEmail } from "../config/email/welcome.js";
import { sendEmail } from "../general/sendMail.js";

const editableFields = ["email", "password", "username", "person", "roleId"];

function publicAccount(account) {
  const data = account.get({ plain: true });
  delete data.password;
  return data;
}

function validateAccountData(data, { partial = false } = {}) {
  const fields = ["email", "password", "username", "person", "roleId"];

  if (!partial && fields.some((field) => data[field] === undefined)) {
    return "Se requieren email, password, username, person y roleId.";
  }

  if (data.email !== undefined && (
    typeof data.email !== "string" ||
    data.email.trim().length === 0 ||
    data.email.length > 120
  )) {
    return "email debe ser texto de hasta 120 caracteres.";
  }

  if (data.password !== undefined && (
    typeof data.password !== "string" ||
    data.password.length === 0 ||
    Buffer.byteLength(data.password, "utf8") > 72
  )) {
    return "password debe ser texto de hasta 72 bytes.";
  }

  if (data.username !== undefined && (
    typeof data.username !== "string" ||
    data.username.trim().length === 0 ||
    data.username.length > 15
  )) {
    return "username debe ser texto de hasta 15 caracteres.";
  }

  if (data.person !== undefined && (
    data.person === null ||
    typeof data.person !== "object" ||
    Array.isArray(data.person)
  )) {
    return "person debe ser un objeto JSON.";
  }

  if (data.roleId !== undefined && (
    !Number.isInteger(data.roleId) ||
    data.roleId < 1
  )) {
    return "roleId debe ser un entero positivo.";
  }

  return null;
}

function respondWithAccountError(res, error, operation) {
  if (error instanceof UniqueConstraintError) {
    return res.status(409).json({ message: "Ya existe una cuenta con ese email." });
  }

  if (error instanceof ForeignKeyConstraintError) {
    return res.status(400).json({ message: "roleId no corresponde a un rol existente." });
  }

  if (error instanceof ValidationError) {
    return res.status(400).json({ message: "Los datos de la cuenta no son válidos." });
  }

  console.error(`Error al ${operation}:`, error);
  return res.status(500).json({ message: `No se pudo ${operation} la cuenta.` });
}

function parseAccountId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function getDependencies(req, res) {
  const Account = req.app?.locals?.models?.Account;
  const emailSender = req.app?.locals?.emailSender ?? sendEmail;

  if (!Account) {
    console.error("No se configuró el modelo Account en app.locals.models.");
    res.status(500).json({ message: "El modelo de cuentas no está configurado." });
    return null;
  }

  return { Account, emailSender };
}

function getSurname(person) {
  if (!person || typeof person !== "object" || Array.isArray(person)) {
    return "";
  }

  const surname = person.surname
    ?? person.lastName
    ?? person.lastname
    ?? person.last_name
    ?? person.apellido
    ?? person.apellidos;

  return typeof surname === "string" ? surname : "";
}

export async function register(req, res) {
  const data = req.body ?? {};
  const validationMessage = validateAccountData(data);

  if (validationMessage) {
    return res.status(400).json({ message: validationMessage });
  }

  const dependencies = getDependencies(req, res);
  if (!dependencies) {
    return;
  }
  const { Account, emailSender } = dependencies;

  let account;
  try {
    account = await Account.create({
      email: data.email.trim(),
      password: data.password,
      username: data.username.trim(),
      person: data.person,
      roleId: data.roleId,
      isActive: false,
    });
  } catch (error) {
    return respondWithAccountError(res, error, "crear");
  }

  try {
    await emailSender({
      to: account.email,
      ...createWelcomeEmail({
        username: account.username,
        surname: getSurname(account.person),
      }),
    });
  } catch (error) {
    console.error("La cuenta fue creada, pero no se pudo enviar el correo:", error);
    return res.status(502).json({
      message: "La cuenta fue creada, pero no se pudo enviar el correo.",
      account: publicAccount(account),
    });
  }

  return res.status(201).json({
    message: "Cuenta creada y correo enviado correctamente.",
    account: publicAccount(account),
  });
}

export async function getList(req, res) {
  const dependencies = getDependencies(req, res);
  if (!dependencies) {
    return;
  }

  try {
    const accounts = await dependencies.Account.findAll({
      attributes: { exclude: ["password"] },
    });
    return res.status(200).json(accounts);
  } catch (error) {
    return respondWithAccountError(res, error, "obtener");
  }
}

export async function update(req, res) {
  const id = parseAccountId(req.params.id);
  if (id === null) {
    return res.status(400).json({ message: "El id de la cuenta no es válido." });
  }

  const body = req.body ?? {};
  const updates = Object.fromEntries(
    editableFields
      .filter((field) => Object.hasOwn(body, field))
      .map((field) => [field, body[field]]),
  );

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: "No hay campos válidos para actualizar." });
  }

  const validationMessage = validateAccountData(updates, { partial: true });
  if (validationMessage) {
    return res.status(400).json({ message: validationMessage });
  }

  const dependencies = getDependencies(req, res);
  if (!dependencies) {
    return;
  }

  try {
    const account = await dependencies.Account.findByPk(id);
    if (!account) {
      return res.status(404).json({ message: "Cuenta no encontrada." });
    }

    account.set({
      ...updates,
      ...(updates.email && { email: updates.email.trim() }),
      ...(updates.username && { username: updates.username.trim() }),
    });
    await account.save();

    return res.status(200).json({
      message: "Cuenta actualizada correctamente.",
      account: publicAccount(account),
    });
  } catch (error) {
    return respondWithAccountError(res, error, "actualizar");
  }
}

export async function activate(req, res) {
  const id = parseAccountId(req.params.id);
  if (id === null) {
    return res.status(400).json({ message: "El id de la cuenta no es válido." });
  }

  const dependencies = getDependencies(req, res);
  if (!dependencies) {
    return;
  }

  try {
    const account = await dependencies.Account.findByPk(id);
    if (!account) {
      return res.status(404).json({ message: "Cuenta no encontrada." });
    }

    if (!account.isActive) {
      account.isActive = true;
      await account.save();
    }

    return res.status(200).json({
      message: "Cuenta activada correctamente.",
      account: publicAccount(account),
    });
  } catch (error) {
    return respondWithAccountError(res, error, "activar");
  }
}

export async function deactivate(req, res) {
  const id = parseAccountId(req.params.id);
  if (id === null) {
    return res.status(400).json({ message: "El id de la cuenta no es válido." });
  }

  const dependencies = getDependencies(req, res);
  if (!dependencies) {
    return;
  }

  try {
    const account = await dependencies.Account.findByPk(id);
    if (!account) {
      return res.status(404).json({ message: "Cuenta no encontrada." });
    }

    if (account.isActive) {
      account.isActive = false;
      await account.save();
    }

    return res.status(200).json({
      message: "Cuenta desactivada correctamente.",
      account: publicAccount(account),
    });
  } catch (error) {
    return respondWithAccountError(res, error, "desactivar");
  }
}

export async function restorePassword(req, res) {
  const { email } = req.body ?? {};
  if (typeof email !== "string" || email.trim().length === 0 || email.length > 120) {
    return res.status(400).json({ message: "Se requiere un email válido." });
  }

  const dependencies = getDependencies(req, res);
  if (!dependencies) {
    return;
  }

  let account;
  try {
    account = await dependencies.Account.findOne({
      where: { email: email.trim() },
    });
  } catch (error) {
    console.error("Error al buscar la cuenta para restaurar la contraseña:", error);
    return res.status(500).json({ message: "No se pudo buscar la cuenta." });
  }

  if (!account) {
    return res.status(404).json({ message: "Cuenta no encontrada." });
  }

  if (!account.isActive) {
    return res.status(403).json({ message: "La cuenta no está activada." });
  }

  const password = randomInt(0, 100_000_000).toString().padStart(8, "0");
  try {
    account.password = password;
    await account.save();
  } catch (error) {
    console.error("Error al guardar la nueva contraseña:", error);
    return res.status(500).json({ message: "No se pudo restaurar la contraseña." });
  }

  try {
    await dependencies.emailSender({
      to: account.email,
      subject: "Tu contraseña de Wordcar fue actualizada",
      text: `Hola,\n\nUn administrador actualizó la contraseña de acceso de tu cuenta de Wordcar.\n\nTu nueva contraseña es: ${password}\n\nPor seguridad, no compartas esta contraseña. Si no esperabas este cambio, contacta con el administrador de tu cuenta.\n\nEl equipo de Wordcar`,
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
                <p style="margin:6px 0 0;color:#cbd5e1;font-size:12px;letter-spacing:1.5px;">SEGURIDAD DE TU CUENTA</p>
              </td>
            </tr>
            <tr>
              <td style="padding:40px 36px 36px;">
                <p style="margin:0 0 12px;color:#0f766e;font-size:13px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">Contraseña actualizada</p>
                <h1 style="margin:0 0 20px;color:#102a43;font-size:28px;line-height:1.25;">Tu nueva contraseña está lista</h1>
                <p style="margin:0 0 20px;color:#475569;font-size:16px;line-height:1.7;">Un administrador actualizó la contraseña de acceso de tu cuenta de Wordcar. Puedes usar la siguiente contraseña para iniciar sesión:</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:24px 0;background-color:#f0fdfa;border:1px solid #ccfbf1;border-radius:10px;">
                  <tr>
                    <td style="padding:20px;text-align:center;">
                      <p style="margin:0 0 8px;color:#0f766e;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">Nueva contraseña</p>
                      <p style="margin:0;color:#102a43;font-family:monospace;font-size:20px;font-weight:700;line-height:1.6;overflow-wrap:anywhere;">${password}</p>
                    </td>
                  </tr>
                </table>
                <p style="margin:20px 0 0;color:#475569;font-size:14px;line-height:1.7;">Por seguridad, no compartas esta contraseña. Si no esperabas este cambio, contacta con el administrador de tu cuenta.</p>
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
    console.error("La contraseña fue actualizada, pero no se pudo enviar el correo:", error);
    return res.status(502).json({
      message: "La contraseña fue actualizada, pero no se pudo enviar el correo.",
    });
  }

  return res.status(200).json({
    message: "Se envió una nueva contraseña al correo de la cuenta.",
  });
}