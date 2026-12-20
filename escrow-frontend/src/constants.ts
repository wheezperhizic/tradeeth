// constants.ts
export const CONTRACT_ADDRESS = "0x1b718048000aFd0E918086e68DC786B74f82D618"; // REPLACE THIS AFTER DEPLOYING

// Supported Tokens
export const TOKENS = {
  NATIVE: {
    address: "0x0000000000000000000000000000000000000000", // 0x0 means Native ETH/MATIC
    symbol: "ETH",
    decimals: 18,
  },
  USDC: {
    address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", // Example Mainnet USDC
    symbol: "USDC",
    decimals: 6,
  },
  USDT: {
    address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", // Example Mainnet USDT
    symbol: "USDT",
    decimals: 6,
  }
};