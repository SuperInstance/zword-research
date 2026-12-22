// Minimal zero-dependency MCP stdio client (newline-delimited JSON-RPC 2.0).
import { spawn } from 'node:child_process';
import readline from 'node:readline';

export class McpClient {
  constructor({ serverPath, storePath, env = {}, flags = [] }) {
    const baseEnv = { ...process.env };
    delete baseEnv.MCP_RECEIPT_SECRET; delete baseEnv.QMR2; delete baseEnv.V3;
    this.child = spawn(process.execPath, [serverPath, '--store', storePath, ...flags], {
      env: { ...baseEnv, ...env },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    this.stderr = '';
    this.child.stderr.on('data', (d) => { this.stderr += d.toString(); });
    this.pending = new Map();
    this.nextId = 1;
    this.rl = readline.createInterface({ input: this.child.stdout });
    this.rl.on('line', (line) => {
      let msg; try { msg = JSON.parse(line); } catch { return; }
      if (msg.id !== undefined && msg.id !== null && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(Object.assign(new Error(msg.error.message), { rpcError: msg.error }));
        else resolve(msg.result);
      }
    });
    this.child.on('exit', (code) => {
      for (const { reject } of this.pending.values()) reject(new Error('server exited ' + code));
      this.pending.clear();
    });
  }
  send(obj) { this.child.stdin.write(JSON.stringify(obj) + '\n'); }
  request(method, params, timeoutMs = 8000) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => { this.pending.delete(id); reject(new Error('timeout ' + method)); }, timeoutMs);
      this.pending.set(id, {
        resolve: (v) => { clearTimeout(t); resolve(v); },
        reject: (e) => { clearTimeout(t); reject(e); },
      });
      this.send({ jsonrpc: '2.0', id, method, params });
    });
  }
  notify(method, params) { this.send({ jsonrpc: '2.0', method, params }); }
  async init() {
    const init = await this.request('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'qmr-lab-client', version: '0.0.1' },
    });
    this.notify('notifications/initialized', {});
    this.initResult = init;
    return init;
  }
  async listTools() { return this.request('tools/list', {}); }
  async callTool(name, args = {}) {
    const res = await this.request('tools/call', { name, arguments: args });
    let payload = null;
    try { payload = JSON.parse(res.content[0].text); } catch {}
    return { isError: res.isError, payload, raw: res };
  }
  async close() {
    this.child.stdin.end();
    await new Promise((resolve) => {
      const t = setTimeout(() => { try { this.child.kill('SIGTERM'); } catch {} resolve(); }, 3000);
      this.child.once('exit', () => { clearTimeout(t); resolve(); });
    });
  }
}
