import "dotenv/config";
import jwt from "jsonwebtoken";

function getBearerToken(req) {
  const authorization = req.headers?.authorization;

  if (typeof authorization !== "string") {
    return null;
  }

  return authorization.match(/^Bearer\s+(\S+)$/i)?.[1] ?? null;
}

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

export function validateRole(requiredRole) {
  if (typeof requiredRole !== "string" || requiredRole.trim().length === 0) {
    throw new TypeError("Se requiere el nombre del rol.");
  }

  const roleName = requiredRole.trim().toLowerCase();

  return async function validateRoleMiddleware(req, res, next) {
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

    if (
      !accountIdClaim ||
      (subjectAccountId && subjectAccountId !== accountIdClaim)
    ) {
      return res.status(401).json({
        message: "El token no contiene un accountId válido.",
      });
    }

    const Account = req.app?.locals?.models?.Account;
    const Role = req.app?.locals?.models?.Role;
    if (!Account || !Role) {
      console.error("No se configuraron los modelos Account y Role en app.locals.models.");
      return res.status(500).json({
        message: "Los modelos de autenticación no están configurados.",
      });
    }

    try {
      const account = await Account.findByPk(accountIdClaim, {
        attributes: ["id", "roleId", "isActive"],
      });

      if (!account) {
        return res.status(401).json({ message: "La cuenta del token no existe." });
      }

      if (!account.isActive) {
        return res.status(403).json({ message: "La cuenta no está activada." });
      }

      const roleId = parsePositiveId(account.roleId);
      if (!roleId) {
        return res.status(403).json({ message: "La cuenta no tiene un rol válido." });
      }

      const role = await Role.findByPk(roleId, {
        attributes: ["id", "name", "isActive"],
      });

      if (!role) {
        return res.status(403).json({ message: "El rol de la cuenta no existe." });
      }

      if (!role.isActive) {
        return res.status(403).json({ message: "El rol de la cuenta no está activo." });
      }

      if (
        typeof role.name !== "string" ||
        role.name.trim().toLowerCase() !== roleName
      ) {
        return res.status(403).json({
          message: "No tienes permisos para realizar esta acción.",
        });
      }

      req.account = account;
      req.role = role;
      return next();
    } catch (error) {
      console.error("Error al validar el rol de la cuenta:", error);
      return res.status(500).json({
        message: "No se pudo validar el rol de la cuenta.",
      });
    }
  };
}

export default validateRole;