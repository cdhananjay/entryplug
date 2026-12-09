import { server } from "../server";

export var isShuttingDown = false;

export async function gracefulShutdown(signal: "SIGINT" | "SIGTERM") {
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
