export const REDBELLY_CREDENTIAL_CONTEXT_URL =
  "https://raw.githubusercontent.com/redbellynetwork/did-schema/main/redbellyCredential/credential/v1.jsonld";

export const W3C_VERIFIABLE_CREDENTIAL_CONTEXT_URL =
  "https://www.w3.org/ns/credentials/v2";

export const REDBELLY_CREDENTIAL_SCHEMA = {
  $schema: "http://json-schema.org/draft-07/schema#",
  type: "object",
  required: [
    "@context",
    "id",
    "type",
    "validFrom",
    "credentialSubject",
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
    validFrom: {
      type: "string",
      format: "date-time",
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
