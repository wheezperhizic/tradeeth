import { NextResponse } from "next/server";

const CONTRACT_ADDRESS =
  "0x1b718048000afd0e918086e68dc786b74f82d618".toLowerCase();

export async function POST(req: Request) {
  try {
    // Simple secret check so random people can't spam your Telegram
    const { searchParams } = new URL(req.url);
    const secret = searchParams.get("secret");
    if (
      process.env.TELEGRAM_WEBHOOK_SECRET &&
      secret !== process.env.TELEGRAM_WEBHOOK_SECRET
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const activities = body?.event?.activity ?? [];

    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

    if (!BOT_TOKEN || !CHAT_ID) {
      return NextResponse.json(
        { error: "Missing Telegram env variables" },
        { status: 500 }
      );
    }

    // If Alchemy sends no activity (e.g. test ping), send a test message
    if (activities.length === 0) {
      await sendTelegram(
        BOT_TOKEN,
        CHAT_ID,
        "✅ *Test alert:* Telegram dispute webhook is connected."
      );
      return NextResponse.json({ ok: true, test: true });
    }

    for (const activity of activities) {
      const contract = (
        activity?.log?.address ??
        activity?.contractAddress ??
        ""
      ).toLowerCase();

      // Only alert for your Escrow contract
      if (contract && contract !== CONTRACT_ADDRESS) continue;

      const txHash = activity?.hash ?? activity?.log?.transactionHash ?? "Unknown";
      const topics: string[] = activity?.log?.topics ?? [];

      // EscrowDisputed(uint256 indexed escrowId) has escrowId in topics[1]
      let escrowId = "Unknown";
      if (topics[1]) {
        try {
          escrowId = BigInt(topics[1]).toString();
        } catch {
          escrowId = "Unknown";
        }
      }

      const text =
        `🚨 *Escrow Dispute Opened*\n` +
        `Escrow ID: *${escrowId}*\n` +
        `Tx: \`${txHash}\`\n` +
        `Contract: \`${contract}\``;

      await sendTelegram(BOT_TOKEN, CHAT_ID, text);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Telegram webhook error:", error);
    return NextResponse.json({ error: "Webhook failed" }, { status: 500 });
  }
}

async function sendTelegram(token: string, chatId: string, text: string) {
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "Markdown",
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Telegram API error: ${errText}`);
  }
}