import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { buildAstroTuViMcpServer } from './astrotuviMcp';

serveStdio(() => buildAstroTuViMcpServer(), {
  onerror: (err) => console.error('[mcp-stdio]', err),
});
