import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createApp } from './app.js';

const { app } = createApp();

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number.parseInt(process.env.PORT || '3000', 10);
  app.listen(port, () => {
    console.log(`india-gi-tags-api listening on http://localhost:${port}`);
  });
}

export default app;
