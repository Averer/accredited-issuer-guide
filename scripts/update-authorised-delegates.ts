import "dotenv/config";

import { ethers } from "hardhat";

import businessIdentifierAbi from "../abi/BusinessIdentifier.json";
import { requireEnv } from "../src/config/env";
import { parseAddressList } from "../src/config/parse";

type RoleAction = "add" | "remove";

function getRoleAction(): RoleAction {
  const action = requireEnv("ROLE_ACTION").toLowerCase();
  if (action !== "add" && action !== "remove") {
    throw new Error("ROLE_ACTION must be either 'add' or 'remove'");
  }

  return action;
}

async function main() {
  const businessIdentifierAddress = requireEnv("BUSINESS_IDENTIFIER_CONTRACT_ADDRESS");
  const delegateAddresses = parseAddressList(requireEnv("EOA_ADDRESSES"));
  const action = getRoleAction();
  const businessIdentifier = await ethers.getContractAt(businessIdentifierAbi, businessIdentifierAddress);
  const batchLimit = Number(await businessIdentifier.batchLimit());

  for (let index = 0; index < delegateAddresses.length; index += batchLimit) {
    const batch = delegateAddresses.slice(index, index + batchLimit);
    const tx =
      action === "add"
        ? await businessIdentifier.addAuthorisedDelegate(batch)
        : await businessIdentifier.removeAuthorisedDelegate(batch);

    await tx.wait();
    console.log(`${action === "add" ? "Added" : "Removed"} authorised delegates: ${batch.join(", ")}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
