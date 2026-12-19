import { z } from "zod";
import { offsetPaginationSchema } from "./pagination.schema";
import { positiveDecimalSchema } from "./money.schema";

export const joinTournamentParamsSchema = z.object({
  id: z.string().min(1, "Tournament ID is required"),
});

export type JoinTournamentParams = z.infer<typeof joinTournamentParamsSchema>;

export const tournamentModeSchema = z.preprocess(
  (value) => (typeof value === "string" ? value.toUpperCase() : value),
  z.enum(["UP_DOWN", "LEGENDS"]),
);

export const tournamentStatusSchema = z.preprocess(
  (value) => (typeof value === "string" ? value.toUpperCase() : value),
  z.enum(["UPCOMING", "ACTIVE", "COMPLETED", "CANCELLED"]),
);

/**
 * Query params for GET /api/tournaments.
 * Supports mode and/or status filters with shared offset pagination.
 *
 * The mode and status filters are case-insensitive (`?status=active` works)
 * and are normalised to their canonical upper-case form, so the service layer
 * only ever sees the persisted enum values.
 */
export const tournamentListQuerySchema = offsetPaginationSchema.extend({
  mode: tournamentModeSchema.optional(),
  status: tournamentStatusSchema.optional(),
});

export type TournamentListQuery = z.infer<typeof tournamentListQuerySchema>;

/**
 * Body for POST /api/tournaments. entryFee and prizePool use the shared
 * positive-decimal schema, so a zero or negative fee fails here with a 400
 * instead of reaching the service. Unknown fields pass through untouched.
 */
export const createTournamentSchema = z
  .looseObject({
    name: z.string().min(1, "Tournament name is required"),
    description: z.string(),
    mode: tournamentModeSchema,
    entryFee: positiveDecimalSchema("entryFee"),
    prizePool: positiveDecimalSchema("prizePool"),
    maxParticipants: z
      .number()
      .int("maxParticipants must be a whole number")
      .min(1, "maxParticipants must be at least 1"),
    startTime: z.union([z.string().min(1), z.date()]),
    endTime: z.union([z.string().min(1), z.date()]),
    rounds: z
      .number()
      .int("rounds must be a whole number")
      .min(1, "rounds must be at least 1"),
  })
  .refine((data) => new Date(data.endTime) > new Date(data.startTime), {
    message: "endTime must be after startTime",
    path: ["endTime"],
  });

export type CreateTournamentInput = z.infer<typeof createTournamentSchema>;
