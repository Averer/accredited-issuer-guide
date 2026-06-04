export type JsonObject = Record<string, unknown>;

export type JsonWebKey = Record<string, string | boolean | string[] | undefined>;

export interface IssuerKeyPairJwk {
  publicKeyJwk: JsonWebKey;
  privateKeyJwk: JsonWebKey;
}

export interface CreateRedbellyCredentialInput {
  issuerDid: string;
  issuerName?: string;
  issuerUrl?: string;
  subjectPublicAddress: string;
  subjectId?: string;
  credentialId?: string;
  issuanceDate?: string;
  expirationDate?: string;
  credentialStatusId?: string;
}

export interface RedbellyCredentialProof {
  type: "RedbellyEd25519Signature2026";
  created: string;
  proofPurpose: "assertionMethod";
  verificationMethod: string;
  proofValue: string;
}

export interface RedbellyCredential extends JsonObject {
  "@context": Array<string>;
  id: string;
  type: Array<string>;
  issuer: {
    id: string;
    name?: string;
    url?: string;
  };
  issuanceDate: string;
  expirationDate?: string;
  credentialSchema: {
    id: string;
    type: string;
  };
  credentialStatus: {
    id: string;
    type: string;
  };
  credentialSubject: {
    id: string;
    publicAddress: string;
  };
  proof?: RedbellyCredentialProof;
}
