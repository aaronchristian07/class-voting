export type Vote = "Yes" | "No";

export type SessionState = "Loading" | "Ongoing";

export interface VoteRequestDto {
    vote: Vote,
    desc: string | null,
}