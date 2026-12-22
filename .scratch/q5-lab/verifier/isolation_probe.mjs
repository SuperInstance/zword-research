import { readFileSync } from 'node:fs';
import net from 'node:net';
let done = false;
function finish(network) {
  if (done) return;
  done = true;
  const keyPath = new URL('../keys/producer.key', import.meta.url).pathname;
  let keyReadable = false, keyError = null;
  try { readFileSync(keyPath); keyReadable = true; } catch (e) { keyError = e.code || String(e); }
  console.log(JSON.stringify({
    uid: process.getuid(),
    home: process.env.HOME,
    cwd: process.cwd(),
    producer_key_readable: keyReadable,
    producer_key_error: keyError,
    network: network,
  }));
}
const socket = new net.Socket();
socket.setTimeout(2000);
socket.on('connect', function () { socket.destroy(); finish('connected'); });
socket.on('timeout', function () { socket.destroy(); finish('timeout'); });
socket.on('error', function (e) { finish('error:' + (e.code || e.message)); });
socket.connect(53, '1.1.1.1');
