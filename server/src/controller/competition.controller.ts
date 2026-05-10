import { Request, Response } from "express";
import Competition from "../models/competition.model";
import { buildLeaderboard } from "./leaderboard.controller";

const resolveStatus = (startDate: Date, endDate: Date) => {
	const now = Date.now();
	if (now < startDate.getTime()) return "scheduled";
	if (now > endDate.getTime()) return "completed";
	return "active";
};

const defaultCompetition = () => {
	const startDate = new Date(process.env.DEFAULT_COMPETITION_START_DATE || Date.now());
	const endDate = new Date(
		process.env.DEFAULT_COMPETITION_END_DATE ||
			new Date(startDate.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString(),
	);

	return {
		_id: "default-nepse-paper-league",
		name: "NEPSE Rocket Paper Trading League",
		description:
			"Default simulator competition ranked by portfolio return percentage.",
		startDate,
		endDate,
		startingBalance: Number(
			process.env.STARTING_BALANCE_NPR ||
				process.env.VIRTUAL_STARTING_BALANCE_NPR ||
				1000000,
		),
		status: resolveStatus(startDate, endDate),
	};
};

const getCompetitions = async (_req: Request, res: Response) => {
	/*
	#swagger.tags = ['Competitions']
	*/
	try {
		const stored = await Competition.find({}).sort({ startDate: -1 }).lean();
		const competitions = stored.length > 0 ? stored : [defaultCompetition()];
		const leaderboard = await buildLeaderboard(25);

		res.status(200).send({
			competitions: competitions.map((competition: any) => {
				const status = resolveStatus(
					new Date(competition.startDate),
					new Date(competition.endDate),
				);
				const winner =
					status === "completed" && leaderboard.length > 0 ? leaderboard[0] : null;

				return {
					...competition,
					status,
					leaderboard,
					winner,
					rankBasis: "returnPercentage",
				};
			}),
		});
	} catch (error: any) {
		res.status(500).send({
			message: error.message || "Unable to load competitions",
		});
	}
};

export default { getCompetitions };
