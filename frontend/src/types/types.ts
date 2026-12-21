export type Vote = "Yes" | "No";

export type SessionState = "Loading" | "Ongoing";

export interface VoteRequestDto {
    vote: Vote,
}

export interface CommentRequestDto {
    text: string,
}

export interface Comment {
    voterId: string,
    text: string,
    createdAt: string,
};