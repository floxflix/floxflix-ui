import { Button, Flex, Layout, Modal, Result, Space, Spin, Typography, message } from "antd";
import { Content } from "antd/es/layout/layout";
import {
    DashboardOutlined,
    LogoutOutlined,
    PlayCircleOutlined,
    SettingOutlined,
    UserOutlined,
} from "@ant-design/icons";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { Viewer, ViewersController } from "../../../controllers";
import { CreateProfileModal, ProfileCard } from "./components";
import { clearActiveViewer, getActiveViewerId, setActiveViewer } from "../../../utils/viewer";
import { useAuth } from "../../../components/authentication/authProvider";

const { Title, Text } = Typography;

const viewersController = new ViewersController();

export const Users: React.FC = () => {
    const navigate = useNavigate();
    const { logout, hasPrivilege, canAccessDashboard } = useAuth();

    const canReadViewers = hasPrivilege("viewer:read");
    const canCreateViewer = hasPrivilege("viewer:write");
    const canUpdateViewer = hasPrivilege("viewer:update");
    const canDeleteViewer = hasPrivilege("viewer:delete");
    const canManageViewers = canUpdateViewer || canDeleteViewer;
    const canWatchCatalog = hasPrivilege("catalog:read");

    const [viewers, setViewers] = useState<Viewer[]>([]);
    const [loading, setLoading] = useState(canReadViewers);
    const [loggingOut, setLoggingOut] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingViewer, setEditingViewer] = useState<Viewer | null>(null);
    const [manageMode, setManageMode] = useState(false);

    const fetchViewers = useCallback(async () => {
        if (!canReadViewers) {
            setViewers([]);
            setLoading(false);
            return;
        }
        try {
            setLoading(true);
            const response = await viewersController.listViewers();
            setViewers(Array.isArray(response.data) ? response.data : []);
        } catch (error) {
            console.error("Error fetching viewers:", error);
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            message.error(errorMsg || "Failed to load profiles");
        } finally {
            setLoading(false);
        }
    }, [canReadViewers]);

    useEffect(() => {
        fetchViewers();
    }, [fetchViewers]);

    useEffect(() => {
        if (!canManageViewers && manageMode) {
            setManageMode(false);
        }
    }, [canManageViewers, manageMode]);

    const handleUserClick = useCallback((userId: string) => {
        try {
            if (userId === "new") {
                if (!canCreateViewer) return;
                setEditingViewer(null);
                setModalVisible(true);
                return;
            }

            const selectedViewer = viewers.find((v) => v.id === userId || v.uuid === userId);

            if (!selectedViewer) {
                console.error(`User with id ${userId} not found`);
                return;
            }

            if (selectedViewer.status?.toLowerCase() === "inactive") {
                message.warning("This profile is currently inactive.");
                return;
            }

            setActiveViewer(selectedViewer);

            if (!canWatchCatalog) {
                message.warning("Your account does not have permission to browse the catalog.");
                return;
            }

            navigate("/web/catalog");
        } catch (error) {
            console.error("Error handling user selection:", error);
            message.error("Error selecting profile");
        }
    }, [viewers, navigate, canCreateViewer, canWatchCatalog]);

    const handleEditViewer = useCallback(async (viewerId: string) => {
        if (!canUpdateViewer) return;
        const target = viewers.find((v) => v.id === viewerId || v.uuid === viewerId);
        if (!target) return;

        setEditingViewer(target);
        setModalVisible(true);

        try {
            const response = await viewersController.getViewer(target.uuid || target.id);
            if (response.data) {
                setEditingViewer(response.data);
            }
        } catch (error) {
            console.error("Error refreshing viewer details:", error);
        }
    }, [viewers, canUpdateViewer]);

    const handleDeleteViewer = useCallback((viewerId: string) => {
        if (!canDeleteViewer) return;
        const target = viewers.find((v) => v.id === viewerId || v.uuid === viewerId);
        if (!target) return;

        const targetId = target.uuid || target.id;
        Modal.confirm({
            title: "Delete Profile",
            content: <span>Are you sure you want to delete profile <b>{target.name}</b>?</span>,
            okText: "Delete",
            okButtonProps: { danger: true },
            onOk: async () => {
                try {
                    const response = await viewersController.deleteViewer(targetId);
                    if (response.status === 200) {
                        if (getActiveViewerId() === targetId) {
                            clearActiveViewer();
                        }
                        message.success(`Profile ${target.name} deleted successfully`);
                        await fetchViewers();
                    } else {
                        message.error(`Failed to delete profile ${target.name}`);
                    }
                } catch (error) {
                    const errorMsg = axios.isAxiosError(error)
                        ? error.response?.data?.message
                        : undefined;
                    message.error(errorMsg || `Failed to delete profile ${target.name}`);
                }
            },
        });
    }, [viewers, fetchViewers, canDeleteViewer]);

    const handleModalCancel = () => {
        setModalVisible(false);
        setEditingViewer(null);
    };

    const handleModalSuccess = (mode: "create" | "edit") => {
        message.success(
            mode === "edit"
                ? "Profile updated successfully!"
                : "Profile created successfully!"
        );
        fetchViewers();
    };

    const handleLogout = useCallback(async () => {
        try {
            setLoggingOut(true);
            clearActiveViewer();
            await logout();
        } catch (error) {
            console.error("Logout failed:", error);
            message.error("Failed to logout");
        } finally {
            setLoggingOut(false);
        }
    }, [logout]);

    return (
        <Layout
            style={{
                position: "relative",
                minHeight: "100vh",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
            }}
        >
            <div style={{ position: "absolute", top: "1.5rem", right: "1.5rem" }}>
                <Space>
                    {canAccessDashboard && (
                        <Link to="/dashboard/home">
                            <Button ghost icon={<DashboardOutlined />}>
                                Dashboard
                            </Button>
                        </Link>
                    )}
                    <Button
                        ghost
                        danger
                        icon={<LogoutOutlined />}
                        loading={loggingOut}
                        onClick={handleLogout}
                    >
                        Logout
                    </Button>
                </Space>
            </div>

            <Content style={{ padding: "4.5rem 2rem 2rem", maxWidth: "800px", width: "100%" }}>
                {!canReadViewers ? (
                    <Result
                        status="403"
                        title={<span style={{ color: "#ffffff" }}>Viewer Profiles Unavailable</span>}
                        subTitle={
                            <span style={{ color: "#b0b0b0" }}>
                                Your account does not have the viewer:read privilege to access viewer profiles.
                            </span>
                        }
                        extra={
                            <Space>
                                {canWatchCatalog && (
                                    <Link to="/web/catalog">
                                        <Button type="primary" icon={<PlayCircleOutlined />}>
                                            Browse Catalog
                                        </Button>
                                    </Link>
                                )}
                                {canAccessDashboard && (
                                    <Link to="/dashboard/home">
                                        <Button icon={<DashboardOutlined />}>
                                            Open Dashboard
                                        </Button>
                                    </Link>
                                )}
                            </Space>
                        }
                    />
                ) : (
                    <>
                        <div style={{ textAlign: "center", marginBottom: "3rem" }}>
                            <Title
                                level={1}
                                style={{
                                    marginBottom: "1rem",
                                    fontSize: "2.5rem",
                                    fontWeight: "bold",
                                    color: "#ffffff",
                                }}
                            >
                                {manageMode ? "Manage Profiles" : "Who's watching?"}
                            </Title>
                            <Text style={{ color: "#b0b0b0", fontSize: "1.1rem" }}>
                                {manageMode
                                    ? "Edit or remove your viewer profiles"
                                    : "Select your profile to continue"}
                            </Text>
                        </div>

                        {loading ? (
                            <div style={{ textAlign: "center", padding: "2rem" }}>
                                <Spin size="large" />
                                <div style={{ marginTop: "1rem", color: "#b0b0b0" }}>
                                    Loading profiles...
                                </div>
                            </div>
                        ) : (
                            <>
                                <Flex
                                    gap="large"
                                    justify="center"
                                    align="center"
                                    wrap="wrap"
                                    style={{ maxWidth: "660px", margin: "0 auto" }}
                                >
                                    {viewers.map((viewer) => (
                                        <ProfileCard
                                            key={viewer.uuid || viewer.id}
                                            id={viewer.uuid || viewer.id}
                                            name={viewer.name}
                                            icon={<UserOutlined />}
                                            color={viewer.color}
                                            usePin={viewer.use_pin}
                                            status={viewer.status}
                                            maxMaturityRating={viewer.max_maturity_rating}
                                            manageMode={manageMode}
                                            canEdit={canUpdateViewer}
                                            canDelete={canDeleteViewer}
                                            onClick={handleUserClick}
                                            onEdit={handleEditViewer}
                                            onDelete={handleDeleteViewer}
                                        />
                                    ))}

                                    {canCreateViewer && (
                                        <ProfileCard
                                            id="new"
                                            name="New Profile"
                                            isNewProfile={true}
                                            onClick={handleUserClick}
                                        />
                                    )}
                                </Flex>

                                {viewers.length === 0 && !canCreateViewer && (
                                    <div style={{ textAlign: "center", marginTop: "1rem" }}>
                                        <Text style={{ color: "#b0b0b0" }}>
                                            No viewer profiles found for your account.
                                        </Text>
                                    </div>
                                )}

                                {canManageViewers && viewers.length > 0 && (
                                    <div style={{ textAlign: "center", marginTop: "2.5rem" }}>
                                        <Button
                                            type={manageMode ? "primary" : "default"}
                                            ghost={!manageMode}
                                            icon={<SettingOutlined />}
                                            onClick={() => setManageMode((prev) => !prev)}
                                        >
                                            {manageMode ? "Done" : "Manage Profiles"}
                                        </Button>
                                    </div>
                                )}
                            </>
                        )}
                    </>
                )}
            </Content>

            {(canCreateViewer || canUpdateViewer) && (
                <CreateProfileModal
                    visible={modalVisible}
                    viewer={editingViewer}
                    onCancel={handleModalCancel}
                    onSuccess={handleModalSuccess}
                />
            )}
        </Layout>
    );
};
