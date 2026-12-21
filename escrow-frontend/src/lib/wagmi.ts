import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { http, createStorage } from "wagmi";
import { mainnet } from "wagmi/chains"; // <-- We use Sepolia now, not Anvil

// Fetch the project ID from environment variables.
const walletConnectProjectId =
  process.env.NEXT_PUBLIC_WC_PROJECT_ID || "b1fad54365121aeb4cb8ea89539026df"; // Keep your existing ID here

if (!process.env.NEXT_PUBLIC_WC_PROJECT_ID) {
  console.warn(
    "Wagmi Warning: NEXT_PUBLIC_WC_PROJECT_ID is not configured in environment variables."
  );
}

export const config = getDefaultConfig({
  appName: "PayMe",
  appDescription: "Ethereum Escrow Service",
  appUrl: "https://payme.im",
  appIcon: "https://payme.im/payme.png", // use your actual hosted icon URL
  projectId: walletConnectProjectId,
  
  walletConnectParameters: {
    metadata: {
      name: "PayMe",
      description: "Ethereum Escrow Service",
      url: "https://payme.im",
      icons: ["https://payme.im/payme.png"],
      redirect: {
        native: "payme://",
        universal: "https://payme.im",
      },
    },
  },
  // 1. Tell Wagmi to use the Sepolia testnet
  chains: [mainnet], 
  
  transports: {
    // 2. Give it the Alchemy URL to talk to the Sepolia network
    [mainnet.id]: http("https://eth-mainnet.g.alchemy.com/v2/alch_77EKPpHUyfFlSmXmlTVyO"), 
  },
  
  storage: createStorage({
    storage: typeof window !== "undefined" ? window.localStorage : undefined,
  }),
  ssr: true,
});