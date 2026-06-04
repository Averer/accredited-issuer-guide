import "dotenv/config";

import { readFile } from "node:fs/promises";

import { requireEnv } from "../src/config/env";
import { verifyRedbellyCredential } from "../src/vc/credential";
import { readJwk } from "../src/vc/keypair";
import { RedbellyCredential } from "../src/vc/types";

async function main() {
  const credential = JSON.parse(await readFile(requireEnv("VC_OUTPUT_PATH"), "utf8")) as RedbellyCredential;
  const publicKeyJwk = await readJwk(requireEnv("ISSUER_PUBLIC_KEY_JWK_PATH"));
  const isValid = verifyRedbellyCredential(credential, publicKeyJwk);

  console.table([
    {
      credentialId: credential.id,
      subjectPublicAddress: credential.credentialSubject.publicAddress,
      isValid,
    },
  ]);

  if (!isValid) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
