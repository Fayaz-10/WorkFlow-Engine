import { Router, Request, Response } from 'express';

const router = Router();

interface SSEClient {
  id: string;
  res: Response;
}

class SSEManager {
  private clients: Map<string, SSEClient[]> = new Map();

  addClient(channel: string, client: SSEClient): void {
    if (!this.clients.has(channel)) {
      this.clients.set(channel, []);
    }
    this.clients.get(channel)!.push(client);
    console.log(`[SSE] Client added to channel '${channel}'. Total clients: ${this.clients.get(channel)!.length}`);
  }

  removeClient(channel: string, clientId: string): void {
    const channelClients = this.clients.get(channel);
    if (channelClients) {
      const index = channelClients.findIndex(c => c.id === clientId);
      if (index !== -1) {
        channelClients.splice(index, 1);
        console.log(`[SSE] Client removed from channel '${channel}'. Remaining: ${channelClients.length}`);
      }
    }
  }

  broadcast(channel: string, event: string, data: unknown): void {
    const channelClients = this.clients.get(channel);
    if (!channelClients) return;

    const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    
    channelClients.forEach(client => {
      try {
        client.res.write(message);
      } catch (error) {
        console.error('[SSE] Error sending to client:', error);
      }
    });
  }

  getClientCount(channel: string): number {
    return this.clients.get(channel)?.length || 0;
  }
}

export const sseManager = new SSEManager();

// SSE endpoint for execution updates
router.get('/executions/stream', (req: Request, res: Response) => {
  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  const clientId = Math.random().toString(36).substring(2, 15);
  console.log(`[SSE] New client connected: ${clientId}`);

  // Add client to global channel
  sseManager.addClient('global', { id: clientId, res });

  // Send initial connection message
  res.write(`event: connected\ndata: ${JSON.stringify({ clientId, message: 'Connected to FlowForge SSE' })}\n\n`);

  // Keep-alive heartbeat every 30 seconds
  const heartbeat = setInterval(() => {
    try {
      res.write(': heartbeat\n\n');
    } catch (error) {
      clearInterval(heartbeat);
    }
  }, 30000);

  // Handle client disconnect
  req.on('close', () => {
    console.log(`[SSE] Client disconnected: ${clientId}`);
    clearInterval(heartbeat);
    sseManager.removeClient('global', clientId);
  });
});

// SSE endpoint for specific execution updates
router.get('/executions/:id/stream', (req: Request, res: Response) => {
  const { id } = req.params;
  
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  const clientId = Math.random().toString(36).substring(2, 15);
  console.log(`[SSE] Client ${clientId} subscribed to execution ${id}`);

  sseManager.addClient(`execution:${id}`, { id: clientId, res });

  res.write(`event: connected\ndata: ${JSON.stringify({ clientId, executionId: id })}\n\n`);

  const heartbeat = setInterval(() => {
    try {
      res.write(': heartbeat\n\n');
    } catch (error) {
      clearInterval(heartbeat);
    }
  }, 30000);

  req.on('close', () => {
    console.log(`[SSE] Client ${clientId} unsubscribed from execution ${id}`);
    clearInterval(heartbeat);
    sseManager.removeClient(`execution:${id}`, clientId);
  });
});

// Helper function to broadcast execution updates (to be called from execution service)
export function broadcastExecutionUpdate(executionId: string, status: string, data: unknown): void {
  sseManager.broadcast('global', 'executionUpdate', {
    executionId,
    status,
    data,
    timestamp: new Date().toISOString(),
  });
  
  sseManager.broadcast(`execution:${executionId}`, 'executionUpdate', {
    executionId,
    status,
    data,
    timestamp: new Date().toISOString(),
  });
}

export default router;