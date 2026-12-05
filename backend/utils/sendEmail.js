import nodemailer from 'nodemailer';
import { ENV_VAR } from '../config/envVars.js';

// Without SMTP settings (local dev), the email is printed to the console instead of sent.
export const sendEmail = async ({ to, subject, text, html }) => {
    if (!ENV_VAR.SMTP_HOST) {
        console.log(`[email] To: ${to}\nSubject: ${subject}\n\n${text}`);
        return;
    }

    const transporter = nodemailer.createTransport({
        host: ENV_VAR.SMTP_HOST,
        port: Number(ENV_VAR.SMTP_PORT),
        secure: Number(ENV_VAR.SMTP_PORT) === 465,
        auth: { user: ENV_VAR.SMTP_USER, pass: ENV_VAR.SMTP_PASS },
    });

    await transporter.sendMail({ from: ENV_VAR.EMAIL_FROM, to, subject, text, html });
};
