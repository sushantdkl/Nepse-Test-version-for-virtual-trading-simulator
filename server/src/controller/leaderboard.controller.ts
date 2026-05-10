import { Request, Response } from "express";
import User from "../models/user.model";
import { buildPortfolio } from "./user.controller";

import NodeCache from "node-cache";
const cache = new NodeCache({ stdTTL: 60 });

export interface LeaderboardEntry {
	username: string;
	value: number;
	portfolioValue: number;
	startingBalance: number;
	returnPercentage: number;
	profitLoss: number;
	rankBasis: "returnPercentage";
}

export const buildLeaderboard = async (limit = 25): Promise<LeaderboardEntry[]> => {
	const users = await User.find({}, { username: 1, positions: 1, cash: 1, startingBalance: 1 });
	const entries = await Promise.all(
		users.map(async (user) => {
			const portfolio = await buildPortfolio(user);
			return {
				username: user.username,
				value: portfolio.portfolioValue,
				portfolioValue: portfolio.portfolioValue,
				startingBalance: portfolio.startingBalance,
				returnPercentage: portfolio.returnPercentage,
				profitLoss: portfolio.portfolioValue - portfolio.startingBalance,
				rankBasis: "returnPercentage" as const,
			};
		}),
	);

	return entries
		.sort((a, b) => b.returnPercentage - a.returnPercentage)
		.slice(0, limit);
};

const getLeaderboard = (_req: Request, res: Response) => {
	/*
	#swagger.tags = ['Leaderboard']
	*/
	if (cache.has("leaderboard")) {
		res.status(200).send({ users: cache.get("leaderboard") });
		return;
	}

	buildLeaderboard()
		.then((users) => {
			cache.set("leaderboard", users);
			res.status(200).send({ users });
		})
		.catch((err: { message: any }) => {
			res.status(500).send({ message: err.message });
		});
};

export default { getLeaderboard };
