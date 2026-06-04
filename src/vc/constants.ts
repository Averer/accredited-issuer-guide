export const REDBELLY_CREDENTIAL_CONTEXT_URL =
  "https://raw.githubusercontent.com/redbellynetwork/did-schema/refs/heads/main/redbellyCredential/credential/v1.jsonld";

export const REDBELLY_CREDENTIAL_SCHEMA_URL =
  "https://raw.githubusercontent.com/redbellynetwork/did-schema/refs/heads/main/redbellyCredential/credential/RedbellyCredential-v1.json";

export const W3C_VERIFIABLE_CREDENTIAL_CONTEXT_URL =
  "https://www.w3.org/2018/credentials/v1";

export const REDBELLY_CREDENTIAL_SCHEMA = {
  $schema: "http://json-schema.org/draft-07/schema#",
  type: "object",
  required: [
    "@context",
    "id",
    "type",
    "issuanceDate",
    "credentialSubject",
    "credentialSchema",
    "credentialStatus",
    "issuer",
  ],
  properties: {
    "@context": {
      type: ["string", "array", "object"],
    },
    id: {
      type: "string",
    },
    type: {
      type: ["string", "array"],
      items: {
        type: "string",
      },
    },
    issuer: {
      type: ["string", "object"],
    },
    issuanceDate: {
      type: "string",
      format: "date-time",
    },
    expirationDate: {
      type: "string",
      format: "date-time",
    },
    credentialSchema: {
      type: "object",
      required: ["id", "type"],
      properties: {
        id: {
          type: "string",
          format: "uri",
        },
        type: {
          type: "string",
        },
      },
    },
    credentialStatus: {
      type: "object",
    },
    credentialSubject: {
      type: "object",
      required: ["id", "publicAddress"],
      properties: {
        id: {
          type: "string",
          format: "uuid",
          pattern:
            "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$",
        },
        publicAddress: {
          type: "string",
          pattern: "^0x[a-fA-F0-9]{40}$",
        },
      },
    },
  },
} as const;
