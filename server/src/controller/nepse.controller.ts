import { Request, Response } from "express";
import {
	getRawCompanies,
	getRawHealth,
	getRawIndex,
	getRawLiveMarket,
	getRawPriceVolume,
	getRawSummary,
	getRawTopGainers,
	getRawTopLosers,
	getStockSuggestions,
	validateStock,
} from "../services/nepse/marketData.service";

const sendResult = (res: Response, result: any) => {
	res.status(result.success ? 200 : 503).json(result);
};

const safeRoute =
	(handler: (req: Request) => Promise<any>) =>
	async (req: Request, res: Response) => {
		try {
			sendResult(res, await handler(req));
		} catch (error: any) {
			res.status(503).json({
				success: false,
				source: "unavailable",
				data: null,
				lastUpdated: new Date().toISOString(),
				error: error?.message || "NEPSE API route failed",
			});
		}
	};

export default {
	health: safeRoute(() => getRawHealth()),
	summary: safeRoute(() => getRawSummary()),
	live: safeRoute(() => getRawLiveMarket()),
	priceVolume: safeRoute(() => getRawPriceVolume()),
	topGainers: safeRoute(() => getRawTopGainers()),
	topLosers: safeRoute(() => getRawTopLosers()),
	companies: safeRoute(() => getRawCompanies()),
	index: safeRoute(() => getRawIndex()),
	validate: safeRoute((req) => validateStock(req.params.symbol)),
	suggestions: safeRoute((req) => getStockSuggestions(req.params.symbol)),
};
