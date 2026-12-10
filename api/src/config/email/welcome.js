function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

export function createWelcomeEmail({ username, surname } = {}) {
  if (
    typeof username !== "string" ||
    username.trim().length === 0 ||
    (surname !== undefined && typeof surname !== "string")
  ) {
    throw new TypeError("Se requiere un username válido para crear el correo de bienvenida.");
  }

  const cleanUsername = username.trim();
  const cleanSurname = typeof surname === "string" ? surname.trim() : "";
  const fullName = [cleanUsername, cleanSurname].filter(Boolean).join(" ");
  const escapedName = escapeHtml(fullName);

  return {
    subject: "¡Bienvenido a Wordcar!",
    text: `Hola ${fullName},\n\nTu registro en Wordcar se completó correctamente. Nos alegra que formes parte de nuestra comunidad.\n\nTu cuenta se encuentra pendiente de activación. En cuanto esté activa, podrás iniciar sesión y comenzar a usar Wordcar.\n\n¡Gracias por confiar en nosotros!\nEl equipo de Wordcar`,
    html: `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Bienvenido a Wordcar</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#172033;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:24px 36px;background-color:#102a43;color:#ffffff;">
                <p style="margin:0;font-size:21px;font-weight:700;letter-spacing:0.4px;">WORDCAR</p>
                <p style="margin:6px 0 0;color:#cbd5e1;font-size:12px;letter-spacing:1.5px;">BIENVENIDO A BORDO</p>
              </td>
            </tr>
            <tr>
              <td style="padding:40px 36px 36px;">
                <p style="margin:0 0 12px;color:#0f766e;font-size:13px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">Registro completado</p>
                <h1 style="margin:0 0 20px;color:#102a43;font-size:30px;line-height:1.25;">¡Hola, ${escapedName}!</h1>
                <p style="margin:0 0 16px;color:#475569;font-size:16px;line-height:1.7;">Te damos la bienvenida a Wordcar. Nos alegra que formes parte de nuestra comunidad.</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:24px 0;background-color:#f0fdfa;border-left:4px solid #0f766e;border-radius:6px;">
                  <tr>
                    <td style="padding:16px 18px;color:#334155;font-size:14px;line-height:1.6;">
                      <strong style="color:#115e59;">¿Qué sigue?</strong><br>
                      Tu cuenta está pendiente de activación. En cuanto esté activa, podrás iniciar sesión y comenzar a usar Wordcar.
                    </td>
                  </tr>
                </table>
                <p style="margin:24px 0 0;color:#475569;font-size:15px;line-height:1.7;">Gracias por confiar en nosotros.<br><strong style="color:#102a43;">El equipo de Wordcar</strong></p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 36px;background-color:#f8fafc;color:#94a3b8;font-size:12px;line-height:1.5;text-align:center;">
                Este mensaje fue enviado porque se registró una cuenta en Wordcar.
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
