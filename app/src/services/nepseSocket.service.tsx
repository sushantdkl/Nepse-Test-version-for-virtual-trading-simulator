import { io, Socket } from "socket.io-client";
import { NepseStock } from "../types/market";

export interface NepseLiveUpdate {
	success: boolean;
	source: "live" | "cached" | "fallback" | "unavailable";
	data: NepseStock[];
	lastUpdated: string;
	error?: string;
}

export interface NepseApiStatus {
	success: boolean;
	source: "live" | "cached" | "fallback" | "unavailable";
	apiAvailable?: boolean;
	lastUpdated: string;
	error?: string;
}

let socket: Socket | null = null;

const serverOrigin = () => {
	const apiBase = import.meta.env.VITE_APP_SERVER_URI || "http://localhost:3010/api";
	return apiBase.replace(/\/api\/?$/, "");
};

const getSocket = () => {
	if (!socket) {
		socket = io(serverOrigin(), {
			transports: ["websocket", "polling"],
		});
	}
	return socket;
};

const onLiveUpdate = (handler: (payload: NepseLiveUpdate) => void) => {
	const activeSocket = getSocket();
	activeSocket.on("nepse-live-update", handler);
	return () => activeSocket.off("nepse-live-update", handler);
};

const onApiStatus = (handler: (payload: NepseApiStatus) => void) => {
	const activeSocket = getSocket();
	activeSocket.on("nepse-api-status", handler);
	return () => activeSocket.off("nepse-api-status", handler);
};

export default {
	onLiveUpdate,
	onApiStatus,
};
