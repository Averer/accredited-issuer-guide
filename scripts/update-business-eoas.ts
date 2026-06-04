import "dotenv/config";

import { ethers } from "hardhat";

import businessIdentifierAbi from "../abi/BusinessIdentifier.json";
import { requireEnv } from "../src/config/env";
import { parseAddressList } from "../src/config/parse";

const SUPPORTED_ACTIONS = [
  "addAuthorisedRepresentatives",
  "removeAuthorisedRepresentatives",
  "addAuthorisedDelegates",
  "removeAuthorisedDelegates",
  "requestBusinessPermission",
  "removeBusinessPermission",
] as const;

type SupportedAction = (typeof SUPPORTED_ACTIONS)[number];

function assertSupportedAction(action: string): asserts action is SupportedAction {
  if (!SUPPORTED_ACTIONS.includes(action as SupportedAction)) {
    throw new Error(`Unsupported EOA_ACTION_TAKEN. Supported values: ${SUPPORTED_ACTIONS.join(", ")}`);
  }
}

async function main() {
  const businessIdentifierAddress = requireEnv("BUSINESS_IDENTIFIER_CONTRACT_ADDRESS");
  const action = requireEnv("EOA_ACTION_TAKEN");
  const addresses = parseAddressList(requireEnv("EOA_ADDRESSES"));
  assertSupportedAction(action);

  const businessIdentifier = await ethers.getContractAt(businessIdentifierAbi, businessIdentifierAddress);
  const batchLimit = Number(await businessIdentifier.batchLimit());

  for (let index = 0; index < addresses.length; index += batchLimit) {
    const batch = addresses.slice(index, index + batchLimit);

    switch (action) {
      case "addAuthorisedRepresentatives":
        await (await businessIdentifier.addAuthorisedRepresentative(batch)).wait();
        break;
      case "removeAuthorisedRepresentatives":
        await (await businessIdentifier.removeAuthorisedRepresentative(batch)).wait();
        break;
      case "addAuthorisedDelegates":
        await (await businessIdentifier.addAuthorisedDelegate(batch)).wait();
        break;
      case "removeAuthorisedDelegates":
        await (await businessIdentifier.removeAuthorisedDelegate(batch)).wait();
        break;
      case "requestBusinessPermission":
        for (const address of batch) {
          await (await businessIdentifier.requestBusinessPermissionForUser(address)).wait();
        }
        break;
      case "removeBusinessPermission":
        for (const address of batch) {
          await (await businessIdentifier.removeBusinessPermissionForUser(address)).wait();
        }
        break;
    }

    console.log(`Processed ${action} for batch: ${batch.join(", ")}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
