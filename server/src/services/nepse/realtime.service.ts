import { Server } from "socket.io";
import { getRawLiveMarket, getNepseApiAvailability } from "./marketData.service";

let previousAvailable: boolean | null = null;
let interval: NodeJS.Timeout | null = null;

export const startNepseRealtime = (io: Server) => {
	const pollSeconds = Number(process.env.NEPSE_POLL_INTERVAL_SECONDS || 30);

	const poll = async () => {
		const live = await getRawLiveMarket();
		io.emit("nepse-live-update", live);

		const available = live.source === "live" || live.source === "cached";
		const apiAvailable = getNepseApiAvailability();
		const statusPayload = {
			success: available,
			source: live.source,
			apiAvailable,
			lastUpdated: live.lastUpdated,
			error: live.error,
		};

		if (previousAvailable !== available || live.source !== "cached") {
			io.emit("nepse-api-status", statusPayload);
			previousAvailable = available;
		}
	};

	poll().catch((error) => {
		io.emit("nepse-api-status", {
			success: false,
			source: "unavailable",
			apiAvailable: false,
			lastUpdated: new Date().toISOString(),
			error: error?.message || "NEPSE live polling failed",
		});
	});

	if (interval) clearInterval(interval);
	interval = setInterval(() => {
		poll().catch((error) => {
			io.emit("nepse-api-status", {
				success: false,
				source: "unavailable",
				apiAvailable: false,
				lastUpdated: new Date().toISOString(),
				error: error?.message || "NEPSE live polling failed",
			});
		});
	}, pollSeconds * 1000);
};
