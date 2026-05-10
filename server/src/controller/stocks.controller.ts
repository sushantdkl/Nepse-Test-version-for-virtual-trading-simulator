import { Request, Response } from "express";
import User from "../models/user.model";
import { IPosition } from "../models/position.model";
import { ITransaction } from "../models/transaction.model";
import {
	getHistory,
	getInsight,
	getMarketStatus,
	getRawLiveMarket,
	getStock,
	getStocks,
	searchStocks,
	validateStock,
} from "../services/nepse/marketData.service";

const practiceModeEnabled = (req: Request): boolean =>
	(process.env.ENABLE_PRACTICE_MODE || "false").toLowerCase() === "true" ||
	req.body.practiceMode === true;

const readTradeInput = (req: Request) => {
	const symbol = String(req.body.symbol || req.params.symbol || "").toUpperCase();
	const quantity = Number(req.body.quantity);
	return { symbol, quantity };
};

const validateTradeInput = (symbol: string, quantity: number): string | null => {
	if (!symbol) return "Stock symbol is required";
	if (!Number.isInteger(quantity) || quantity <= 0) {
		return "Quantity must be a positive whole number";
	}
	return null;
};

const getMarketStocks = async (_req: Request, res: Response) => {
	/*
	#swagger.tags = ['NEPSE Market']
	*/
	try {
		const [live, status] = await Promise.all([getRawLiveMarket(), getMarketStatus()]);
		res.status(200).send({
			stocks: live.data,
			status,
			source: live.source,
			success: live.success,
			lastUpdated: live.lastUpdated,
		});
	} catch (error: any) {
		res.status(500).send({
			message: error.message || "Unable to load NEPSE stocks",
		});
	}
};

const getInfo = async (req: Request, res: Response) => {
	/*
	#swagger.tags = ['NEPSE Market']
	*/
	try {
		const quote = await getStock(req.params.symbol);
		res.status(200).send(quote);
	} catch (error: any) {
		res.status(404).send({ message: error.message || "Stock not found" });
	}
};

const getHistorical = async (req: Request, res: Response) => {
	/*
	#swagger.tags = ['NEPSE Market']
	*/
	const symbol = req.params.symbol;
	const period = (req.query.period?.toString() || "1m") as
		| "1d"
		| "5d"
		| "1m"
		| "6m"
		| "YTD"
		| "1y"
		| "all";

	try {
		const historicalData = await getHistory(symbol, period);
		res.status(200).send(
			historicalData.map((point) => [
				point.timestamp,
				point.open,
				point.high,
				point.low,
				point.close,
				point.volume,
			]),
		);
	} catch (error: any) {
		res.status(500).send({
			message: error.message || `Error fetching ${symbol} historical data`,
		});
	}
};

const getStatus = async (_req: Request, res: Response) => {
	/*
	#swagger.tags = ['NEPSE Market']
	*/
	try {
		res.status(200).send(await getMarketStatus());
	} catch (error: any) {
		res.status(500).send({ message: error.message || "Unable to load market status" });
	}
};

const getPrediction = async (req: Request, res: Response) => {
	/*
	#swagger.tags = ['NEPSE Insight']
	*/
	try {
		res.status(200).send(await getInsight(req.params.symbol));
	} catch (error: any) {
		res.status(500).send({ message: error.message || "Unable to build insight" });
	}
};

const buyStock = async (req: Request, res: Response) => {
	/*
	#swagger.tags = ['NEPSE Trading']
	*/
	const { symbol, quantity } = readTradeInput(req);
	const validationError = validateTradeInput(symbol, quantity);
	if (validationError) {
		res.status(400).send({ message: validationError });
		return;
	}

	try {
		const validation = await validateStock(symbol);
		if (!validation.data.valid) {
			res.status(400).send({ message: "Invalid NEPSE stock symbol" });
			return;
		}

		const marketStatus = await getMarketStatus();
		if (!marketStatus.isOpen && !practiceModeEnabled(req)) {
			res.status(403).send({
				message:
					"NEPSE market is closed. Enable practice mode to trade outside market hours.",
				marketStatus,
			});
			return;
		}

		const data = await getStock(symbol);
		if (data.isFallback && !practiceModeEnabled(req)) {
			res.status(503).send({
				message:
					"Live NEPSE price is unavailable. Enable practice mode to trade with fallback data.",
			});
			return;
		}
		const price = data.ltp;
		if (price <= 0) {
			res.status(400).send({ message: "Live price is unavailable for this symbol" });
			return;
		}

		const user = await User.findById(req.body.userId);
		if (!user) {
			res.status(404).send({ message: "User not found" });
			return;
		}

		const totalCost = price * quantity;
		if (user.cash < totalCost) {
			res.status(400).send({ message: "Not enough NPR balance" });
			return;
		}

		user.cash -= totalCost;
		user.ledger.push({
			symbol,
			price,
			quantity,
			type: "buy",
			date: Date.now(),
			currency: "NPR",
		} as ITransaction);

		user.positions.push({
			symbol,
			quantity,
			purchasePrice: price,
			purchaseDate: Date.now(),
		} as IPosition);

		await user.save();
		res.status(200).send({
			message: "NEPSE stock was bought successfully",
			symbol,
			quantity,
			price,
			availableBalance: user.cash,
		});
	} catch (error: any) {
		res.status(500).send({ message: error.message || `Error buying ${symbol}` });
	}
};

const sellStock = async (req: Request, res: Response) => {
	/*
	#swagger.tags = ['NEPSE Trading']
	*/
	const { symbol, quantity } = readTradeInput(req);
	const validationError = validateTradeInput(symbol, quantity);
	if (validationError) {
		res.status(400).send({ message: validationError });
		return;
	}

	try {
		const validation = await validateStock(symbol);
		if (!validation.data.valid) {
			res.status(400).send({ message: "Invalid NEPSE stock symbol" });
			return;
		}

		const marketStatus = await getMarketStatus();
		if (!marketStatus.isOpen && !practiceModeEnabled(req)) {
			res.status(403).send({
				message:
					"NEPSE market is closed. Enable practice mode to trade outside market hours.",
				marketStatus,
			});
			return;
		}

		const data = await getStock(symbol);
		if (data.isFallback && !practiceModeEnabled(req)) {
			res.status(503).send({
				message:
					"Live NEPSE price is unavailable. Enable practice mode to trade with fallback data.",
			});
			return;
		}
		const price = data.ltp;
		if (price <= 0) {
			res.status(400).send({ message: "Live price is unavailable for this symbol" });
			return;
		}

		const user = await User.findById(req.body.userId);
		if (!user) {
			res.status(404).send({ message: "User not found" });
			return;
		}

		const quantityOwned = user.positions.reduce((sum, position) => {
			return position.symbol === symbol ? sum + position.quantity : sum;
		}, 0);

		if (quantityOwned < quantity) {
			res.status(400).send({ message: "Not enough shares to sell" });
			return;
		}

		user.cash += price * quantity;
		user.ledger.push({
			symbol,
			price,
			quantity,
			type: "sell",
			date: Date.now(),
			currency: "NPR",
		} as ITransaction);

		let quantityToSell = quantity;
		for (let i = 0; i < user.positions.length; i++) {
			if (user.positions[i].symbol !== symbol) continue;
			if (user.positions[i].quantity > quantityToSell) {
				user.positions[i].quantity -= quantityToSell;
				break;
			}
			quantityToSell -= user.positions[i].quantity;
			user.positions.splice(i, 1);
			i--;
		}

		await user.save();
		res.status(200).send({
			message: "NEPSE stock was sold successfully",
			symbol,
			quantity,
			price,
			availableBalance: user.cash,
		});
	} catch (error: any) {
		res.status(500).send({ message: error.message || `Error selling ${symbol}` });
	}
};

const search = async (req: Request, res: Response) => {
	/*
	#swagger.tags = ['NEPSE Market']
	*/
	const { query } = req.params;
	if (!query) {
		res.status(400).send({ message: "No query provided" });
		return;
	}

	try {
		res.status(200).send(await searchStocks(query));
	} catch (error: any) {
		res.status(500).send({ message: error.message || "Search failed" });
	}
};

export default {
	getMarketStocks,
	getInfo,
	getHistorical,
	getStatus,
	getPrediction,
	buyStock,
	sellStock,
	search,
};
