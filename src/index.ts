#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { readPackageMetadata } from "./package-metadata.js";
import { registerAllTools } from "./tools/index.js";

const packageMetadata = await readPackageMetadata();
const server = new McpServer({
  name: packageMetadata.name,
  version: packageMetadata.version,
});

registerAllTools(server);

const transport = new StdioServerTransport();
await server.connect(transport);
