import "dotenv/config";

import { ethers } from "hardhat";

import { optionalEnv } from "../src/config/env";

async function main() {
  const [deployer] = await ethers.getSigners();
  const accreditedIssuer = optionalEnv("ACCREDITED_ISSUER_ADDRESS") ?? deployer.address;
  const SampleAllowedList = await ethers.getContractFactory("SampleAllowedList");
  const sampleAllowedList = await SampleAllowedList.deploy(accreditedIssuer);

  await sampleAllowedList.waitForDeployment();

  console.table([
    {
      deployer: deployer.address,
      accreditedIssuer,
      sampleAllowedListAddress: await sampleAllowedList.getAddress(),
    },
  ]);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
