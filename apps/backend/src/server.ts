import app from "./app";
import { gracefulShutdown } from "./util/graceful-shutdown";

const PORT = Number(process.env.PORT) || 5000;

const server = app.listen(PORT, () => {
	console.log(`Backend running at http://localhost:${PORT}`);
});

process.on("SIGTERM", () => gracefulShutdown("SIGTERM", server));
process.on("SIGINT", () => gracefulShutdown("SIGINT", server));

export { server };
