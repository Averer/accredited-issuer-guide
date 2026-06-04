import "dotenv/config";
import "@nomicfoundation/hardhat-toolbox";

import { HardhatUserConfig } from "hardhat/config";

const privateKey = process.env.DEPLOYER_PRIVATE_KEY;

const accounts = privateKey ? [privateKey] : [];

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.22",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      viaIR: true,
    },
  },
  networks: {
    hardhat: {},
    redbellyTestnet: {
      url: process.env.REDBELLY_TESTNET_RPC_URL || "",
      accounts,
    },
    redbellyMainnet: {
      url: process.env.REDBELLY_MAINNET_RPC_URL || "",
      accounts,
    },
  },
};

export default config;
