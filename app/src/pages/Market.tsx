import React, { useEffect, useMemo, useState } from "react";
import {
	Badge,
	Box,
	Button,
	Heading,
	HStack,
	Input,
	Select,
	Spinner,
	Table,
	TableContainer,
	Tbody,
	Td,
	Text,
	Th,
	Thead,
	Tr,
} from "@chakra-ui/react";
import { Link } from "react-router-dom";
import MarketStatusBadge from "../components/MarketStatusBadge";
import market from "../services/market.service";
import { NepseStock } from "../types/market";
import { formatCompact, formatNepalDateTime, formatNpr, formatPercent } from "../utils/formatters";
import nepseSocket from "../services/nepseSocket.service";

export default function Market() {
	const [stocks, setStocks] = useState<NepseStock[]>([]);
	const [query, setQuery] = useState("");
	const [sector, setSector] = useState("All");
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");
	const [source, setSource] = useState("");
	const [lastUpdated, setLastUpdated] = useState("");

	const loadStocks = () => {
		setError("");
		market
			.getStocks()
			.then(({ stocks, status }) => {
				setStocks(stocks);
				setSource(status.sourceStatus || status.source);
				setLastUpdated(new Date().toISOString());
				setIsLoading(false);
			})
			.catch((err) => {
				setError(err.message || "Unable to load market data");
				setIsLoading(false);
			});
	};

	useEffect(() => {
		loadStocks();
		const interval = window.setInterval(loadStocks, 30000);
		const unsubscribe = nepseSocket.onLiveUpdate((payload) => {
			setStocks(payload.data);
			setSource(payload.source);
			setLastUpdated(payload.lastUpdated);
			setIsLoading(false);
			setError(payload.error || "");
		});
		return () => {
			window.clearInterval(interval);
			unsubscribe();
		};
	}, []);

	const sectors = useMemo(
		() => ["All", ...Array.from(new Set(stocks.map((stock) => stock.sector))).sort()],
		[stocks],
	);
	const filteredStocks = useMemo(() => {
		const normalizedQuery = query.trim().toUpperCase();
		return stocks
			.filter((stock) => sector === "All" || stock.sector === sector)
			.filter(
				(stock) =>
					!normalizedQuery ||
					stock.symbol.includes(normalizedQuery) ||
					stock.name.toUpperCase().includes(normalizedQuery),
			)
			.sort((a, b) => a.symbol.localeCompare(b.symbol));
	}, [stocks, query, sector]);

	return (
		<Box>
			<HStack justify="space-between" align="start" mb={5}>
				<Box>
					<Heading size="lg">NEPSE Market</Heading>
					<Text color="gray.500">Live prices, sectors, volume, and day change</Text>
					{lastUpdated && (
						<Text color="gray.500" fontSize="sm">
							Source {source || "unknown"}; last updated {formatNepalDateTime(lastUpdated)}
						</Text>
					)}
				</Box>
				<MarketStatusBadge />
			</HStack>
			<HStack mb={5} spacing={3} align="stretch" flexWrap="wrap">
				<Input
					maxW={{ base: "100%", md: "320px" }}
					placeholder="Search symbol or company"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
				/>
				<Select
					maxW={{ base: "100%", md: "260px" }}
					value={sector}
					onChange={(event) => setSector(event.target.value)}
				>
					{sectors.map((item) => (
						<option key={item}>{item}</option>
					))}
				</Select>
				<Button onClick={loadStocks}>Retry</Button>
			</HStack>
			{isLoading ? (
				<Spinner />
			) : error ? (
				<Box>
					<Text color="red.400" mb={3}>
						{error}
					</Text>
					<Button onClick={loadStocks}>Retry</Button>
				</Box>
			) : filteredStocks.length === 0 ? (
				<Text>No NEPSE stocks match your filters.</Text>
			) : (
				<TableContainer borderWidth="1px" borderRadius="md">
					<Table size={{ base: "sm", md: "md" }}>
						<Thead>
							<Tr>
								<Th>Symbol</Th>
								<Th>Company</Th>
								<Th>Sector</Th>
								<Th isNumeric>LTP</Th>
								<Th isNumeric>Change</Th>
								<Th isNumeric>Open</Th>
								<Th isNumeric>High</Th>
								<Th isNumeric>Low</Th>
								<Th isNumeric>Volume</Th>
							</Tr>
						</Thead>
						<Tbody>
							{filteredStocks.map((stock) => (
								<Tr key={stock.symbol} as={Link} to={`/stocks/${stock.symbol}`}>
									<Td fontWeight="700">{stock.symbol}</Td>
									<Td maxW="280px" overflow="hidden" textOverflow="ellipsis">
										{stock.name}
									</Td>
									<Td>
										<Badge>{stock.sector}</Badge>
									</Td>
									<Td isNumeric>{formatNpr(stock.ltp)}</Td>
									<Td
										isNumeric
										color={stock.percentChange >= 0 ? "green.500" : "red.500"}
										fontWeight="700"
									>
										{formatPercent(stock.percentChange)}
									</Td>
									<Td isNumeric>{formatNpr(stock.open)}</Td>
									<Td isNumeric>{formatNpr(stock.high)}</Td>
									<Td isNumeric>{formatNpr(stock.low)}</Td>
									<Td isNumeric>{formatCompact(stock.volume)}</Td>
								</Tr>
							))}
						</Tbody>
					</Table>
				</TableContainer>
			)}
		</Box>
	);
}
