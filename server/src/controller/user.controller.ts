import User, { IUser } from "../models/user.model";
import { Request, Response } from "express";
import { fetchStockData } from "../utils/requests";

const getConfiguredStartingBalance = () =>
	Number(process.env.STARTING_BALANCE_NPR || process.env.VIRTUAL_STARTING_BALANCE_NPR || 1000000);

const getLedger = (req: Request, res: Response) => {
	/*
	#swagger.tags = ['User Data']
	*/
	User.findById(req.body.userId)
		.then((user) => {
			res.status(200).json({ ledger: user!.ledger });
		})
		.catch((err: { message: any }) => {
			res.status(500).send({ message: err.message });
		});
};

const getHoldings = (req: Request, res: Response) => {
	/*
	#swagger.tags = ['User Data']
	*/
	User.findById(req.body.userId)
		.then((user) => {
			res.status(200).json({
				positions: user!.positions,
				cash: user!.cash,
				availableBalance: user!.cash,
				startingBalance: user!.startingBalance || getConfiguredStartingBalance(),
				currency: "NPR",
			});
		})
		.catch((err: { message: any }) => {
			res.status(500).send({ message: err.message });
		});
};

export const buildPortfolio = async (user: IUser) => {
	let totalInvestment = 0;
	let currentValue = 0;
	let previousCloseValue = 0;

	const positionsBySymbol: { [key: string]: number } = {};
	user.positions.forEach((position) => {
		positionsBySymbol[position.symbol] =
			(positionsBySymbol[position.symbol] || 0) + position.quantity;
		totalInvestment += position.purchasePrice * position.quantity;
	});

	const symbols = Object.keys(positionsBySymbol);
	const quotes = await Promise.all(symbols.map((symbol) => fetchStockData(symbol)));
	const quoteBySymbol = quotes.reduce((acc: any, quote: any) => {
		acc[quote.symbol] = quote;
		return acc;
	}, {});

	quotes.forEach((quote: any) => {
		const quantity = positionsBySymbol[quote.symbol] || 0;
		currentValue += quote.ltp * quantity;
		previousCloseValue += quote.previousClose * quantity;
	});

	const positions = user.positions.map((position: any) => {
		const quote = quoteBySymbol[position.symbol];
		const investmentValue = position.purchasePrice * position.quantity;
		const positionCurrentValue = quote ? quote.ltp * position.quantity : 0;
		const profitLoss = positionCurrentValue - investmentValue;

		return {
			...position,
			...(position._doc || {}),
			...(quote || {}),
			investmentValue,
			currentValue: positionCurrentValue,
			profitLoss,
			returnPercentage:
				investmentValue > 0 ? (profitLoss / investmentValue) * 100 : 0,
		};
	});

	const startingBalance = user.startingBalance || getConfiguredStartingBalance();
	const portfolioValue = currentValue + user.cash;
	const portfolioPrevCloseValue = previousCloseValue + user.cash;
	const profitLoss = currentValue - totalInvestment;
	const returnPercentage =
		startingBalance > 0 ? ((portfolioValue - startingBalance) / startingBalance) * 100 : 0;

	return {
		totalInvestment,
		currentValue,
		portfolioValue,
		portfolioPrevCloseValue,
		profitLoss,
		returnPercentage,
		availableBalance: user.cash,
		cash: user.cash,
		startingBalance,
		currency: "NPR",
		positions,
	};
};

const getPortfolio = async (req: Request, res: Response) => {
	/*
	#swagger.tags = ['User Data']
	*/
	try {
		const user = await User.findById(req.body.userId);
		if (!user) {
			res.status(404).json({ message: "User not found" });
			return;
		}

		res.status(200).json(await buildPortfolio(user));
	} catch (err: any) {
		res.status(500).send({ message: err.message });
	}
};

const getWatchlist = (req: Request, res: Response) => {
	/*
	#swagger.tags = ['User Watchlist']
	*/
	User.findById(req.body.userId)
		.then((user) => {
			const raw = req.query.raw === "true" || req.body.raw === "true" || req.body.raw === true;
			if (raw) {
				res.status(200).json({ watchlist: user!.watchlist });
				return;
			}

			Promise.all(user!.watchlist.map((symbol) => fetchStockData(symbol)))
				.then((values) => {
					res.status(200).json({ watchlist: values });
				})
				.catch((err) => {
					res.status(500).send({ message: err.message });
				});
		})
		.catch((err: { message: any }) => {
			res.status(500).send({ message: err.message });
		});
};

const addToWatchlist = (req: Request, res: Response) => {
	/*
	#swagger.tags = ['User Watchlist']
	*/
	const symbol = req.params.symbol.toUpperCase();
	User.findById(req.body.userId)
		.then((user) => {
			if (user!.watchlist.includes(symbol)) {
				res.status(400).json({ message: "Already in watchlist" });
			} else {
				user!.watchlist.push(symbol);
				user!.save();
				res.status(200).json({ message: "Added to watchlist" });
			}
		})
		.catch((err: { message: any }) => {
			res.status(500).send({ message: err.message });
		});
};

const removeFromWatchlist = (req: Request, res: Response) => {
	/*
	#swagger.tags = ['User Watchlist']
	*/
	const symbolToRemove = req.params.symbol.toUpperCase();
	User.findById(req.body.userId)
		.then((user) => {
			if (user!.watchlist.includes(symbolToRemove)) {
				user!.watchlist = user!.watchlist.filter(
					(symbol) => symbol !== symbolToRemove,
				);
				user!.save();
				res.status(200).json({ message: "Removed from watchlist" });
			} else {
				res.status(400).json({ message: "Not in watchlist" });
			}
		})
		.catch((err: { message: any }) => {
			res.status(500).send({ message: err.message });
		});
};

export default {
	getLedger,
	getHoldings,
	getPortfolio,
	getWatchlist,
	addToWatchlist,
	removeFromWatchlist,
};
