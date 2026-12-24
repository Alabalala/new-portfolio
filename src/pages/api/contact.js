import { contactSchema } from "../../schemas/contactSchema";

export const prerender = false;

const json = (body, status) => new Response(JSON.stringify(body), { status });

export const POST = async ({ request }) => {
  try {
    const data = await request.json();

    const parsed = contactSchema.safeParse(data);
    if (!parsed.success) {
      return json({ success: false, error: "Invalid form data." }, 400);
    }
    const { name, email, message } = parsed.data;

    const turnstileToken = data["cf-turnstile-response"];
    const SECRET_KEY = import.meta.env.TURNSTILE_SECRET_KEY;

    if (!SECRET_KEY) {
      console.error("TURNSTILE_SECRET_KEY is not set");
      return json({ success: false, error: "Server error." }, 500);
    }

    if (!turnstileToken) {
      return json({ success: false, error: "Security validation token missing." }, 400);
    }

    const verificationResponse = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret: SECRET_KEY, response: turnstileToken }),
      },
    );
    const verificationResult = await verificationResponse.json();

    if (!verificationResult.success) {
      return json({ success: false }, 403);
    }

    const BOT_TOKEN = import.meta.env.TELEGRAM_BOT_TOKEN;
    const CHAT_ID = import.meta.env.TELEGRAM_CHAT_ID;

    const text = `New message from portfolio! 👏\n\n👤 Name: ${name}\n✉️ Email: ${email}\n💬 Message: ${message}`;

    const telegramResponse = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: CHAT_ID, text }),
    });

    if (!telegramResponse.ok) {
      console.error("TELEGRAM REJECTED IT:", await telegramResponse.text());
      throw new Error("Telegram API failed");
    }

    return json({ success: true }, 200);
  } catch (error) {
    console.error("Contact API error:", error);
    return json({ success: false, error: "Server error." }, 500);
  }
};
