import "dotenv/config";

import { ethers } from "hardhat";

import { requireEnv } from "../src/config/env";
import { parseBoolean } from "../src/config/parse";

async function main() {
  const factoryAddress = requireEnv("BUSINESS_IDENTIFIER_FACTORY_ADDRESS");
  const allowedListAddress = requireEnv("SAMPLE_ALLOWED_LIST_ADDRESS");
  const businessWalletAddress = requireEnv("BUSINESS_PUBLIC_WALLET_ADDRESS");
  const isBeneficialOwner = parseBoolean(process.env.BUSINESS_IS_BENEFICIAL_OWNER);

  const businessIdentifierFactory = await ethers.getContractAt("BusinessIdentifierFactory", factoryAddress);
  const allowedList = await ethers.getContractAt("SampleAllowedList", allowedListAddress);

  const deployTx = await businessIdentifierFactory.deployContract(
    businessWalletAddress,
    requireEnv("BUSINESS_COMPANY_NAME"),
    requireEnv("BUSINESS_INCORPORATED_NAME"),
    requireEnv("BUSINESS_IDENTIFIER_TYPE"),
    requireEnv("BUSINESS_IDENTIFIER"),
    requireEnv("BUSINESS_ADDRESS"),
    isBeneficialOwner
  );
  await deployTx.wait();

  const businessIdentifierAddress = await businessIdentifierFactory.businessContracts(businessWalletAddress);

  const registerTx = await allowedList.registerBusiness(businessIdentifierAddress);
  await registerTx.wait();

  const businessIdentifier = await ethers.getContractAt("BusinessIdentifier", businessIdentifierAddress);
  const addRepresentativeTx = await businessIdentifier.addAuthorisedRepresentative([businessWalletAddress]);
  await addRepresentativeTx.wait();

  const permissionTx = await businessIdentifier.requestBusinessPermissionForUser(businessWalletAddress);
  await permissionTx.wait();

  console.table([
    {
      businessWalletAddress,
      businessIdentifierAddress,
      isBusinessRegistered: await allowedList.isBusinessIdentifierValid(businessIdentifierAddress),
      isBusinessWalletAllowed: await allowedList.isAllowed(businessWalletAddress),
    },
  ]);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
