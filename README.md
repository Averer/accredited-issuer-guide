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
npm run deploy:allowed-list -- --network redbellyTestnet
npm run deploy:bif -- --network redbellyTestnet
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
- `issuanceDate`
- `credentialSubject`
- `credentialSchema`
- `credentialStatus`

The `credentialSubject` must include:

- `id`: UUID for the credential subject.
- `publicAddress`: the user's EVM public address in `0x...` format.

Example unsigned credential:

```json
{
  "@context": [
    "https://www.w3.org/2018/credentials/v1",
    "https://raw.githubusercontent.com/redbellynetwork/did-schema/refs/heads/main/redbellyCredential/credential/v1.jsonld"
  ],
  "id": "urn:uuid:00000000-0000-4000-8000-000000000000",
  "type": ["VerifiableCredential", "RedbellyCredential"],
  "issuer": {
    "id": "did:example:partner-issuer"
  },
  "issuanceDate": "2026-06-03T00:00:00.000Z",
  "expirationDate": "2027-06-03T00:00:00.000Z",
  "credentialSchema": {
    "id": "https://raw.githubusercontent.com/redbellynetwork/did-schema/refs/heads/main/redbellyCredential/credential/RedbellyCredential-v1.json",
    "type": "JsonSchemaValidator2018"
  },
  "credentialStatus": {
    "id": "https://issuer.example.com/status/00000000-0000-4000-8000-000000000000",
    "type": "RevocationList2020Status"
  },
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
  const credentialId = `urn:uuid:${randomUUID()}`;
  const now = new Date();
  const expiresAt = new Date(now);
  expiresAt.setFullYear(expiresAt.getFullYear() + 1);

  const credential = {
    "@context": [
      "https://www.w3.org/2018/credentials/v1",
      "https://raw.githubusercontent.com/redbellynetwork/did-schema/refs/heads/main/redbellyCredential/credential/v1.jsonld",
    ],
    id: credentialId,
    type: ["VerifiableCredential", "RedbellyCredential"],
    issuer: { id: params.issuerDid },
    issuanceDate: now.toISOString(),
    expirationDate: expiresAt.toISOString(),
    credentialSchema: {
      id: "https://raw.githubusercontent.com/redbellynetwork/did-schema/refs/heads/main/redbellyCredential/credential/RedbellyCredential-v1.json",
      type: "JsonSchemaValidator2018",
    },
    credentialStatus: {
      id: `https://issuer.example.com/status/${subjectId}`,
      type: "RevocationList2020Status",
    },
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

## Business ID and Permissioning Deployment

An accredited issuer may also need to deploy Business ID infrastructure so each onboarded business can permission its EOAs.

Contracts involved:

- `IPermissionExtender`: the interface that network permission checks call through `isAllowed(address)`.
- `SampleAllowedList`: a sample `IPermissionExtender` implementation for Business EOA permissioning.
- `BusinessIdentifierFactory`: factory used by the issuer to deploy Business Identifier contracts.
- `BusinessIdentifier`: the per-business contract that stores business metadata and manages authorised representatives/delegates.

References:

- Local `IPermissionExtender`: `contracts/interfaces/IPermissionExtender.sol`
- Local sample allowed list: `contracts/SampleAllowedList.sol`
- Local Business Identifier Factory: `contracts/BusinessIdentifierFactory.sol`
- Local Business Identifier: `contracts/BusinessIdentifier.sol`
- Redbelly reference `IPermissionExtender`: `rbn-core-upgradeable-sc/src/contracts/interfaces/IPermissionExtender.sol`
- Redbelly reference `AllowedList`: `rbn-product-sc/src/contracts/business/AllowedList.sol`
- Redbelly reference `BusinessIdentifierFactory`: `rbn-product-sc/src/contracts/business/BusinessIdentifierFactory.sol`
- Redbelly reference `BusinessIdentifier`: `rbn-product-sc/src/contracts/business/BusinessIdentifier.sol`

The `rbn-product-sc` repository is private, so this repository includes customer-facing sample contracts and scripts that compile without that private dependency. Partners can use `SampleAllowedList` as a starting point or implement their own permission extender, provided the deployed contract implements `IPermissionExtender.isAllowed(address)`. If the partner wants to use the provided `BusinessIdentifier` contract to request/remove EOA permission directly, the custom permission extender should also expose the same request/remove functions as `IBusinessPermissionExtender`.

### One-Time Issuer Setup

This should be a one-time setup per accredited issuer, unless the issuer needs separate infrastructure per network or per partner-specific deployment.

1. Deploy a `PermissionExtender` implementation.
   - This repository provides `SampleAllowedList`.
   - Redbelly's current internal reference implementation is `AllowedList`.
   - It implements `isAllowed(address)` and tracks which Business Identifier contract has permissioned an EOA.
2. Deploy a `BusinessIdentifierFactory`.
   - The sample factory is initialised with the accredited issuer address and the permission extender address.
   - If a partner-specific factory is required, deploy one factory per partner.
3. Confirm the accredited issuer address has `IDP_ROLE` in the Redbelly IDP Registry before using this flow on a Redbelly network.
4. Run `deploy-business-identifier.ts` for each business the issuer onboards.
   - `BusinessIdentifierFactory.deployContract` and `SampleAllowedList.registerBusiness` are restricted to the configured accredited issuer address.

### Per-Business Onboarding

For each business, the accredited issuer:

1. Collects business metadata:
   - Business wallet address.
   - Company name.
   - Incorporated name.
   - Identifier type.
   - Identifier value.
   - Business address.
   - Beneficial owner flag.
2. Calls `BusinessIdentifierFactory.deployContract(...)`.
3. Reads the deployed Business Identifier contract address from `businessContracts[businessWalletAddress]`.
4. Calls `SampleAllowedList.registerBusiness(businessIdentifierAddress)`.
5. Adds the business wallet as an authorised representative on the Business Identifier contract.
6. Requests business permission for the business wallet.
7. Shares the Business Identifier contract address with the business.

Example deployment flow:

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

const businessIdentifierAddress =
  await businessIdentifierFactory.businessContracts(businessWalletAddress);

await allowedList.registerBusiness(businessIdentifierAddress);

const businessIdentifier = await getBusinessIdentifierContract(
  signer,
  businessIdentifierAddress
);

await businessIdentifier.addAuthorisedRepresentative([businessWalletAddress]);
await businessIdentifier.requestBusinessPermissionForUser(businessWalletAddress);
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

## Customer-Facing Repository Contents

This repository contains:

- This onboarding guide.
- A runnable VC issuer package.
- Example Ed25519 key generation and signing scripts.
- Credential schema validation.
- Deployment scripts for Permission Extender / AllowedList, Business Identifier Factory, and Business Identifier onboarding.
- Customer-safe contract samples needed to compile the deployment flow.
- Environment variable templates.
- Verification scripts.

Repository structure:

```text
.
├── .env.example
├── hardhat.config.ts
├── package.json
├── README.md
├── contracts/
│   ├── BusinessIdentifierFactory.sol
│   ├── BusinessIdentifier.sol
│   ├── SampleAllowedList.sol
│   └── interfaces/
│       ├── IBusinessPermissionExtender.sol
│       └── IPermissionExtender.sol
├── scripts/
│   ├── generate-ed25519-keypair.ts
│   ├── issue-network-access-vc.ts
│   ├── verify-network-access-vc.ts
│   ├── deploy-sample-allowed-list.ts
│   ├── deploy-business-identifier-factory.ts
│   ├── deploy-business-identifier.ts
│   └── update-business-eoas.ts
└── src/
    ├── config/
    └── vc/
```

## Open Questions

- Should each accredited issuer deploy a partner-specific Business Identifier Factory, or should some partners use a shared factory?
- Which exact proof type string should be standardised for the Ed25519 public key stored in the IDP Registry?
- Which VC proof suite should be mandated for partners: `Ed25519Signature2020`, `DataIntegrityProof` with Ed25519, or another suite?
- What should the canonical credential status mechanism be for revocation/suspension?
- Which network environments should the first public repo support: testnet only, mainnet only, or both?
- Which `rbn-product-sc` contracts can be published as-is, and which need customer-safe wrappers or licensing review?

## Risks and Lead Time

- Registration lead time depends on governance approval and Safe signer availability.
- If `onlyRedbelly` becomes `onlyGlobal`, onboarding may take longer because additional governors may need to sign.
- Issuer private key custody is critical. If the Ed25519 private key is compromised, the partner must rotate keys and update the IDP Registry proofs.
- The private `rbn-product-sc` contracts should not be referenced as a dependency for external partners unless access is granted. Customer-facing code should live in this repository.
