interface VoteTallyProps {
    title: string;
    yesVotes: number;
    noVotes: number;
}

const VoteTally = ({ title, yesVotes, noVotes }: VoteTallyProps) => {
    const totalVotes = yesVotes + noVotes;
    const yesPct = totalVotes > 0 ? Math.round((yesVotes / totalVotes) * 100) : 0;
    const noPct = totalVotes > 0 ? Math.round((noVotes / totalVotes) * 100) : 0;

    return (
        <section aria-label={title}>
            <h4 className="section-title">
                {title} (Total: {totalVotes})
            </h4>

            <div className="tally-list">
                <div className="tally-row">
                    <div className="tally-meta">
                        <span className="tally-label">Yes</span>
                        <span className="tally-count">
                            {yesVotes} ({yesPct}%)
                        </span>
                    </div>
                    <div className="tally-track" role="progressbar" aria-valuenow={yesPct} aria-valuemin={0} aria-valuemax={100} aria-label="Yes votes">
                        <div className="tally-fill" style={{ width: `${yesPct}%` }} />
                    </div>
                </div>

                <div className="tally-row">
                    <div className="tally-meta">
                        <span className="tally-label">No</span>
                        <span className="tally-count">
                            {noVotes} ({noPct}%)
                        </span>
                    </div>
                    <div className="tally-track" role="progressbar" aria-valuenow={noPct} aria-valuemin={0} aria-valuemax={100} aria-label="No votes">
                        <div className="tally-fill tally-fill--secondary" style={{ width: `${noPct}%` }} />
                    </div>
                </div>
            </div>

            <p className="tally-summary">
                Yes: {yesVotes} | No: {noVotes}
            </p>
        </section>
    );
};

export default VoteTally;
