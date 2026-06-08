import "dotenv/config";

import { Contract } from "ethers";
import { ethers } from "hardhat";

import allowedListAbi from "../abi/AllowedList.json";
import businessIdentifierAbi from "../abi/BusinessIdentifier.json";
import businessIdentifierFactoryAbi from "../abi/BusinessIdentifierFactory.json";
import { requireEnv } from "../src/config/env";
import { parseBoolean } from "../src/config/parse";

async function getAllowedListAddress(businessIdentifierFactory: Contract): Promise<string> {
  return businessIdentifierFactory.getAllowedBusinessAddress();
}

async function main() {
  const factoryAddress = requireEnv("BUSINESS_IDENTIFIER_FACTORY_ADDRESS");
  const businessWalletAddress = requireEnv("BUSINESS_PUBLIC_WALLET_ADDRESS");
  const businessAddress = requireEnv("BUSINESS_ADDRESS");
  const isBeneficialOwner = parseBoolean(process.env.BUSINESS_IS_BENEFICIAL_OWNER);

  const businessIdentifierFactory = await ethers.getContractAt(businessIdentifierFactoryAbi, factoryAddress);
  const allowedListAddress = await getAllowedListAddress(businessIdentifierFactory);
  const allowedList = await ethers.getContractAt(allowedListAbi, allowedListAddress);

  const deployTx = await businessIdentifierFactory.deployContract(
    businessWalletAddress,
    requireEnv("BUSINESS_COMPANY_NAME"),
    requireEnv("BUSINESS_INCORPORATED_NAME"),
    requireEnv("BUSINESS_IDENTIFIER_TYPE"),
    requireEnv("BUSINESS_IDENTIFIER"),
    businessAddress,
    isBeneficialOwner
  );
  await deployTx.wait();

  const businessIdentifierAddress = await businessIdentifierFactory.businessContracts(businessWalletAddress);

  const registerTx = await allowedList.registerBusiness(businessIdentifierAddress);
  await registerTx.wait();

  const businessIdentifier = await ethers.getContractAt(businessIdentifierAbi, businessIdentifierAddress);
  const initialAuthorisedRepresentatives = Array.from(new Set([businessWalletAddress, businessAddress]));
  const addRepresentativeTx = await businessIdentifier.addAuthorisedRepresentative(initialAuthorisedRepresentatives);
  await addRepresentativeTx.wait();

  const permissionTx = await businessIdentifier.requestBusinessPermissionForUser(businessWalletAddress);
  await permissionTx.wait();

  console.table([
    {
      businessWalletAddress,
      businessIdentifierFactoryAddress: factoryAddress,
      allowedListAddress,
      businessIdentifierAddress,
      initialAuthorisedRepresentatives: initialAuthorisedRepresentatives.join(", "),
      isBusinessRegistered: await allowedList.isBusinessIdentifierValid(businessIdentifierAddress),
      isBusinessWalletAllowed: await allowedList.isAllowed(businessWalletAddress),
    },
  ]);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
