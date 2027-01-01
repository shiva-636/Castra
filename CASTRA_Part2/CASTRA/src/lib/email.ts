import nodemailer from "nodemailer";
import { prisma } from "./prisma";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export async function sendEmail(msg: EmailMessage): Promise<{ delivered: boolean; mode: "smtp" | "dev-outbox" }> {
  const smtpHost = process.env.SMTP_HOST;
  const from = process.env.SMTP_FROM || "CASTRA <noreply@castra.local>";

  if (smtpHost && process.env.SMTP_USER) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number(process.env.SMTP_PORT || "587"),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    await transporter.sendMail({
      from,
      to: msg.to,
      subject: msg.subject,
      html: msg.html,
      text: msg.text,
    });
    return { delivered: true, mode: "smtp" };
  }

  if (process.env.ENABLE_DEV_OUTBOX !== "false") {
    await prisma.devEmailOutbox.create({
      data: {
        toEmail: msg.to,
        subject: msg.subject,
        htmlBody: msg.html,
        textBody: msg.text,
      },
    });
  }
  return { delivered: true, mode: "dev-outbox" };
}

export function buildCastraEmailHtml(title: string, bodyParagraphs: string[], cta?: { label: string; url: string }) {
  const paragraphs = bodyParagraphs
    .map((p) => `<p style="margin:0 0 14px;color:#57534E;font-size:15px;line-height:1.6;">${p}</p>`)
    .join("");
  const button = cta
    ? `<div style="margin:24px 0;"><a href="${cta.url}" style="display:inline-block;background:#C96442;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:14px;padding:12px 24px;border-radius:10px;">${cta.label}</a></div>`
    : "";

  return `
  <div style="background:#FAF9F6;padding:36px 20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <div style="max-width:540px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E1D8;border-radius:16px;padding:32px;">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:24px;">
        <span style="display:inline-block;width:28px;height:28px;background:#C96442;border-radius:7px;color:#FFF;text-align:center;line-height:28px;font-weight:700;font-size:14px;">C</span>
        <span style="font-size:16px;font-weight:700;letter-spacing:0.08em;color:#1F1E1D;">CASTRA</span>
      </div>
      <h1 style="margin:0 0 16px;color:#1F1E1D;font-size:22px;font-family:Georgia,serif;font-weight:600;">${title}</h1>
      ${paragraphs}
      ${button}
      <hr style="border:none;border-top:1px solid #EFECE4;margin:28px 0 16px;" />
      <p style="margin:0;color:#78716C;font-size:12px;">CASTRA — Programming Learning &amp; Competitive Coding Platform</p>
    </div>
  </div>`;
}
