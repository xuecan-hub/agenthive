import { createServer } from 'http'
import { parse } from 'url'
import next from 'next'
import { initSocketIO } from './src/server/socket'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { createMcpServer } from './src/lib/mcp/server'

const dev = process.env.NODE_ENV !== 'production'
const hostname = 'localhost'
const port = parseInt(process.env.PORT || '3000', 10)

const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

// MCP: stateless transport map (one per request in stateless mode)
// For stateful sessions, store by sessionId instead.
const MCP_PATH = '/mcp'

app.prepare().then(() => {
  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url!, true)
      const pathname = parsedUrl.pathname ?? ''

      // ── MCP Streamable HTTP transport ────────────────────────────────────
      if (pathname === MCP_PATH || pathname === `${MCP_PATH}/`) {
        const mcpServer = createMcpServer()
        // Stateless mode: sessionIdGenerator = undefined
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: undefined,
        })
        await mcpServer.connect(transport)
        await transport.handleRequest(req, res)

        res.on('close', () => {
          transport.close().catch(() => {})
          mcpServer.close().catch(() => {})
        })
        return
      }
      // ─────────────────────────────────────────────────────────────────────

      await handle(req, res, parsedUrl)
    } catch (err) {
      console.error('Error occurred handling', req.url, err)
      res.statusCode = 500
      res.end('internal server error')
    }
  })

  // Initialize Socket.io
  const io = initSocketIO(server)
  console.log('> Socket.io initialized')
  console.log(`> MCP endpoint: http://${hostname}:${port}${MCP_PATH}`)

  server.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`)
  })
})

export { createServer }
