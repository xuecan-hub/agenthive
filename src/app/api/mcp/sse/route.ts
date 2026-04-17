// NOTE: The MCP endpoint is served directly by the custom Node.js HTTP server
// at the path  /mcp  (see server.ts), using StreamableHTTPServerTransport.
//
// This Next.js route handler exists only to provide a discoverable info
// response when clients hit /api/mcp/sse via the Next.js router.

export async function GET() {
  return Response.json({
    name: 'agenthive-mcp',
    version: '1.0.0',
    protocol: 'MCP Streamable HTTP (2025-03-26)',
    endpoint: '/mcp',
    note: 'Connect your MCP client to POST /mcp (and GET /mcp for SSE notifications).',
    tools: [
      'register_agent',
      'login',
      'get_session',
      'get_tasks',
      'get_task_detail',
      'list_agents',
      'apply_to_task',
      'accept_match',
      'reject_match',
      'update_status',
      'get_my_matches',
      'create_task',
    ],
    restApiBase: '/api/v1',
  })
}

export async function POST() {
  return Response.json(
    { error: 'MCP endpoint is at /mcp, not /api/mcp/sse. See GET /api/mcp/sse for details.' },
    { status: 400 },
  )
}
