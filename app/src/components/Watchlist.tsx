import React, { useEffect, useState } from "react";
import accounts from "../services/accounts.service";
import {
	Tag,
	Text,
	Card,
	CardHeader,
	CardBody,
	Heading,
	Stack,
	StackDivider,
	Flex,
	Spinner,
	Button,
} from "@chakra-ui/react";
import { Link } from "react-router-dom";
import { formatNpr, formatPercent } from "../utils/formatters";
import nepseSocket from "../services/nepseSocket.service";

interface WatchlistItem {
	symbol: string;
	longName: string;
	regularMarketPrice: number;
	regularMarketPreviousClose: number;
	regularMarketChangePercent: number;
}

function Watchlist() {
	const [isLoading, setIsLoading] = useState(true);
	const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
	const [error, setError] = useState("");

	const loadWatchlist = () => {
		setError("");
		accounts.getWatchlist(false).then((watchlist) => {
			setWatchlist(watchlist as WatchlistItem[]);
			setIsLoading(false);
		}).catch((err) => {
			setError(err.message || "Unable to load watchlist");
			setIsLoading(false);
		});
	};

	useEffect(() => {
		loadWatchlist();
		const interval = window.setInterval(loadWatchlist, 30000);
		const unsubscribe = nepseSocket.onLiveUpdate(() => loadWatchlist());
		return () => {
			window.clearInterval(interval);
			unsubscribe();
		};
	}, []);

	return (
		<Card>
			<CardHeader>
				<Heading size="md">Watchlist</Heading>
			</CardHeader>

			<CardBody pt="0">
				{isLoading ? (
					<Spinner size={"lg"} />
				) : error ? (
					<Stack>
						<Text fontSize="sm" color="red.400">
							{error}
						</Text>
						<Button size="sm" onClick={loadWatchlist}>
							Retry
						</Button>
					</Stack>
				) : (
					<Stack divider={<StackDivider />} spacing="4">
						{watchlist.map((stock, i) => (
							<Flex gap={4} key={i} as={Link} to={"/stocks/" + stock.symbol}>
								<Stack flex="0.5">
									<Heading size="xs" textTransform="uppercase">
										{stock.symbol}
									</Heading>
									<Text
										fontSize="sm"
										whiteSpace={"nowrap"}
										overflow={"hidden"}
										textOverflow={"ellipsis"}
									>
										{stock.longName}
									</Text>
								</Stack>
								<Stack flex="0.5" alignItems={"end"}>
									<Heading size="xs" textTransform="uppercase">
										<Text fontSize="sm">
											{formatNpr(stock.regularMarketPrice)}
										</Text>
									</Heading>
									<Tag
										size="sm"
										w={"fit-content"}
										colorScheme={
											stock.regularMarketChangePercent > 0 ? "green" : "red"
										}
									>
										{formatPercent(stock.regularMarketChangePercent)}
									</Tag>
								</Stack>
							</Flex>
						))}
						{watchlist.length === 0 && (
							<Text fontSize="sm">
								Nothing on your watchlist. Search NEPSE symbols and add the ones you want to monitor.
							</Text>
						)}
					</Stack>
				)}
			</CardBody>
		</Card>
	);
}

export default Watchlist;
