import React, { useEffect, useState } from "react";
import {
	Box,
	Button,
	Flex,
	Heading,
	SimpleGrid,
	Spinner,
	Stat,
	StatHelpText,
	StatLabel,
	StatNumber,
	Text,
	useToast,
} from "@chakra-ui/react";
import accounts from "../services/accounts.service";
import tokens from "../services/tokens.service";
import { useNavigate } from "react-router-dom";
import { PortfolioSummary } from "../types/market";
import { formatNpr, formatPercent } from "../utils/formatters";
import nepseSocket from "../services/nepseSocket.service";

function PortfolioPreview() {
	const [portfolio, setPortfolio] = useState<PortfolioSummary | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");

	const toast = useToast();
	const navigate = useNavigate();

	const loadPortfolio = () => {
		setError("");
		accounts
			.getPortfolio()
			.then((summary) => {
				setPortfolio(summary);
				setIsLoading(false);
			})
			.catch((err) => {
				setIsLoading(false);
				setError(err.message || "Unable to load portfolio");
				if (err.response && err.response.status === 401) {
					tokens.clearToken();
					toast({
						title: `You are not logged in. Redirecting to login...`,
						status: "error",
						isClosable: true,
					});
					navigate("/login");
				}
			});
	};

	useEffect(() => {
		loadPortfolio();
		const interval = window.setInterval(loadPortfolio, 30000);
		const unsubscribe = nepseSocket.onLiveUpdate(() => loadPortfolio());
		return () => {
			window.clearInterval(interval);
			unsubscribe();
		};
	}, []);

	if (isLoading) {
		return <Spinner size="lg" />;
	}

	if (error || !portfolio) {
		return (
			<Box>
				<Text color="red.400" mb={3}>
					{error || "Unable to load portfolio"}
				</Text>
				<Button size="sm" onClick={loadPortfolio}>
					Retry
				</Button>
			</Box>
		);
	}

	const isPositive = portfolio.profitLoss >= 0;

	return (
		<Box className="PortfolioPreview">
			<Flex justify="space-between" align={{ base: "start", md: "center" }} gap={3} mb={5}>
				<Box>
					<Heading size="lg">NEPSE Portfolio</Heading>
					<Text color="gray.500">Virtual trading balance and holdings in NPR</Text>
				</Box>
				<Text color="gray.500" fontWeight="600">
					Ranked by return %
				</Text>
			</Flex>
			<SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={4}>
				<Stat>
					<StatLabel>Portfolio Value</StatLabel>
					<StatNumber>{formatNpr(portfolio.portfolioValue)}</StatNumber>
					<StatHelpText color={portfolio.returnPercentage >= 0 ? "green.500" : "red.500"}>
						{formatPercent(portfolio.returnPercentage)}
					</StatHelpText>
				</Stat>
				<Stat>
					<StatLabel>Current Holdings</StatLabel>
					<StatNumber>{formatNpr(portfolio.currentValue)}</StatNumber>
					<StatHelpText>Total live market value</StatHelpText>
				</Stat>
				<Stat>
					<StatLabel>Profit / Loss</StatLabel>
					<StatNumber color={isPositive ? "green.500" : "red.500"}>
						{formatNpr(portfolio.profitLoss)}
					</StatNumber>
					<StatHelpText>Against total investment</StatHelpText>
				</Stat>
				<Stat>
					<StatLabel>Available Balance</StatLabel>
					<StatNumber>{formatNpr(portfolio.availableBalance)}</StatNumber>
					<StatHelpText>Starting {formatNpr(portfolio.startingBalance)}</StatHelpText>
				</Stat>
			</SimpleGrid>
		</Box>
	);
}

export default PortfolioPreview;
