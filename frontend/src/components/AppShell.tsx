import type { ReactNode } from "react";
import ThemeToggle from "./ThemeToggle";

interface AppShellProps {
    children: ReactNode;
    headerActions?: ReactNode;
    width?: "default" | "wide" | "narrow";
}

const AppShell = ({
    children,
    headerActions,
    width = "default",
}: AppShellProps) => {
    const mainClass =
        width === "wide"
            ? "app-main app-main--wide"
            : width === "narrow"
                ? "app-main app-main--narrow"
                : "app-main";

    return (
        <div className="app-shell">
            <header className="app-header">
                <div className="app-header-inner">
                    <span className="app-brand">
                        <span className="app-brand-mark" aria-hidden="true">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="20 6 9 17 4 12" />
                            </svg>
                        </span>
                        <span>Class Vote</span>
                    </span>
                    <div className="app-header-actions">
                        {headerActions}
                        <ThemeToggle />
                    </div>
                </div>
            </header>
            <main className={mainClass}>{children}</main>
        </div>
    );
};

export default AppShell;
