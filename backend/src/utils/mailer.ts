import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { Errors } from './AppError';

interface SendVerificationCodeParams {
  to: string;
  name: string;
  code: string;
  purpose: 'recovery' | 'update';
}

export type MailSendResult =
  | { delivered: true }
  | { delivered: false; devCode: string };

function buildEmailContent(params: SendVerificationCodeParams) {
  const isRecovery = params.purpose === 'recovery';
  const subject = isRecovery
    ? `${params.code} es tu código para recuperar tu contraseña — Kinetik`
    : `${params.code} es tu código para actualizar tu contraseña — Kinetik`;
  const heading = isRecovery
    ? 'Recupera el acceso a tu cuenta'
    : 'Confirma el cambio de contraseña';
  const intro = isRecovery
    ? `Hola ${params.name}, recibimos una solicitud para restablecer la contraseña de tu cuenta en Kinetik Kanban.`
    : `Hola ${params.name}, recibimos una solicitud para actualizar la contraseña de tu cuenta en Kinetik Kanban.`;

  const text = [
    intro,
    '',
    `Tu código de verificación es: ${params.code}`,
    '',
    'Este código vence en 15 minutos y solo puede usarse una vez.',
    'Si no solicitaste este cambio, puedes ignorar este correo de forma segura.',
    '',
    '— Equipo Kinetik Kanban',
  ].join('\n');

  const html = `
  <div style="background:#F7F6F3;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#161614;">
    <div style="max-width:460px;margin:0 auto;background:#FFFFFF;border:1px solid #E6E4DF;border-radius:16px;padding:32px;">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:20px;">
        <span style="display:inline-block;width:28px;height:28px;border-radius:8px;background:#0F766E;color:#FFFFFF;font-weight:700;font-size:15px;line-height:28px;text-align:center;">K</span>
        <span style="font-size:16px;font-weight:700;color:#161614;">Kinetik Kanban</span>
      </div>
      <h1 style="font-size:20px;line-height:1.3;margin:0 0 12px;color:#161614;">${heading}</h1>
      <p style="font-size:14px;line-height:1.6;margin:0 0 20px;color:#52514C;">${intro}</p>
      <div style="background:#F7F6F3;border:1px solid #E6E4DF;border-radius:12px;padding:18px;text-align:center;margin-bottom:20px;">
        <p style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#64635E;margin:0 0 6px;">Código de verificación</p>
        <p style="font-size:32px;font-weight:800;letter-spacing:0.22em;color:#0F766E;margin:0;font-variant-numeric:tabular-nums;">${params.code}</p>
      </div>
      <p style="font-size:12px;line-height:1.5;color:#64635E;margin:0 0 8px;">
        Este código es válido por <strong>15 minutos</strong> y solo puede utilizarse una vez.
      </p>
      <p style="font-size:12px;line-height:1.5;color:#7D7B75;margin:0;">
        Si tú no realizaste esta solicitud, puedes ignorar este mensaje con tranquilidad.
      </p>
    </div>
  </div>`;

  return { subject, text, html };
}

export async function sendVerificationCodeEmail(
  params: SendVerificationCodeParams
): Promise<MailSendResult> {
  const { subject, text, html } = buildEmailContent(params);

  // Priority 1: SMTP (Gmail App Password or any SMTP provider)
  if (env.SMTP_USER && env.SMTP_PASS) {
    const pass = env.SMTP_HOST.includes('gmail.com')
      ? env.SMTP_PASS.replace(/\s+/g, '')
      : env.SMTP_PASS;

    const transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass,
      },
    });

    const from = env.SMTP_FROM || `"Kinetik Kanban" <${env.SMTP_USER}>`;
    await transporter.sendMail({
      from,
      to: params.to,
      subject,
      text,
      html,
    });
    return { delivered: true };
  }

  // Priority 2: Resend HTTP API
  if (env.RESEND_API_KEY) {
    const from = env.SMTP_FROM || 'Kinetik Kanban <onboarding@resend.dev>';
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject,
        text,
        html,
      }),
    });
    if (!response.ok) {
      throw Errors.badRequest('No se pudo enviar el correo de verificación en este momento.');
    }
    return { delivered: true };
  }

  // Priority 3: Safe fallback — NEVER leak codes in production
  if (env.NODE_ENV === 'production') {
    throw Errors.badRequest(
      'El envío de correos aún no está configurado en el servidor (configura SMTP_USER y SMTP_PASS en Vercel).'
    );
  }

  console.info(`[Kinetik Dev Mailer] Código de verificación para ${params.to}: ${params.code}`);
  return { delivered: false, devCode: params.code };
}
