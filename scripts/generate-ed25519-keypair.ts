import "dotenv/config";

import { generateIssuerEd25519KeyPair, writeIssuerKeyPair } from "../src/vc/keypair";
import { requireEnv } from "../src/config/env";

async function main() {
  const publicKeyPath = requireEnv("ISSUER_PUBLIC_KEY_JWK_PATH");
  const privateKeyPath = requireEnv("ISSUER_PRIVATE_KEY_JWK_PATH");
  const keyPair = generateIssuerEd25519KeyPair();

  await writeIssuerKeyPair(keyPair, publicKeyPath, privateKeyPath);

  console.table([
    {
      publicKeyPath,
      privateKeyPath,
      publicKeyKid: keyPair.publicKeyJwk.kid ?? "(not set)",
    },
  ]);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
