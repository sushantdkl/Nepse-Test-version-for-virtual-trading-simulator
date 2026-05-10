import React, { useEffect, useState } from "react";
import {
	Badge,
	Box,
	Button,
	Heading,
	Spinner,
	Stack,
	Table,
	TableContainer,
	Tbody,
	Td,
	Text,
	Th,
	Thead,
	Tr,
} from "@chakra-ui/react";
import market, { Competition } from "../services/market.service";
import { formatNepalDateTime, formatNpr, formatPercent } from "../utils/formatters";

export default function Competitions() {
	const [competitions, setCompetitions] = useState<Competition[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");

	const loadCompetitions = () => {
		setError("");
		market
			.getCompetitions()
			.then((data) => {
				setCompetitions(data);
				setIsLoading(false);
			})
			.catch((err) => {
				setError(err.message || "Unable to load competitions");
				setIsLoading(false);
			});
	};

	useEffect(() => {
		loadCompetitions();
		const interval = window.setInterval(loadCompetitions, 30000);
		return () => window.clearInterval(interval);
	}, []);

	if (isLoading) return <Spinner />;

	if (error) {
		return (
			<Stack align="start">
				<Text color="red.400">{error}</Text>
				<Button onClick={loadCompetitions}>Retry</Button>
			</Stack>
		);
	}

	return (
		<Stack spacing={6}>
			<Box>
				<Heading size="lg">Competitions</Heading>
				<Text color="gray.500">Timed NEPSE paper-trading leagues ranked by return percentage</Text>
			</Box>
			{competitions.map((competition) => (
				<Box key={competition._id} borderWidth="1px" borderRadius="md" p={5}>
					<Stack spacing={2} mb={4}>
						<Heading size="md">{competition.name}</Heading>
						<Text color="gray.500">{competition.description}</Text>
						<Text fontSize="sm">
							{formatNepalDateTime(competition.startDate)} to {formatNepalDateTime(competition.endDate)}
						</Text>
						<Text fontSize="sm">Starting balance {formatNpr(competition.startingBalance)}</Text>
						<Badge w="fit-content">{competition.status}</Badge>
						{competition.winner && (
							<Text fontWeight="700">
								Winner: {competition.winner.username} ({formatPercent(competition.winner.returnPercentage)})
							</Text>
						)}
					</Stack>
					<TableContainer>
						<Table size="sm">
							<Thead>
								<Tr>
									<Th>Rank</Th>
									<Th>User</Th>
									<Th isNumeric>Return</Th>
									<Th isNumeric>Portfolio</Th>
									<Th isNumeric>P/L</Th>
								</Tr>
							</Thead>
							<Tbody>
								{competition.leaderboard.map((user, index) => (
									<Tr key={user.username}>
										<Td>#{index + 1}</Td>
										<Td>{user.username}</Td>
										<Td isNumeric color={user.returnPercentage >= 0 ? "green.500" : "red.500"}>
											{formatPercent(user.returnPercentage)}
										</Td>
										<Td isNumeric>{formatNpr(user.portfolioValue)}</Td>
										<Td isNumeric>{formatNpr(user.profitLoss)}</Td>
									</Tr>
								))}
							</Tbody>
						</Table>
					</TableContainer>
				</Box>
			))}
		</Stack>
	);
}
