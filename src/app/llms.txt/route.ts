import { CLAUDE_MCP_ADD, COMMANDS, INSTALL, MCP_TOOLS } from "../lib/content";
import { buildLlmsTxt } from "../lib/llms";

export const dynamic = "force-static";

export function GET() {
  const body = buildLlmsTxt({
    install: INSTALL,
    commands: COMMANDS,
    mcpTools: MCP_TOOLS,
    claudeMcpAdd: CLAUDE_MCP_ADD,
  });
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
