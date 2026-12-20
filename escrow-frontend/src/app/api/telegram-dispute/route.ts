import { NextResponse } from "next/server";
import { keccak256, toHex } from "viem";

const CONTRACT_ADDRESS =
  "0x1b718048000afd0e918086e68dc786b74f82d618".toLowerCase();

// Topic hash for EscrowDisputed(uint256)
const DISPUTE_TOPIC = keccak256(toHex("EscrowDisputed(uint256)")).toLowerCase();

export async function POST(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const secret = searchParams.get("secret");

    if (
      process.env.TELEGRAM_WEBHOOK_SECRET &&
      secret !== process.env.TELEGRAM_WEBHOOK_SECRET
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

    if (!BOT_TOKEN || !CHAT_ID) {
      return NextResponse.json(
        { error: "Missing Telegram env variables" },
        { status: 500 }
      );
    }

    // Alchemy Custom Webhook (GraphQL) logs
    const logs = body?.event?.data?.block?.logs ?? [];

    // If no logs at all (manual curl test ping), send test alert
    if (!Array.isArray(logs) || logs.length === 0) {
      await sendTelegram(
        BOT_TOKEN,
        CHAT_ID,
        "✅ *Test alert:* Telegram dispute webhook is connected."
      );
      return NextResponse.json({ ok: true, test: true });
    }

    let sentCount = 0;

    for (const log of logs) {
      const topics: string[] = log?.topics ?? [];
      const contract = (log?.account?.address ?? log?.address ?? "").toLowerCase();

      if (contract && contract !== CONTRACT_ADDRESS) continue;

      // Only alert on EscrowDisputed(uint256)
      if (topics.length === 0 || topics[0].toLowerCase() !== DISPUTE_TOPIC) {
        continue;
      }

      const txHash = log?.transaction?.hash ?? log?.transactionHash ?? "Unknown";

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
        `Review: https://payme.im/admin`;

      await sendTelegram(BOT_TOKEN, CHAT_ID, text);
      sentCount++;
    }

    return NextResponse.json({ ok: true, sent: sentCount });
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