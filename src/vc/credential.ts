import { randomUUID } from "node:crypto";

import Ajv from "ajv";
import addFormats from "ajv-formats";

import {
  REDBELLY_CREDENTIAL_CONTEXT_URL,
  REDBELLY_CREDENTIAL_SCHEMA,
  W3C_VERIFIABLE_CREDENTIAL_CONTEXT_URL,
} from "./constants";
import { canonicalize, withoutProof } from "./canonicalize";
import { privateKeyFromJwk, publicKeyFromJwk, signWithEd25519, verifyWithEd25519 } from "./keypair";
import { CreateRedbellyCredentialInput, JsonWebKey, RedbellyCredential } from "./types";

export function createRedbellyCredential(input: CreateRedbellyCredentialInput): RedbellyCredential {
  const subjectId = input.subjectId ?? randomUUID();
  const credentialId = input.credentialId ?? randomUUID();
  const validFrom = input.validFrom ?? new Date().toISOString();

  return {
    "@context": [W3C_VERIFIABLE_CREDENTIAL_CONTEXT_URL, REDBELLY_CREDENTIAL_CONTEXT_URL],
    id: credentialId,
    type: ["VerifiableCredential", "RedbellyCredential"],
    issuer: {
      id: input.issuerDid,
      ...(input.issuerName ? { name: input.issuerName } : {}),
      ...(input.issuerUrl ? { url: input.issuerUrl } : {}),
    },
    validFrom,
    credentialSubject: {
      id: subjectId,
      publicAddress: input.subjectPublicAddress,
    },
  };
}

export function validateRedbellyCredential(credential: RedbellyCredential): void {
  const ajv = new Ajv({ allErrors: true, allowUnionTypes: true });
  addFormats(ajv);

  const validate = ajv.compile(REDBELLY_CREDENTIAL_SCHEMA);
  const isValid = validate(credential);

  if (!isValid) {
    const errors = validate.errors?.map((error) => `${error.instancePath} ${error.message}`).join("; ");
    throw new Error(`Invalid Redbelly credential: ${errors}`);
  }
}

export function signRedbellyCredential(
  credential: RedbellyCredential,
  privateKeyJwk: JsonWebKey,
  verificationMethod: string
): RedbellyCredential {
  validateRedbellyCredential(credential);

  const payload = canonicalize(withoutProof(credential));
  const proofValue = signWithEd25519(privateKeyFromJwk(privateKeyJwk), payload);

  return {
    ...credential,
    proof: {
      type: "RedbellyEd25519Signature2026",
      created: new Date().toISOString(),
      proofPurpose: "assertionMethod",
      verificationMethod,
      proofValue,
    },
  };
}

export function verifyRedbellyCredential(credential: RedbellyCredential, publicKeyJwk: JsonWebKey): boolean {
  validateRedbellyCredential(credential);

  if (!credential.proof) {
    return false;
  }

  const payload = canonicalize(withoutProof(credential));

  return verifyWithEd25519(publicKeyFromJwk(publicKeyJwk), payload, credential.proof.proofValue);
}
