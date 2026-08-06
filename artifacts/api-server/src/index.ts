import app from "./app";
import { seedIfNeeded } from "./lib/clarity/seed";
import { logger } from "./lib/logger";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

seedIfNeeded()
  .then(() => {
    logger.info("Synthetic demo data ready");
  })
  .catch((err: unknown) => {
    logger.error({ err }, "Seeding failed — continuing with whatever state exists");
  })
  .finally(() => {
    app.listen(port, (err) => {
      if (err) {
        logger.error({ err }, "Error listening on port");
        process.exit(1);
      }

      logger.info({ port }, "Server listening");
    });
  });
