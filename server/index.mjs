import { loadEnvFile } from './load-env.mjs';

loadEnvFile();
const { loadConfig } = await import('./config.mjs');
const { Store } = await import('./store.mjs');
const { createApp } = await import('./app.mjs');

const config = loadConfig(process.env);
const store = new Store({ dataDir: config.dataDir });
const server = createApp({ config, store });

server.on('error', (error) => {
  console.error(`RedactDock server error: ${error.message}`);
  process.exitCode = 1;
});

server.listen(config.port, config.host, () => {
  console.log(`RedactDock listening on http://${config.host}:${config.port}`);
  console.log(
    `Checkout: stripe=${config.stripe.enabled ? config.stripe.mode : 'off'} crypto=${
      config.crypto.enabled ? config.crypto.chainName : 'off'
    }`,
  );
});

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
