import type { Comment } from "../types/types";

interface CommentListProps {
    comments: Record<string, Comment>;
}

const CommentList = ({ comments }: CommentListProps) => {
    const list = Object.values(comments).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
    );

    if (list.length === 0) {
        return <p>No comments published yet.</p>;
    }

    return (
        <>
            {list.map((el) => (
                <div key={el.voterId} id={el.voterId}>
                    <p><u>{el.voterId}</u></p>
                    <p>{el.text}</p>
                    <p><i>Created at: {el.createdAt}</i></p>
                </div>
            ))}
        </>
    );
};

export default CommentList;
