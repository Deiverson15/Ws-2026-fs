import "dotenv/config";
import jwt from "jsonwebtoken";

function parsePositiveId(value) {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    (typeof value === "string" && !/^[1-9]\d*$/.test(value))
  ) {
    return null;
  }

  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function getBearerToken(req) {
  const authorization = req.headers?.authorization;
  if (typeof authorization !== "string") {
    return null;
  }

  const match = authorization.match(/^Bearer\s+(\S+)$/i);
  return match?.[1] ?? null;
}

export async function getMenu(req, res) {
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ message: "Se requiere un token Bearer." });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    console.error("JWT_SECRET debe estar configurada y tener al menos 32 bytes.");
    return res.status(500).json({ message: "La autenticación no está configurada." });
  }

  let payload;
  try {
    payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
  } catch {
    return res.status(401).json({ message: "El token es inválido o ha expirado." });
  }

  if (!payload || typeof payload !== "object") {
    return res.status(401).json({ message: "El token no contiene datos válidos." });
  }

  const subjectAccountId = parsePositiveId(payload.sub);
  const accountIdClaim = Object.hasOwn(payload, "accountId")
    ? parsePositiveId(payload.accountId)
    : subjectAccountId;
  const accountId = accountIdClaim;
  const roleId = parsePositiveId(payload.roleId);

  if (!accountId || !roleId || subjectAccountId !== accountId) {
    return res.status(401).json({
      message: "El token no contiene un accountId o roleId válido.",
    });
  }

  const Account = req.app?.locals?.models?.Account;
  const Role = req.app?.locals?.models?.Role;
  if (!Account || !Role) {
    console.error("No se configuraron los modelos Account y Role en app.locals.models.");
    return res.status(500).json({ message: "Los modelos de autenticación no están configurados." });
  }

  try {
    const account = await Account.findByPk(accountId, {
      attributes: ["id", "username", "roleId", "isActive"],
    });

    if (!account) {
      return res.status(401).json({ message: "La cuenta del token no existe." });
    }

    if (!account.isActive) {
      return res.status(403).json({ message: "La cuenta no está activada." });
    }

    if (parsePositiveId(account.roleId) !== roleId) {
      return res.status(401).json({ message: "El rol de la cuenta ha cambiado. Inicia sesión nuevamente." });
    }

    const role = await Role.findByPk(roleId, {
      attributes: ["id", "name", "description", "menu", "isActive"],
    });

    if (!role || !role.isActive) {
      return res.status(403).json({ message: "El rol de la cuenta no está activo." });
    }

    return res.status(200).json({
      menu: role.menu,
    });
  } catch (error) {
    console.error("Error al obtener el menú de la cuenta:", error);
    return res.status(500).json({ message: "No se pudo obtener el menú." });
  }
} 