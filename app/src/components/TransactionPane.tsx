import React, { useEffect, useState } from "react";
import accounts from "../services/accounts.service";
import {
	Text,
	useToast,
	Tabs,
	TabList,
	Tab,
	Stack,
	HStack,
	Spacer,
	NumberInput,
	NumberInputField,
	NumberInputStepper,
	NumberIncrementStepper,
	NumberDecrementStepper,
	Divider,
	TabPanels,
	TabPanel,
	Button,
	Center,
	Alert,
	AlertIcon,
} from "@chakra-ui/react";
import { useLocation } from "react-router-dom";
import market from "../services/market.service";
import { MarketStatus } from "../types/market";
import { formatNpr } from "../utils/formatters";

function TransactionPane(props: { symbol: string; price: number }) {
	const [shares, setShares] = useState(1);
	const [buyingPower, setBuyingPower] = useState(0);
	const [availableShares, setAvailableShares] = useState(0);
	const [isLoading, setIsLoading] = useState(false);
	const [marketStatus, setMarketStatus] = useState<MarketStatus | null>(null);

	const location = useLocation();

	const toast = useToast();

	const submitTransaction = (
		symbol: string,
		quantity: number,
		isBuy: boolean
	) => {
		setIsLoading(true);
		accounts
			.makeTransaction(symbol, quantity, isBuy ? "buy" : "sell")
			.then(() => {
				// Show success toast on successful transaction
				toast({
					title: "Transaction submitted",
					description: isBuy
						? "Bought " + quantity + " shares of " + symbol
						: "Sold " + quantity + " shares of " + symbol,
					status: "success",
				});
				// Update buying power and available shares
				accounts.getBuyingPower().then((value) => {
					setBuyingPower(value);
				});
				accounts.getAvailableShares(symbol).then((value) => {
					setAvailableShares(value);
				});
				// Turn off button spinner
				setIsLoading(false);
			})
			.catch((err) => {
				// Show error toast on failed transaction
				toast({
					title: "Error " + (isBuy ? "buying " : "selling ") + symbol,
					description: err.message,
					status: "error",
				});
				// Turn off button spinner
				setIsLoading(false);
			});
	};

	useEffect(() => {
		accounts.getBuyingPower().then((value) => {
			setBuyingPower(value);
		});

		accounts.getAvailableShares(props.symbol!).then((value) => {
			setAvailableShares(value);
		});
		market.getMarketStatus().then(setMarketStatus).catch(() => setMarketStatus(null));
	}, [location]);

	const estimatedTotal = props.price * shares;
	const isClosed = marketStatus !== null && marketStatus.status !== "Open";

	return (
		<>
			<Tabs>
				<TabList>
					<Tab>Buy {props.symbol}</Tab>
					<Tab>Sell {props.symbol}</Tab>
				</TabList>

				<Stack p="5">
					{isClosed && (
						<Alert status="warning" borderRadius="md">
							<AlertIcon />
							<Text fontSize="sm">
								Market is {marketStatus?.status}. Practice mode must be enabled for off-hours trades.
							</Text>
						</Alert>
					)}
					<HStack>
						<Text>Shares</Text>
						<Spacer />
						<NumberInput
							defaultValue={1}
							min={1}
							width="20"
							onChange={(e) => setShares(parseInt(e))}
						>
							<NumberInputField />
							<NumberInputStepper>
								<NumberIncrementStepper />
								<NumberDecrementStepper />
							</NumberInputStepper>
						</NumberInput>
					</HStack>
					<HStack>
						<Text>Current Price</Text>
						<Spacer />
						<Text>{formatNpr(props.price)}</Text>
					</HStack>
					<Spacer />
					<Divider />
					<Spacer />
					<HStack fontWeight="bold">
						<Text>Estimated Total</Text>
						<Spacer />
						<Text>{formatNpr(estimatedTotal)}</Text>
					</HStack>
				</Stack>

				<TabPanels>
					<TabPanel>
						<Button
							size="lg"
							width="100%"
							onClick={() => submitTransaction(props.symbol!, shares, true)}
							isDisabled={estimatedTotal > buyingPower}
							{...(isLoading ? { isLoading: true } : {})}
						>
							Buy
						</Button>
						<Center mt={3}>
							<Text fontWeight="bold" fontSize="sm">
								{formatNpr(buyingPower)} Buying Power Available
							</Text>
						</Center>
					</TabPanel>
					<TabPanel>
						<Button
							size="lg"
							width="100%"
							onClick={() => submitTransaction(props.symbol!, shares, false)}
							isDisabled={shares > availableShares}
							{...(isLoading ? { isLoading: true } : {})}
						>
							Sell
						</Button>
						<Center mt={3}>
							<Text fontWeight="bold" fontSize="sm">
								{availableShares} Shares Available
							</Text>
						</Center>
					</TabPanel>
				</TabPanels>
			</Tabs>
		</>
	);
}

export default TransactionPane;
