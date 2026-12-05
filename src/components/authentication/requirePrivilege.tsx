import React from "react";
import { Button, Result } from "antd";
import { Link } from "react-router-dom";
import { useAuth } from "./authProvider";
import { hasAnyPrivilege, hasPrivilege, PrivilegeScope } from "../../utils/privileges";

interface RequirePrivilegeProps {
    scope?: PrivilegeScope | string;
    anyOf?: readonly (PrivilegeScope | string)[];
    children: React.ReactNode;
}

export const RequirePrivilege: React.FC<RequirePrivilegeProps> = ({
    scope,
    anyOf,
    children,
}) => {
    const { privileges, canAccessDashboard } = useAuth();

    const allowed = anyOf
        ? hasAnyPrivilege(privileges, anyOf)
        : hasPrivilege(privileges, scope);

    if (!allowed) {
        const fallbackPath = canAccessDashboard ? "/dashboard/home" : "/";
        const fallbackLabel = canAccessDashboard ? "Back to Dashboard" : "Back to Viewer";

        return (
            <div style={{ padding: "48px 24px", display: "flex", justifyContent: "center" }}>
                <Result
                    status="403"
                    title="403"
                    subTitle="You do not have permission to access this page."
                    extra={
                        <Link to={fallbackPath}>
                            <Button type="primary">{fallbackLabel}</Button>
                        </Link>
                    }
                />
            </div>
        );
    }

    return <>{children}</>;
};
