#!/usr/bin/env node

import { execFile } from "node:child_process";
import { access, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { parse } from "yaml";
import { readPackageMetadata } from "./package-metadata.js";

const execFileAsync = promisify(execFile);
const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const expectedReferences = [
  "academic-style.md",
  "arrow-and-vector-diagnostics.md",
  "reference-layout-calibration.md",
  "verification.md",
  "workflow-model.md",
] as const;

interface SkillMetadata {
  name: string;
  description: string;
}

export function parseSkillMetadata(source: string): SkillMetadata {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) throw new Error("SKILL.md has no valid YAML frontmatter block");

  const fields: unknown = parse(match[1]);
  if (typeof fields !== "object" || fields === null) {
    throw new Error("SKILL.md frontmatter must be a YAML mapping");
  }
  const name = "name" in fields ? fields.name : undefined;
  const description = "description" in fields ? fields.description : undefined;
  if (!name || !description) {
    throw new Error("SKILL.md frontmatter requires non-empty name and description fields");
  }
  if (typeof name !== "string" || typeof description !== "string") {
    throw new Error("SKILL.md name and description must be strings");
  }
  if (!/^[a-z0-9-]+$/.test(name)) {
    throw new Error(`SKILL.md name is invalid: ${name}`);
  }
  return { name, description };
}

function skillDirectories(args: string[]): string[] {
  const directories: string[] = [];
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] !== "--skill-dir") throw new Error(`Unknown option: ${args[index]}`);
    const value = args[index + 1];
    if (!value) throw new Error("--skill-dir requires a path");
    directories.push(resolve(value));
    index += 1;
  }
  return directories.length > 0
    ? directories
    : [resolve(packageRoot, ".agents/skills/omnigraffle-workflow")];
}

async function checkSkill(skillDirectory: string): Promise<void> {
  const skillPath = resolve(skillDirectory, "SKILL.md");
  const metadata = parseSkillMetadata(await readFile(skillPath, "utf8"));
  if (metadata.name !== "omnigraffle-workflow") {
    throw new Error(`${skillPath} declares unexpected skill name ${metadata.name}`);
  }

  for (const reference of expectedReferences) {
    const referencePath = resolve(skillDirectory, "references", reference);
    await access(referencePath);
    const contents = await readFile(referencePath, "utf8");
    if (contents.trim().length === 0) throw new Error(`${referencePath} is empty`);
  }
  console.log(`[ok] Skill parsed and five references are accessible: ${skillDirectory}`);
}

async function checkCli(): Promise<void> {
  const cliPath = resolve(packageRoot, "dist/workflow/cli.js");
  const { stdout } = await execFileAsync(process.execPath, [cliPath, "--help"]);
  if (!stdout.startsWith("Usage:")) throw new Error("CLI --help returned unexpected output");
  console.log("[ok] CLI --help completed");
}

async function checkMcp(): Promise<void> {
  const metadata = await readPackageMetadata();
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [resolve(packageRoot, "dist/index.js")],
    stderr: "pipe",
  });
  const client = new Client({ name: "omnigraffle-self-check", version: metadata.version });
  try {
    await client.connect(transport);
    await client.ping();
    const server = client.getServerVersion();
    if (server?.name !== metadata.name || server.version !== metadata.version) {
      throw new Error(
        `MCP identity ${server?.name ?? "<missing>"}@${server?.version ?? "<missing>"} ` +
          `does not match package ${metadata.name}@${metadata.version}`,
      );
    }
    console.log(`[ok] MCP initialize and ping completed: ${server.name}@${server.version}`);
  } finally {
    await client.close();
  }
}

async function main(): Promise<void> {
  for (const directory of skillDirectories(process.argv.slice(2))) await checkSkill(directory);
  await checkCli();
  await checkMcp();
  console.log("[ok] Installation self-check passed");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(`[error] ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  });
}
