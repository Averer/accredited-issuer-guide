import {
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  KeyObject,
  sign,
  verify,
} from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import { IssuerKeyPairJwk, JsonWebKey } from "./types";

export function generateIssuerEd25519KeyPair(): IssuerKeyPairJwk {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");

  return {
    publicKeyJwk: publicKey.export({ format: "jwk" }) as JsonWebKey,
    privateKeyJwk: privateKey.export({ format: "jwk" }) as JsonWebKey,
  };
}

export async function writeIssuerKeyPair(
  keyPair: IssuerKeyPairJwk,
  publicKeyPath: string,
  privateKeyPath: string
): Promise<void> {
  await mkdir(dirname(publicKeyPath), { recursive: true });
  await mkdir(dirname(privateKeyPath), { recursive: true });

  await writeFile(publicKeyPath, `${JSON.stringify(keyPair.publicKeyJwk, null, 2)}\n`);
  await writeFile(privateKeyPath, `${JSON.stringify(keyPair.privateKeyJwk, null, 2)}\n`, {
    mode: 0o600,
  });
}

export async function readJwk(path: string): Promise<JsonWebKey> {
  return JSON.parse(await readFile(path, "utf8")) as JsonWebKey;
}

export function privateKeyFromJwk(jwk: JsonWebKey): KeyObject {
  return createPrivateKey({ key: jwk, format: "jwk" });
}

export function publicKeyFromJwk(jwk: JsonWebKey): KeyObject {
  return createPublicKey({ key: jwk, format: "jwk" });
}

export function signWithEd25519(privateKey: KeyObject, payload: string): string {
  return sign(null, Buffer.from(payload), privateKey).toString("base64url");
}

export function verifyWithEd25519(publicKey: KeyObject, payload: string, proofValue: string): boolean {
  return verify(null, Buffer.from(payload), publicKey, Buffer.from(proofValue, "base64url"));
}
