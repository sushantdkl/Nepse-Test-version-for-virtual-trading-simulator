import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
	Badge,
	Box,
	Button,
	Flex,
	Heading,
	HStack,
	SimpleGrid,
	Spinner,
	Stack,
	Stat,
	StatLabel,
	StatNumber,
	Text,
} from "@chakra-ui/react";
import StockChart from "../components/StockChart";
import TransactionPane from "../components/TransactionPane";
import accounts from "../services/accounts.service";
import tokens from "../services/tokens.service";
import Newsfeed from "../components/Newsfeed";
import { AddIcon, ArrowDownIcon, ArrowUpIcon, MinusIcon } from "@chakra-ui/icons";
import market from "../services/market.service";
import { NepseStock } from "../types/market";
import InsightPanel from "../components/InsightPanel";
import { formatCompact, formatNepalDateTime, formatNpr, formatPercent } from "../utils/formatters";

function StockView() {
	const { symbol } = useParams();
	const stockSymbol = (symbol || "").toUpperCase();
	const [onWatchlist, setOnWatchlist] = useState(false);
	const [stock, setStock] = useState<NepseStock | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");

	const loadStock = () => {
		if (!stockSymbol) return;
		setError("");
		market
			.getStock(stockSymbol)
			.then((data) => {
				setStock(data);
				setIsLoading(false);
			})
			.catch((err) => {
				setError(err.message || "Unable to load stock");
				setIsLoading(false);
			});
	};

	useEffect(() => {
		if (tokens.isAuthenticated()) {
			accounts.getWatchlist(true).then((res: string[]) => {
				setOnWatchlist(res.includes(stockSymbol));
			});
		}

		loadStock();
		const interval = window.setInterval(loadStock, 30000);
		return () => window.clearInterval(interval);
	}, [stockSymbol]);

	if (isLoading) {
		return (
			<Flex justifyContent="center">
				<Spinner size="xl" />
			</Flex>
		);
	}

	if (error || !stock) {
		return (
			<Stack align="start">
				<Text color="red.400">{error || "Stock not found"}</Text>
				<Button size="sm" onClick={loadStock}>
					Retry
				</Button>
			</Stack>
		);
	}

	const positive = stock.percentChange >= 0;

	return (
		<>
			<Flex direction={{ base: "column", md: "row" }} gap={5}>
				<Box flex={tokens.isAuthenticated() ? "0.72" : "1"}>
					<Flex justifyContent="space-between" align="start" gap={4}>
						<Stack spacing={2}>
							<HStack flexWrap="wrap">
								<Heading size="md" fontWeight="700">
									{stock.longName}
								</Heading>
								<Badge>{stock.sector}</Badge>
								{stock.isFallback && <Badge colorScheme="yellow">Fallback</Badge>}
							</HStack>
							<Heading size="xl">{formatNpr(stock.ltp)}</Heading>
							<HStack>
								<Heading size="md" color={positive ? "green.500" : "red.500"}>
									{positive ? <ArrowUpIcon /> : <ArrowDownIcon />}
									{formatPercent(stock.percentChange)}
								</Heading>
								<Text color="gray.500">Today</Text>
							</HStack>
							<Text color="gray.500" fontSize="sm">
								Last updated {formatNepalDateTime(stock.lastUpdated)}
							</Text>
						</Stack>
						{tokens.isAuthenticated() &&
							(onWatchlist ? (
								<Button
									leftIcon={<MinusIcon />}
									variant="outline"
									onClick={() =>
										accounts
											.editWatchlist(stockSymbol, "remove")
											.then(() => setOnWatchlist(false))
									}
								>
									Remove
								</Button>
							) : (
								<Button
									leftIcon={<AddIcon />}
									variant="outline"
									onClick={() =>
										accounts
											.editWatchlist(stockSymbol, "add")
											.then(() => setOnWatchlist(true))
									}
								>
									Watch
								</Button>
							))}
					</Flex>

					<SimpleGrid columns={{ base: 2, md: 4 }} spacing={4} my={6}>
						<Stat>
							<StatLabel>Open</StatLabel>
							<StatNumber>{formatNpr(stock.open)}</StatNumber>
						</Stat>
						<Stat>
							<StatLabel>High</StatLabel>
							<StatNumber>{formatNpr(stock.high)}</StatNumber>
						</Stat>
						<Stat>
							<StatLabel>Low</StatLabel>
							<StatNumber>{formatNpr(stock.low)}</StatNumber>
						</Stat>
						<Stat>
							<StatLabel>Volume</StatLabel>
							<StatNumber>{formatCompact(stock.volume)}</StatNumber>
						</Stat>
					</SimpleGrid>

					<StockChart symbol={stockSymbol} />
				</Box>
				{tokens.isAuthenticated() && (
					<Stack flex="0.28" borderWidth="1px" borderRadius="md" p={5} spacing={6}>
						<TransactionPane symbol={stockSymbol} price={stock.ltp} />
						<InsightPanel symbol={stockSymbol} />
					</Stack>
				)}
			</Flex>
			<Box mt={8}>
				<Heading size="md">{stockSymbol} News</Heading>
				<Box mt={3}>
					<Newsfeed symbol={stockSymbol} />
				</Box>
			</Box>
		</>
	);
}

export default StockView;
