import 'dotenv/config';
import { ConfigError, loadConfig } from './config/env';
import { createApp, createServices } from './app';
import { verificarArmazenamento } from './services/storage';

async function main() {
  let config;
  try {
    config = loadConfig();
  } catch (e) {
    if (e instanceof ConfigError) {
      console.error(e.message);
      process.exit(1);
    }
    throw e;
  }

  // Falha cedo se o token do GitHub não enxerga o repositório, a branch não existe ou falta permissão de escrita.
  await verificarArmazenamento(config.storage);

  const services = createServices(config);
  const app = createApp(config, services);
  const server = app.listen(config.port, () => {
    console.log(`API no ar na porta ${config.port} (${config.nodeEnv}).`);
    console.log(`Dados: ${config.storage.driver === 'github' ? `GitHub ${config.storage.github!.owner}/${config.storage.github!.repo}@${config.storage.github!.branch}` : config.storage.dataDir}`);
    console.log(`E-mail: ${config.mail.driver}${config.mail.driver === 'console' ? ' (o código aparece neste console)' : ''}`);
  });

  const encerrar = () => server.close(() => process.exit(0));
  process.on('SIGTERM', encerrar);
  process.on('SIGINT', encerrar);
}

main().catch((e) => {
  console.error('Falha ao iniciar:', (e as Error).message);
  process.exit(1);
});
