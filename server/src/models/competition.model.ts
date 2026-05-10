import { Document, Schema, model } from "mongoose";

export interface ICompetition extends Document {
	name: string;
	description: string;
	startDate: Date;
	endDate: Date;
	startingBalance: number;
	participantUserIds: string[];
	status: "scheduled" | "active" | "completed";
	createdAt: Date;
}

const CompetitionSchema = new Schema<ICompetition>({
	name: {
		type: String,
		required: true,
		trim: true,
	},
	description: {
		type: String,
		default: "",
	},
	startDate: {
		type: Date,
		required: true,
	},
	endDate: {
		type: Date,
		required: true,
	},
	startingBalance: {
		type: Number,
		required: true,
		min: 1,
	},
	participantUserIds: [String],
	status: {
		type: String,
		enum: ["scheduled", "active", "completed"],
		default: "scheduled",
	},
	createdAt: {
		type: Date,
		default: Date.now,
	},
});

const Competition = model<ICompetition>("Competition", CompetitionSchema);

export default Competition;
