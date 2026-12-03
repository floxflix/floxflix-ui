import { Button, Flex, Layout, Modal, Spin, Typography, message } from "antd";
import { Content } from "antd/es/layout/layout";
import { SettingOutlined, UserOutlined } from "@ant-design/icons";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Viewer, ViewersController } from "../../../controllers";
import { CreateProfileModal, ProfileCard } from "./components";

const { Title, Text } = Typography;

const viewersController = new ViewersController();

export const Users: React.FC = () => {
    const navigate = useNavigate();

    const [viewers, setViewers] = useState<Viewer[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingViewer, setEditingViewer] = useState<Viewer | null>(null);
    const [manageMode, setManageMode] = useState(false);

    const fetchViewers = useCallback(async () => {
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
    }, []);

    useEffect(() => {
        fetchViewers();
    }, [fetchViewers]);

    const handleUserClick = useCallback((userId: string) => {
        try {
            if (userId === "new") {
                setEditingViewer(null);
                setModalVisible(true);
                return;
            }

            const selectedViewer = viewers.find((v) => v.id === userId || v.uuid === userId);

            if (!selectedViewer) {
                console.error(`User with id ${userId} not found`);
                return;
            }

            localStorage.setItem("username", selectedViewer.name);
            localStorage.setItem("viewer_uuid", selectedViewer.uuid || selectedViewer.id);
            navigate("/web/catalog");
        } catch (error) {
            console.error("Error handling user selection:", error);
            message.error("Error selecting profile");
        }
    }, [viewers, navigate]);

    const handleEditViewer = useCallback((viewerId: string) => {
        const target = viewers.find((v) => v.id === viewerId || v.uuid === viewerId);
        if (!target) return;
        setEditingViewer(target);
        setModalVisible(true);
    }, [viewers]);

    const handleDeleteViewer = useCallback((viewerId: string) => {
        const target = viewers.find((v) => v.id === viewerId || v.uuid === viewerId);
        if (!target) return;

        Modal.confirm({
            title: "Delete Profile",
            content: <span>Are you sure you want to delete profile <b>{target.name}</b>?</span>,
            okText: "Delete",
            okButtonProps: { danger: true },
            onOk: async () => {
                try {
                    const response = await viewersController.deleteViewer(target.uuid || target.id);
                    if (response.status === 200) {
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
    }, [viewers, fetchViewers]);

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

    return (
        <Layout
            style={{
                minHeight: "100vh",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                background: "linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)",
            }}
        >
            <Content style={{ padding: "2rem", maxWidth: "800px", width: "100%" }}>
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
                                    manageMode={manageMode}
                                    onClick={handleUserClick}
                                    onEdit={handleEditViewer}
                                    onDelete={handleDeleteViewer}
                                />
                            ))}

                            <ProfileCard
                                id="new"
                                name="New Profile"
                                isNewProfile={true}
                                onClick={handleUserClick}
                            />
                        </Flex>

                        {viewers.length > 0 && (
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
            </Content>

            <CreateProfileModal
                visible={modalVisible}
                viewer={editingViewer}
                onCancel={handleModalCancel}
                onSuccess={handleModalSuccess}
            />
        </Layout>
    );
};
