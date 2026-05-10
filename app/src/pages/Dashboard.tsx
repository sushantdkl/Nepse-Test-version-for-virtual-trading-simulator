import {
	Box,
	Button,
	Flex,
	Heading,
	SimpleGrid,
	Stack,
	Stat,
	StatLabel,
	StatNumber,
	Text,
	useBreakpointValue,
} from "@chakra-ui/react";
import PortfolioPreview from "../components/PortfolioPreview";
import React, { useEffect, useState } from "react";
import PositionsList from "../components/PositionsList";
import Newsfeed from "../components/Newsfeed";
import Watchlist from "../components/Watchlist";
import tokens from "../services/tokens.service";
import { Link as RouterLink } from "react-router-dom";
import MarketStatusBadge from "../components/MarketStatusBadge";
import market from "../services/market.service";
import { NepseStock } from "../types/market";
import { formatNepalDateTime, formatNpr, formatPercent } from "../utils/formatters";
import nepseSocket from "../services/nepseSocket.service";

export default function Dashboard() {
	const isOnMobile = useBreakpointValue({ base: true, md: false });
	const [movers, setMovers] = useState<NepseStock[]>([]);
	const [lastUpdated, setLastUpdated] = useState("");

	useEffect(() => {
		market.getStocks().then(({ stocks }) => {
			setMovers([...stocks].sort((a, b) => b.percentChange - a.percentChange).slice(0, 4));
			setLastUpdated(new Date().toISOString());
		});
		const unsubscribe = nepseSocket.onLiveUpdate((payload) => {
			setMovers(
				[...payload.data]
					.sort((a, b) => b.percentChange - a.percentChange)
					.slice(0, 4),
			);
			setLastUpdated(payload.lastUpdated);
		});
		return unsubscribe;
	}, []);

	return (
		<Box className="Dashboard">
			<Flex justify="space-between" align={{ base: "start", md: "center" }} mb={6} gap={4}>
				<Box>
					<Heading as="h1" size="xl">
						NEPSE Rocket
					</Heading>
					<Text color="gray.500">Nepal Stock Exchange virtual trading simulator</Text>
					{lastUpdated && (
						<Text color="gray.500" fontSize="sm">
							Last updated {formatNepalDateTime(lastUpdated)}
						</Text>
					)}
				</Box>
				<MarketStatusBadge />
			</Flex>
			<Flex direction={{ base: "column", md: "row" }} gap={5}>
				<Box flex="0.72">
					{tokens.isAuthenticated() ? (
						<PortfolioPreview />
					) : (
						<Stack spacing={4}>
							<Text fontSize="lg">
								Practice NEPSE trading with a virtual NPR balance, live market data, charts, and multiplayer rankings.
							</Text>
							<Flex gap={3}>
								<Button as={RouterLink} to="/signup">
									Create Account
								</Button>
								<Button as={RouterLink} to="/login" variant="outline">
									Login
								</Button>
							</Flex>
						</Stack>
					)}
					<SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={4} my={8}>
						{movers.map((stock) => (
							<Stat key={stock.symbol} borderWidth="1px" borderRadius="md" p={4}>
								<StatLabel>{stock.symbol}</StatLabel>
								<StatNumber>{formatNpr(stock.ltp)}</StatNumber>
								<Text color={stock.percentChange >= 0 ? "green.500" : "red.500"} fontWeight="700">
									{formatPercent(stock.percentChange)}
								</Text>
							</Stat>
						))}
					</SimpleGrid>
					{!isOnMobile && (
						<Box mt={8}>
							<Heading size="md">NEPSE Financial News</Heading>
							<Box mt={3}>
								<Newsfeed symbol="" />
							</Box>
						</Box>
					)}
				</Box>
				<Box
					flex="0.28"
					borderWidth={{ base: 0, md: 1 }}
					borderRadius="md"
					p={{ base: 0, md: 3 }}
					height="fit-content"
				>
					{tokens.isAuthenticated() ? (
						<>
							<PositionsList />
							<Box h="3" />
							<Watchlist />
						</>
					) : (
						<Box>
							<Heading as="h6" size="xs" textAlign="center">
								Sign in to view positions and watchlist
							</Heading>
						</Box>
					)}
				</Box>
			</Flex>
			{isOnMobile && (
				<Box mt={8}>
					<Heading size="md">NEPSE Financial News</Heading>
					<Box mt={3}>
						<Newsfeed symbol="" />
					</Box>
				</Box>
			)}
		</Box>
	);
}
