import type { Server } from "node:http";
import { redis } from "../auth";
import { pool } from "../db/client";

export let isShuttingDown = false;

export async function gracefulShutdown(
	signal: "SIGINT" | "SIGTERM",
	server: Server,
) {
	if (isShuttingDown) return;
	isShuttingDown = true;
	console.log(`${signal} received, starting graceful shutdown`);

	const force = setTimeout(() => {
		console.error("Forced shutdown after timeout");
		process.exit(1);
	}, 25_000);
	force.unref();

	server.close(async (err) => {
		if (err) {
			console.error("Error closing server", { err: err.message });
			process.exit(1);
		}

		try {
			await Promise.allSettled([pool.end(), redis.quit()]);
			console.log("Shutdown complete");
			process.exit(0);
		} catch (e: unknown) {
			console.error("Error during cleanup", {
				err: e instanceof Error ? e.message : String(e),
			});
			process.exit(1);
		}
	});

	server.closeIdleConnections?.();
}
