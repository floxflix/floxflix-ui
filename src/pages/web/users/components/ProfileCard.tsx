import { Avatar, Button, Card, Space, Tooltip, Typography } from "antd";
import { UserOutlined, PlusOutlined, LockOutlined, EditOutlined, DeleteOutlined } from "@ant-design/icons";

const { Title } = Typography;

interface ProfileCardProps {
    id: string;
    name: string;
    icon?: React.ReactNode;
    color?: string;
    usePin?: boolean;
    isNewProfile?: boolean;
    manageMode?: boolean;
    onClick: (id: string) => void;
    onEdit?: (id: string) => void;
    onDelete?: (id: string) => void;
}

export const ProfileCard: React.FC<ProfileCardProps> = ({
    id,
    name,
    icon = <UserOutlined />,
    color = "#1890ff",
    usePin = false,
    isNewProfile = false,
    manageMode = false,
    onClick,
    onEdit,
    onDelete,
}) => {
    const cardIcon = isNewProfile ? <PlusOutlined /> : icon;
    const cardColor = isNewProfile ? "#52c41a" : color;

    return (
        <Card
            hoverable
            style={{
                width: 150,
                textAlign: "center",
                background: "rgba(45, 45, 45, 0.8)",
                borderRadius: "12px",
                backdropFilter: "blur(10px)",
                cursor: "pointer",
                transition: "all 0.3s ease",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
                transform: "scale(1)",
                position: "relative",
            }}
            className="user-card"
            onClick={() => (manageMode && !isNewProfile && onEdit ? onEdit(id) : onClick(id))}
        >
            {!isNewProfile && usePin && (
                <Tooltip title="PIN protected">
                    <LockOutlined
                        style={{
                            position: "absolute",
                            top: 10,
                            right: 10,
                            color: "#b0b0b0",
                            fontSize: 14,
                        }}
                    />
                </Tooltip>
            )}
            <Avatar
                size={80}
                icon={cardIcon}
                style={{
                    backgroundColor: cardColor,
                    marginBottom: "1rem",
                    border: "3px solid rgba(255, 255, 255, 0.2)",
                }}
            />
            <Title
                level={4}
                style={{
                    margin: 0,
                    fontSize: "1rem",
                    color: "#ffffff",
                }}
            >
                {name}
            </Title>
            {manageMode && !isNewProfile && (
                <Space style={{ marginTop: "0.75rem" }}>
                    <Tooltip title="Edit profile">
                        <Button
                            size="small"
                            icon={<EditOutlined />}
                            onClick={(e) => {
                                e.stopPropagation();
                                onEdit?.(id);
                            }}
                        />
                    </Tooltip>
                    <Tooltip title="Delete profile">
                        <Button
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete?.(id);
                            }}
                        />
                    </Tooltip>
                </Space>
            )}
        </Card>
    );
};
