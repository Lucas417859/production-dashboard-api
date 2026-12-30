import { createApp } from "./app";
import { env } from "./config/env";

const app = createApp();

app.listen(env.port, () => {
  console.log(`production-dashboard-api ouvindo em http://localhost:${env.port}`);
});
