import app from './app';
import { env } from './config/env';

const port = env.PORT || 4000;
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`API server listening on port ${port}`);
}); 