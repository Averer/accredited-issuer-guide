import "dotenv/config";

import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import { optionalEnv, requireEnv } from "../src/config/env";
import { createRedbellyCredential, signRedbellyCredential } from "../src/vc/credential";
import { readJwk } from "../src/vc/keypair";

async function main() {
  const issuerDid = requireEnv("ISSUER_DID");
  const issuerName = optionalEnv("ISSUER_NAME");
  const issuerUrl = optionalEnv("ISSUER_URL");
  const subjectPublicAddress = requireEnv("VC_SUBJECT_PUBLIC_ADDRESS");
  const privateKeyJwk = await readJwk(requireEnv("ISSUER_PRIVATE_KEY_JWK_PATH"));
  const outputPath = requireEnv("VC_OUTPUT_PATH");

  const unsignedCredential = createRedbellyCredential({
    issuerDid,
    issuerName,
    issuerUrl,
    subjectPublicAddress,
  });

  const signedCredential = signRedbellyCredential(
    unsignedCredential,
    privateKeyJwk,
    `${issuerDid}#ed25519-key-1`
  );

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(signedCredential, null, 2)}\n`);

  console.table([
    {
      outputPath,
      credentialId: signedCredential.id,
      subjectPublicAddress,
      verificationMethod: signedCredential.proof?.verificationMethod,
    },
  ]);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
