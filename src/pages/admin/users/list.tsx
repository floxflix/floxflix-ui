import React, { useCallback, useEffect, useState } from "react";
import { DeleteOutlined, EditOutlined, PlusSquareOutlined, ReloadOutlined, SmileOutlined, UserOutlined } from "@ant-design/icons";
import { MainBlock, SearchTable } from "../../../components";
import { Avatar, Button, message, Modal, Space, Tag, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import { Link } from "react-router-dom";
import axios from "axios";
import dayjs from "dayjs";
import { User, UsersController } from "../../../controllers";
import { useAuth } from "../../../components/authentication/authProvider";
import { ADMIN_WILDCARD, normalizePrivileges } from "../../../utils/privileges";

interface UserRow extends User {
    key: string;
}

const usersCtrl = new UsersController();

export const UsersList: React.FC = () => {
    const { hasPrivilege } = useAuth();
    const canCreate = hasPrivilege("users:write");
    const canUpdate = hasPrivilege("users:update");
    const canDelete = hasPrivilege("users:delete");
    const [dataSource, setDataSource] = useState<UserRow[]>([]);
    const [loading, setLoading] = useState<boolean>(false);

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        try {
            const response = await usersCtrl.listUsers();
            const users = Array.isArray(response.data) ? response.data : [];
            setDataSource(users.map((item) => ({
                ...item,
                key: item.id,
            })));
        } catch (error) {
            console.error("Failed to fetch users:", error);
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            message.error(errorMsg || "Failed to fetch users");
        } finally {
            setLoading(false);
        }
    }, []);

    const handleDelete = useCallback((record: UserRow) => {
        Modal.confirm({
            title: "Delete User",
            content: <span>Are you sure you want to delete user <b>{record.username}</b>?</span>,
            okText: "Delete",
            okButtonProps: { danger: true },
            onOk: async () => {
                try {
                    const response = await usersCtrl.deleteUser(record.id);
                    if (response.status === 200) {
                        message.success(`User ${record.username} deleted successfully`);
                        await fetchUsers();
                    } else {
                        message.error(`Error deleting user ${record.username}`);
                    }
                } catch (error) {
                    const errorMsg = axios.isAxiosError(error)
                        ? error.response?.data?.message
                        : undefined;
                    message.error(errorMsg || `Error deleting user ${record.username}`);
                }
            },
        });
    }, [fetchUsers]);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const columns: ColumnsType<UserRow> = [
        {
            title: "ID",
            dataIndex: "id",
            key: "id",
        },
        {
            title: "Username",
            dataIndex: "username",
            key: "username",
            render: (username: string, record: UserRow) => (
                <Space>
                    <Avatar
                        size="small"
                        src={record.avatar || undefined}
                        icon={<UserOutlined />}
                    />
                    <span>{username}</span>
                </Space>
            ),
        },
        {
            title: "Email",
            dataIndex: "email",
            key: "email",
        },
        {
            title: "Privileges",
            dataIndex: "privileges",
            key: "privileges",
            render: (privileges?: string[]) => {
                const normalized = normalizePrivileges(privileges);
                if (normalized.length === 0) {
                    return <span>-</span>;
                }
                if (normalized.includes(ADMIN_WILDCARD)) {
                    return <Tag color="purple">All (*)</Tag>;
                }
                const maxVisible = 4;
                const visible = normalized.slice(0, maxVisible);
                const hidden = normalized.slice(maxVisible);
                return (
                    <Space size={[4, 4]} wrap style={{ maxWidth: 260 }}>
                        {visible.map((privilege) => (
                            <Tag
                                key={privilege}
                                color={privilege.endsWith(":*") ? "geekblue" : "cyan"}
                                style={{ marginInlineEnd: 0 }}
                            >
                                {privilege}
                            </Tag>
                        ))}
                        {hidden.length > 0 && (
                            <Tooltip title={hidden.join(", ")}>
                                <Tag style={{ marginInlineEnd: 0 }}>+{hidden.length} more</Tag>
                            </Tooltip>
                        )}
                    </Space>
                );
            },
        },
        {
            title: "Role",
            dataIndex: "role",
            key: "role",
            render: (role?: string) => {
                const displayRole = role || "user";
                const color =
                    displayRole === "admin"
                        ? "purple"
                        : displayRole === "user"
                            ? "blue"
                            : "gold";
                return (
                    <Tag color={color}>
                        {displayRole}
                    </Tag>
                );
            },
        },
        {
            title: "Created",
            dataIndex: "created_at",
            key: "created_at",
            render: (createdAt?: string) =>
                createdAt ? dayjs(createdAt).format("YYYY-MM-DD") : "-",
        },
        ...(canUpdate || canDelete
            ? [
                {
                    title: "Action",
                    key: "action",
                    render: (_: unknown, record: UserRow) => (
                        <Space>
                            <Tooltip title="Viewers">
                                <Link to={`/dashboard/users/${record.id}/viewers`}>
                                    <Button
                                        type="default"
                                        size="small"
                                        icon={<SmileOutlined />}
                                    />
                                </Link>
                            </Tooltip>
                            {canUpdate && (
                                <Tooltip title="Edit">
                                    <Link to={`/dashboard/users/edit/${record.id}`}>
                                        <Button
                                            type="default"
                                            size="small"
                                            icon={<EditOutlined />}
                                        />
                                    </Link>
                                </Tooltip>
                            )}
                            {canDelete && (
                                <Tooltip title="Delete">
                                    <Button
                                        type="default"
                                        size="small"
                                        icon={<DeleteOutlined />}
                                        onClick={() => handleDelete(record)}
                                        danger
                                    />
                                </Tooltip>
                            )}
                        </Space>
                    ),
                },
            ]
            : []),
    ];

    return (
        <MainBlock
            title="Users"
            loading={loading}
            button={
                <Space>
                    {canCreate && (
                        <Link to="/dashboard/users/add">
                            <Button type="primary" size="middle" icon={<PlusSquareOutlined />}>
                                Add
                            </Button>
                        </Link>
                    )}
                    <Button
                        type="default"
                        size="middle"
                        icon={<ReloadOutlined />}
                        onClick={fetchUsers}
                        loading={loading}
                    />
                </Space>
            }
        >
            <SearchTable columns={columns} dataSource={dataSource} />
        </MainBlock>
    );
};
