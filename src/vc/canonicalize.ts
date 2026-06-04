import { JsonObject } from "./types";

export function canonicalize(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalize(item)).join(",")}]`;
  }

  const object = value as JsonObject;
  const properties = Object.keys(object)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonicalize(object[key])}`);

  return `{${properties.join(",")}}`;
}

export function withoutProof<T extends JsonObject>(credential: T): Omit<T, "proof"> {
  const { proof: _proof, ...unsignedCredential } = credential;

  return unsignedCredential;
}
