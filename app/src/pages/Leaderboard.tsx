import React, { useEffect, useState } from "react";
import {
	Box,
	Button,
	Heading,
	Spinner,
	Table,
	TableContainer,
	Tag,
	Tbody,
	Td,
	Text,
	Th,
	Thead,
	Tr,
	useTheme,
} from "@chakra-ui/react";
import market, { LeaderboardUser } from "../services/market.service";
import { formatNpr, formatPercent } from "../utils/formatters";

function Leaderboard() {
	const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");

	const accentColor =
		useTheme()["components"]["Link"]["baseStyle"]["color"].split(".")[0];

	const loadLeaderboard = () => {
		setError("");
		market
			.getLeaderboard()
			.then((users) => {
				setLeaderboard(users);
				setIsLoading(false);
			})
			.catch((err) => {
				setError(err.message || "Unable to load leaderboard");
				setIsLoading(false);
			});
	};

	useEffect(() => {
		loadLeaderboard();
		const interval = window.setInterval(loadLeaderboard, 30000);
		return () => window.clearInterval(interval);
	}, []);

	return (
		<Box className="leaderboard">
			<Heading size="lg" mb={2}>
				Leaderboard
			</Heading>
			<Text color="gray.500" mb={4}>
				Users are ranked by portfolio return percentage.
			</Text>
			{isLoading ? (
				<Spinner />
			) : error ? (
				<Box>
					<Text color="red.400" mb={3}>
						{error}
					</Text>
					<Button onClick={loadLeaderboard}>Retry</Button>
				</Box>
			) : (
				<TableContainer borderWidth="1px" borderRadius="md">
					<Table variant="simple" colorScheme="gray">
						<Thead>
							<Tr>
								<Th p={{ base: 2, md: 4 }}>Rank</Th>
								<Th p={{ base: 2, md: 4 }}>Username</Th>
								<Th p={{ base: 2, md: 4 }} isNumeric>
									Return
								</Th>
								<Th p={{ base: 2, md: 4 }} isNumeric>
									Portfolio
								</Th>
								<Th p={{ base: 2, md: 4 }} isNumeric>
									P/L
								</Th>
							</Tr>
						</Thead>
						<Tbody>
							{leaderboard.map((user, index) => (
								<Tr key={user.username}>
									<Td p={{ base: 2, md: 4 }}>
										<Tag colorScheme={index === 0 ? accentColor : "gray"}>
											#{index + 1}
										</Tag>
									</Td>
									<Td
										p={{ base: 2, md: 4 }}
										overflow="hidden"
										textOverflow="ellipsis"
										whiteSpace="nowrap"
									>
										{user.username}
									</Td>
									<Td
										p={{ base: 2, md: 4 }}
										isNumeric
										color={user.returnPercentage >= 0 ? "green.500" : "red.500"}
										fontWeight="700"
									>
										{formatPercent(user.returnPercentage)}
									</Td>
									<Td p={{ base: 2, md: 4 }} isNumeric>
										{formatNpr(user.portfolioValue)}
									</Td>
									<Td p={{ base: 2, md: 4 }} isNumeric>
										{formatNpr(user.profitLoss)}
									</Td>
								</Tr>
							))}
						</Tbody>
					</Table>
				</TableContainer>
			)}
		</Box>
	);
}

export default Leaderboard;
