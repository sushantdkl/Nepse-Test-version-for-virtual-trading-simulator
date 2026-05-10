import React, { useEffect, useState } from "react";
import accounts from "../services/accounts.service";
import { Position } from "../App";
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

function PositionsList() {
	const [isLoading, setIsLoading] = useState(true);
	const [positions, setPositions] = useState<Position[]>([]);
	const [error, setError] = useState("");

	const loadPositions = () => {
		setError("");
		accounts.getPortfolio().then(({ positions }) => {
			setPositions(positions);
			setIsLoading(false);
		}).catch((err) => {
			setError(err.message || "Unable to load positions");
			setIsLoading(false);
		});
	};

	useEffect(() => {
		loadPositions();
		const interval = window.setInterval(loadPositions, 30000);
		const unsubscribe = nepseSocket.onLiveUpdate(() => loadPositions());
		return () => {
			window.clearInterval(interval);
			unsubscribe();
		};
	}, []);

	return (
		<Card>
			<CardHeader>
				<Heading size="md">My Portfolio</Heading>
			</CardHeader>

			<CardBody pt="0">
				{isLoading ? (
					<Spinner size={"lg"} />
				) : error ? (
					<Stack>
						<Text fontSize="sm" color="red.400">
							{error}
						</Text>
						<Button size="sm" onClick={loadPositions}>
							Retry
						</Button>
					</Stack>
				) : (
					<Stack divider={<StackDivider />} spacing="4">
						{positions.map((position) => (
							<Flex
								justifyItems="space-between"
								gap={4}
								key={position.purchaseDate.toString()}
								as={Link}
								to={"/stocks/" + position.symbol}
							>
								<Stack flex="0.33">
									<Heading size="xs" textTransform="uppercase">
										{position.symbol}
									</Heading>
									<Text fontSize="sm">
										{position.quantity} share
										{position.quantity === 1 ? "" : "s"}
									</Text>
								</Stack>
								<Stack flex="0.33">
									<Heading
										fontSize="sm"
										color="gray.500"
										textTransform="uppercase"
									>
										Gain/Loss
									</Heading>
									<Text fontSize="sm" fontWeight="500">
										{formatNpr(position.profitLoss || 0)}
									</Text>
								</Stack>
								<Stack flex="0.33" alignItems={"end"}>
									<Heading size="xs" textTransform="uppercase">
										<Text fontSize="sm">
											{formatNpr(position.ltp || position.regularMarketPrice)}
										</Text>
									</Heading>
									<Tag
										size="sm"
										colorScheme={
											(position.percentChange || position.regularMarketChangePercent) > 0 ? "green" : "red"
										}
									>
										{formatPercent(position.percentChange || position.regularMarketChangePercent)}
									</Tag>
								</Stack>
							</Flex>
						))}
						{positions.length === 0 && (
							<Text fontSize="sm">
								You don't have any NEPSE positions yet. Search a symbol to start practicing.
							</Text>
						)}
					</Stack>
				)}
			</CardBody>
		</Card>
	);
}

export default PositionsList;
