import "dotenv/config";

import { ethers } from "hardhat";

import { optionalEnv, requireEnv } from "../src/config/env";

async function main() {
  const [deployer] = await ethers.getSigners();
  const accreditedIssuer = optionalEnv("ACCREDITED_ISSUER_ADDRESS") ?? deployer.address;
  const permissionExtender = requireEnv("SAMPLE_ALLOWED_LIST_ADDRESS");
  const BusinessIdentifierFactory = await ethers.getContractFactory("BusinessIdentifierFactory");
  const businessIdentifierFactory = await BusinessIdentifierFactory.deploy(accreditedIssuer, permissionExtender);

  await businessIdentifierFactory.waitForDeployment();

  console.table([
    {
      deployer: deployer.address,
      accreditedIssuer,
      permissionExtender,
      businessIdentifierFactoryAddress: await businessIdentifierFactory.getAddress(),
    },
  ]);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
