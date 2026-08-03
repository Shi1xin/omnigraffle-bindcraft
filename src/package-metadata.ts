import { readFile } from "node:fs/promises";

export interface PackageMetadata {
  name: string;
  version: string;
}

export async function readPackageMetadata(): Promise<PackageMetadata> {
  const source = await readFile(new URL("../package.json", import.meta.url), "utf8");
  const parsed: unknown = JSON.parse(source);
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("name" in parsed) ||
    !("version" in parsed) ||
    typeof parsed.name !== "string" ||
    typeof parsed.version !== "string"
  ) {
    throw new Error("package.json must contain string name and version fields");
  }
  return { name: parsed.name, version: parsed.version };
}
