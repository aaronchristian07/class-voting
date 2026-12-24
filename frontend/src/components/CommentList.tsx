import type { Comment } from "../types/types";

interface CommentListProps {
    comments: Record<string, Comment>;
}

const CommentList = ({ comments }: CommentListProps) => {
    const list = Object.values(comments).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
    );

    return (
        <section className="stack" aria-label="Comments">
            <h3 className="section-title">
                Notes {list.length > 0 ? `(${list.length})` : ""}
            </h3>

            {list.length === 0 ? (
                <div className="empty-state">
                    No comments published yet. Share a short note with the class above.
                </div>
            ) : (
                <div className="comment-list">
                    {list.map((el) => (
                        <article key={el.voterId} id={el.voterId} className="comment-item">
                            <div className="comment-meta">
                                <span className="comment-author">{el.voterId}</span>
                                <span className="comment-time">Created at: {el.createdAt}</span>
                            </div>
                            <p className="comment-body">{el.text}</p>
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
};

export default CommentList;
