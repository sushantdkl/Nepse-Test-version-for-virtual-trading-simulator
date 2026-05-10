import React, { useEffect, useState } from "react";
import { Badge, HStack, Spinner, Text } from "@chakra-ui/react";
import market from "../services/market.service";
import { MarketStatus, NepseSourceStatus } from "../types/market";
import nepseSocket, { NepseApiStatus } from "../services/nepseSocket.service";
import { formatNepalDateTime } from "../utils/formatters";

const colorForStatus = (status: string) => {
	if (status === "Open") return "green";
	if (status === "Pre-open") return "yellow";
	if (status === "Closed") return "red";
	return "gray";
};

export default function MarketStatusBadge() {
	const [status, setStatus] = useState<MarketStatus | null>(null);
	const [apiStatus, setApiStatus] = useState<NepseApiStatus | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	const loadStatus = () => {
		market
			.getMarketStatus()
			.then((data) => {
				setStatus(data);
				setIsLoading(false);
			})
			.catch(() => setIsLoading(false));
	};

	useEffect(() => {
		loadStatus();
		const interval = window.setInterval(loadStatus, 30000);
		const unsubscribe = nepseSocket.onApiStatus(setApiStatus);
		return () => {
			window.clearInterval(interval);
			unsubscribe();
		};
	}, []);

	if (isLoading) return <Spinner size="sm" />;

	if (!status) {
		return <Badge colorScheme="gray">Market Unknown</Badge>;
	}

	const source = (apiStatus?.source || status.sourceStatus || status.source) as NepseSourceStatus;
	const sourceLabel =
		source === "live"
			? "Live"
			: source === "cached"
				? "Cached"
				: source === "fallback"
					? "Fallback"
					: "API unavailable";
	const sourceColor =
		source === "live"
			? "green"
			: source === "cached"
				? "blue"
				: source === "fallback"
					? "yellow"
					: "red";
	const lastUpdated = apiStatus?.lastUpdated || status.localTime;

	return (
		<HStack spacing={2}>
			<Badge colorScheme={colorForStatus(status.status)}>Market {status.status}</Badge>
			<Badge colorScheme={sourceColor}>{sourceLabel}</Badge>
			<Text fontSize="sm" color="gray.500" display={{ base: "none", md: "block" }}>
				Last updated {formatNepalDateTime(lastUpdated)}
			</Text>
		</HStack>
	);
}
