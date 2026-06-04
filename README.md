# Accredited Issuer Guide

This guide describes how an external partner becomes an accredited issuer on Redbelly Network, how the partner issues Network Access Verifiable Credentials (VCs), and which contracts are required to support Business ID and Business EOA permissioning.

## Scope

This guide covers:

- Registration as an accredited issuer in the Redbelly IDP Registry.
- Creating and signing Network Access VCs using the Redbelly Credential schema.
- Deploying Business ID infrastructure for businesses that the issuer onboards.
- Permissioning Business EOAs through a permission extender contract.

## Prerequisites

Before onboarding, the partner should have:

- An issuer DID.
- An issuer public EOA address that will be registered against the issuer DID.
- An issuer service URL.
- An Ed25519 key pair used to sign Network Access VCs.
- Access to the target Redbelly network RPC endpoint.
- Business onboarding metadata, if the issuer will deploy Business ID contracts.
- Agreement from Redbelly governance that the partner should be accredited as an issuer.

## Local Setup

Install dependencies and create a local environment file:

```bash
npm install
cp .env.example .env
```

Then fill in `.env` with the issuer metadata, RPC URLs, deployer private key, and business onboarding inputs required for the scripts you want to run.

Useful commands:

```bash
npm run vc:generate-key
npm run vc:issue
npm run vc:verify
npm run build
npm run business:deploy -- --network redbellyTestnet
npm run business:update-eoas -- --network redbellyTestnet
```

## Becoming an Accredited Issuer

Accredited issuers are registered in the Redbelly IDP Registry by calling `IDPRegistryUpgradeableV2.register`.

Reference:

- `IDPRegistryUpgradeableV2.register`: https://github.com/redbellynetwork/rbn-core-upgradeable-sc/blob/dev/src/contracts/IDPRegistryUpgradeableV2.sol#L91

The registration call accepts an `IDPInformationIO` payload with the issuer's name, DID, URL, public address, and supported proof public keys. The function grants the `IDP_ROLE` to the registered issuer public address once registration succeeds.

Example registration payload shape:

```ts
const idpData = {
  name: "Partner Issuer Name",
  issuerDid: "did:example:partner-issuer",
  url: "https://issuer.example.com",
  publicAddress: "0xIssuerPublicAddress",
  proofs: [
    {
      proofType: "Ed25519Signature2020",
      publicKey: "base58-or-multibase-encoded-public-key",
    },
  ],
};
```

Current governance flow:

- `register` currently has the `onlyRedbelly` modifier.
- Because of this, the partner cannot directly self-register on-chain.
- Redbelly's EG group signs and executes the registration transaction through the Redbelly Safe wallet.
- The partner must provide the registration payload to Redbelly for review and Safe execution.

Future decentralised governance flow:

- `onlyRedbelly` may change to `onlyGlobal` as part of decentralisation.
- If this changes, the registration transaction will require Safe Global / broader governor approval rather than only the Redbelly EG group.
- This may increase lead time because more governors may need to review and sign the transaction.

Suggested onboarding checklist:

1. Partner generates the issuer Ed25519 key pair.
2. Partner provides issuer metadata: issuer name, issuer DID, issuer service URL, issuer public EOA, proof type, and proof public key.
3. Redbelly validates the metadata and confirms the partner should be accredited.
4. Redbelly EG group prepares the `register(idpData)` transaction in Safe.
5. Required Safe signers approve and execute the transaction.
6. Redbelly shares the resulting issuer UID and transaction hash with the partner.
7. Partner verifies that their issuer public address has the IDP role before issuing credentials or deploying Business ID contracts.

## Issuing Network Access VCs

After registration, the accredited issuer can issue Network Access VCs for users. At a high level, the issuer creates a VC for a user's public address and signs it with the issuer's Ed25519 private key.

Credential schema reference:

- Redbelly Credential JSON Schema: https://github.com/redbellynetwork/did-schema/blob/main/redbellyCredential/credential/RedbellyCredential-v1.json
- Raw schema URL: https://raw.githubusercontent.com/redbellynetwork/did-schema/main/redbellyCredential/credential/RedbellyCredential-v1.json

The schema requires:

- `@context`
- `id`
- `type`
- `issuer`
- `validFrom`
- `credentialSubject`

The `credentialSubject` must include:

- `id`: UUID for the credential subject.
- `publicAddress`: the user's EVM public address in `0x...` format.

Example unsigned credential:

```json
{
  "@context": [
    "https://www.w3.org/ns/credentials/v2",
    "https://raw.githubusercontent.com/redbellynetwork/did-schema/main/redbellyCredential/credential/v1.jsonld"
  ],
  "id": "00000000-0000-4000-8000-000000000000",
  "type": ["VerifiableCredential", "RedbellyCredential"],
  "issuer": {
    "id": "did:example:partner-issuer"
  },
  "validFrom": "2026-06-03T00:00:00.000Z",
  "credentialSubject": {
    "id": "00000000-0000-4000-8000-000000000000",
    "publicAddress": "0x0000000000000000000000000000000000000000"
  }
}
```

Example TypeScript outline for key generation and signing:

```ts
import { randomUUID } from "node:crypto";
import { Ed25519VerificationKey2020 } from "@digitalbazaar/ed25519-verification-key-2020";
import { Ed25519Signature2020 } from "@digitalbazaar/ed25519-signature-2020";
import vc from "@digitalbazaar/vc";

async function createIssuerKeyPair() {
  return Ed25519VerificationKey2020.generate({
    controller: "did:example:partner-issuer",
  });
}

async function issueNetworkAccessCredential(params: {
  issuerDid: string;
  userPublicAddress: string;
  keyPair: Ed25519VerificationKey2020;
}) {
  const subjectId = randomUUID();
  const credentialId = randomUUID();
  const now = new Date();

  const credential = {
    "@context": [
      "https://www.w3.org/ns/credentials/v2",
      "https://raw.githubusercontent.com/redbellynetwork/did-schema/main/redbellyCredential/credential/v1.jsonld",
    ],
    id: credentialId,
    type: ["VerifiableCredential", "RedbellyCredential"],
    issuer: { id: params.issuerDid },
    validFrom: now.toISOString(),
    credentialSubject: {
      id: subjectId,
      publicAddress: params.userPublicAddress,
    },
  };

  return vc.issue({
    credential,
    suite: new Ed25519Signature2020({ key: params.keyPair }),
    documentLoader: customDocumentLoader,
  });
}
```

This repository includes a complete runnable sample under `src/vc` and `scripts`:

- Key generation.
- Local issuer private key output as a JWK file. Store this securely and do not commit it.
- JSON schema validation.
- VC signing.
- Example verification.

The sample proof uses Node's built-in Ed25519 implementation and signs a deterministic JSON representation of the credential. If partners need a specific W3C Linked Data proof suite, replace the signing implementation in `src/vc/credential.ts` with the mandated suite while keeping the Redbelly credential schema validation.

## Business Onboarding

After Step 1 is complete and the issuer has an IDP Registry entry, the issuer can onboard businesses by using Redbelly's already deployed Business Identifier Factory contract. The issuer does not need to deploy a new factory, allowed list, or permission extender.

The Business Identifier Factory is the Redbelly contract that creates a Business Identifier contract for each onboarded business. The `deployContract(...)` function can be called by registered IDPs only. Because Step 1 registers the issuer in the IDP Registry, the issuer's registered EOA can call this function.

Existing Redbelly Business Identifier Factory addresses:

- Testnet: `0x469b6C70c4a005B13C286832C240e3559681C471`
- Mainnet: `0x19Bbc7C8b92949D8c242f7bcf8d87c3C057a2244`

ABIs are provided in this repository:

- `abi/BusinessIdentifierFactory.json`
- `abi/BusinessIdentifier.json`

### Deploying A Business Identifier

For each business, collect:

- Business wallet address.
- Company name.
- Incorporated name.
- Identifier type.
- Identifier value.
- Business address.
- Beneficial owner flag.

Set `BUSINESS_IDENTIFIER_FACTORY_ADDRESS` to the network-specific address above and run:

```bash
npm run business:deploy -- --network redbellyTestnet
```

The script:

- Calls `BusinessIdentifierFactory.deployContract(...)`.
- Reads the new Business Identifier address from `businessContracts[businessWalletAddress]`.
- Registers the Business Identifier in Redbelly's existing allowed list.
- Adds the business wallet as an authorised representative.
- Requests business permission for the business wallet.

The transaction signer must be the issuer EOA registered in Step 1. If a different signer is used, the factory call will fail because the signer is not a registered IDP.

Example factory call:

```ts
const tx = await businessIdentifierFactory.deployContract(
  businessWalletAddress,
  companyName,
  incorporatedName,
  identifierType,
  identifier,
  businessAddress,
  isBeneficialOwner
);
await tx.wait();
```

### Permissioning Business EOAs

Once the Business Identifier contract is deployed and registered, the business can manage its EOAs.

Business Identifier roles:

- `DEFAULT_ADMIN_ROLE`: initial issuer/admin account configured during deployment.
- `AUTHORISED_REPRESENTATIVE_ROLE`: business representatives who can manage representatives, delegates, smart contracts, and EOA permissions.
- `AUTHORISED_DELEGATE_ROLE`: delegates who can perform limited business operations.

EOA permissioning flow:

1. Add authorised representatives or delegates on the Business Identifier contract.
2. Call `requestBusinessPermissionForUser(address)` through the Business Identifier contract for each Business EOA that should be allowed.
3. The permission extender records the EOA as associated with the registered Business Identifier contract.
4. Network permissioning checks call `isAllowed(address)` on the permission extender.
5. To remove access, call the corresponding remove function from the Business Identifier contract.

Example environment-driven operations to include in the public repo:

```bash
BUSINESS_IDENTIFIER_CONTRACT_ADDRESS=0x...
EOA_ACTION_TAKEN=addAuthorisedRepresentatives
EOA_ADDRESSES=0xAddress1,0xAddress2
```

Supported actions should include:

- `addAuthorisedRepresentatives`
- `removeAuthorisedRepresentatives`
- `addAuthorisedDelegates`
- `removeAuthorisedDelegates`
- `requestBusinessPermission`
- `removeBusinessPermission`

## Customer-Facing Repository Contents

This repository contains:

- This onboarding guide.
- A runnable VC issuer package.
- Example Ed25519 key generation and signing scripts.
- Credential schema validation.
- ABI files for the deployed Redbelly Business Identifier Factory and Business Identifier contracts.
- Scripts for onboarding businesses through the deployed Redbelly Business Identifier Factory.
- Environment variable templates.
- Verification scripts.

Repository structure:

```text
.
├── .env.example
├── hardhat.config.ts
├── package.json
├── README.md
├── abi/
│   ├── AllowedList.json
│   ├── BusinessIdentifierFactory.json
│   └── BusinessIdentifier.json
├── scripts/
│   ├── generate-ed25519-keypair.ts
│   ├── issue-network-access-vc.ts
│   ├── verify-network-access-vc.ts
│   ├── deploy-business-identifier.ts
│   └── update-business-eoas.ts
└── src/
    ├── config/
    └── vc/
```

## Risks and Lead Time

- Registration lead time depends on governance approval and Safe signer availability.
- If `onlyRedbelly` becomes `onlyGlobal`, onboarding may take longer because additional governors may need to sign.
- Issuer private key custody is critical. If the Ed25519 private key is compromised, the partner must rotate keys and update the IDP Registry proofs.
