import { Request, Response } from "express";
import { getNepseNews } from "../services/nepse/news.service";

const getNews = async (req: Request, res: Response) => {
	/*
	#swagger.tags = ['NEPSE News']
	*/
	try {
		const symbol = req.params.symbol || "";
		res.status(200).json(await getNepseNews(symbol));
	} catch (error: any) {
		res.status(500).json({ message: error.message || "Unable to load NEPSE news" });
	}
};

export default { getNews };
