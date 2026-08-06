import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router from "./routes";
import { authMiddleware } from "./middlewares/authMiddleware";
import { ensureSeeded } from "./lib/clarity/seed";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors({ credentials: true, origin: true }));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(authMiddleware);
// First authenticated touch provisions the user's own isolated demo world.
app.use(async (req, _res, next) => {
  try {
    if (req.isAuthenticated()) {
      await ensureSeeded(req.user.id);
    }
    next();
  } catch (err) {
    next(err);
  }
});

app.use("/api", router);

// All error responses follow the API contract: { error: string }.
app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  const isZod =
    typeof err === "object" &&
    err !== null &&
    (err as { name?: string }).name === "ZodError";
  if (isZod) {
    const issues = (err as { issues?: { path: (string | number)[]; message: string }[] })
      .issues ?? [];
    const summary = issues
      .slice(0, 3)
      .map((i) => `${i.path.join(".") || "body"}: ${i.message}`)
      .join("; ");
    req.log?.warn({ err }, "Validation failed");
    res.status(400).json({ error: `Invalid request: ${summary || "validation failed"}` });
    return;
  }
  req.log?.error({ err }, "Unhandled error");
  res.status(500).json({ error: "Something went wrong on our side. Please try again." });
});

export default app;
