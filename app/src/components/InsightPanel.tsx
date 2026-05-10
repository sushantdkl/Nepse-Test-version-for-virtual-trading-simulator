import React, { useEffect, useState } from "react";
import {
	Alert,
	AlertIcon,
	Badge,
	Button,
	Heading,
	ListItem,
	Spinner,
	Stack,
	Text,
	UnorderedList,
} from "@chakra-ui/react";
import market from "../services/market.service";
import { Insight } from "../types/market";

export default function InsightPanel(props: { symbol: string }) {
	const [insight, setInsight] = useState<Insight | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");

	const loadInsight = () => {
		setError("");
		setIsLoading(true);
		market
			.getInsight(props.symbol)
			.then((data) => {
				setInsight(data);
				setIsLoading(false);
			})
			.catch((err) => {
				setError(err.message || "Unable to load insight");
				setIsLoading(false);
			});
	};

	useEffect(() => {
		loadInsight();
	}, [props.symbol]);

	if (isLoading) return <Spinner />;

	if (error || !insight) {
		return (
			<Stack>
				<Text color="red.400">{error || "Unable to load insight"}</Text>
				<Button size="sm" onClick={loadInsight}>
					Retry
				</Button>
			</Stack>
		);
	}

	return (
		<Stack spacing={3}>
			<Heading size="md">Educational Insight</Heading>
			<Badge
				w="fit-content"
				colorScheme={
					insight.overall === "Bullish"
						? "green"
						: insight.overall === "Bearish"
							? "red"
							: "gray"
				}
			>
				{insight.overall} score {insight.score}
			</Badge>
			<Alert status="warning" borderRadius="md">
				<AlertIcon />
				<Text fontSize="sm">{insight.warning}</Text>
			</Alert>
			<UnorderedList spacing={2} fontSize="sm">
				<ListItem>{insight.factors.priceTrend}</ListItem>
				<ListItem>{insight.factors.volumeTrend}</ListItem>
				<ListItem>{insight.factors.volatility}</ListItem>
				<ListItem>{insight.factors.sectorMovement}</ListItem>
				<ListItem>{insight.factors.newsSentiment}</ListItem>
			</UnorderedList>
		</Stack>
	);
}
