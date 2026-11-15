/*
 * Contact form handler (Vercel serverless function).
 *
 * Sends website enquiries to the Katalys Microsoft 365 mailbox via the
 * Microsoft Graph API, using an Entra ID app registration (client credentials).
 *
 * Required environment variables (Vercel → Project → Settings → Environment Variables):
 *   MS_TENANT_ID      Directory (tenant) ID of the Microsoft 365 organisation
 *   MS_CLIENT_ID      Application (client) ID of the app registration
 *   MS_CLIENT_SECRET  Client secret value of the app registration
 * Optional:
 *   CONTACT_MAILBOX   Mailbox the email is sent from (default: info@katalysag.com)
 *   CONTACT_TO        Mailbox that receives enquiries (default: info@katalysag.com)
 */

const DEFAULT_MAILBOX = "info@katalysag.com";

const LIMITS = { name: 100, email: 254, subject: 200, message: 5000 };
const EMAIL_PATTERN = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;

const OK_MESSAGE = "Thank you for reaching out. We will get back to you soon.";
const ERROR_MESSAGE = "Sorry, your message could not be sent right now. Please try again later or email us at info@katalysag.com.";

function respond(res, status, type, message) {
  res.status(status).json({ type, message });
}

function clean(value, max) {
  return String(value == null ? "" : value).trim().slice(0, max);
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseBody(body) {
  if (!body) return {};
  if (typeof body === "object") return body;
  return Object.fromEntries(new URLSearchParams(String(body)));
}

async function getAccessToken() {
  const response = await fetch(
    `https://login.microsoftonline.com/${process.env.MS_TENANT_ID}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.MS_CLIENT_ID,
        client_secret: process.env.MS_CLIENT_SECRET,
        scope: "https://graph.microsoft.com/.default",
        grant_type: "client_credentials",
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Token request failed (${response.status}): ${await response.text()}`);
  }

  return (await response.json()).access_token;
}

async function sendMail({ name, email, subject, message }) {
  const mailbox = process.env.CONTACT_MAILBOX || DEFAULT_MAILBOX;
  const recipient = process.env.CONTACT_TO || DEFAULT_MAILBOX;
  const token = await getAccessToken();

  const rows = [
    ["Name", name],
    ["Email", email],
    ["Subject", subject || "—"],
  ]
    .map(([label, value]) =>
      `<tr><td style="padding:6px 16px 6px 0;color:#3d4042;"><strong>${label}</strong></td><td style="padding:6px 0;">${escapeHtml(value)}</td></tr>`
    )
    .join("");

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#152b45;">
      <h2 style="margin:0 0 16px;">New website enquiry</h2>
      <table style="border-collapse:collapse;margin-bottom:16px;">${rows}</table>
      <p style="margin:0 0 6px;"><strong>Message</strong></p>
      <p style="margin:0;white-space:pre-wrap;line-height:1.6;">${escapeHtml(message)}</p>
      <hr style="margin:24px 0;border:0;border-top:1px solid #e3e7ec;">
      <p style="margin:0;font-size:13px;color:#3d4042;">Sent from the contact form on katalysag.com. Reply to this email to respond to ${escapeHtml(name)}.</p>
    </div>`;

  const response = await fetch(
    `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(mailbox)}/sendMail`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: {
          subject: `Website enquiry: ${subject || `Message from ${name}`}`,
          body: { contentType: "HTML", content: html },
          toRecipients: [{ emailAddress: { address: recipient } }],
          replyTo: [{ emailAddress: { address: email, name } }],
        },
        saveToSentItems: false,
      }),
    }
  );

  if (response.status !== 202) {
    throw new Error(`sendMail failed (${response.status}): ${await response.text()}`);
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return respond(res, 405, "danger", "Method not allowed.");
  }

  const body = parseBody(req.body);

  // Honeypot: real visitors never see or fill this field
  if (clean(body.website, 200)) {
    return respond(res, 200, "success", OK_MESSAGE);
  }

  const fields = {
    name: clean(body.name, LIMITS.name).replace(/[\r\n]+/g, " "),
    email: clean(body.email, LIMITS.email),
    subject: clean(body.subject, LIMITS.subject).replace(/[\r\n]+/g, " "),
    message: clean(body.message, LIMITS.message),
  };

  if (!fields.name || !fields.message) {
    return respond(res, 400, "danger", "Please fill in your name and message.");
  }

  if (!EMAIL_PATTERN.test(fields.email)) {
    return respond(res, 400, "danger", "Please enter a valid email address.");
  }

  if (!process.env.MS_TENANT_ID || !process.env.MS_CLIENT_ID || !process.env.MS_CLIENT_SECRET) {
    console.error("Contact form is not configured: missing MS_TENANT_ID, MS_CLIENT_ID or MS_CLIENT_SECRET.");
    return respond(res, 500, "danger", ERROR_MESSAGE);
  }

  try {
    await sendMail(fields);
    return respond(res, 200, "success", OK_MESSAGE);
  } catch (error) {
    console.error("Contact form error:", error);
    return respond(res, 500, "danger", ERROR_MESSAGE);
  }
};
