import React, { useCallback, useEffect, useState } from "react";
import { DeleteOutlined, EditOutlined, PlusSquareOutlined, ReloadOutlined, UserOutlined } from "@ant-design/icons";
import { MainBlock, SearchTable } from "../../../components";
import { Avatar, Button, message, Modal, Space, Tag, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import { Link } from "react-router-dom";
import axios from "axios";
import dayjs from "dayjs";
import { User, UsersController } from "../../../controllers";

interface UserRow extends User {
    key: string;
}

const usersCtrl = new UsersController();

export const UsersList: React.FC = () => {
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
            render: (privileges?: string[]) => (
                <Space size={[4, 4]} wrap style={{ maxWidth: 240 }}>
                    {(privileges || []).map((privilege) => (
                        <Tag key={privilege} color="cyan" style={{ marginInlineEnd: 0 }}>
                            {privilege}
                        </Tag>
                    ))}
                </Space>
            ),
        },
        {
            title: "Role",
            dataIndex: "role",
            key: "role",
            render: (role?: string) => {
                const displayRole = role || "user";
                return (
                    <Tag color={displayRole === "admin" ? "purple" : "gold"}>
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
        {
            title: "Action",
            key: "action",
            render: (_, record) => (
                <Space>
                    <Tooltip title="Edit">
                        <Link to={`/dashboard/users/edit/${record.id}`}>
                            <Button
                                type="default"
                                size="small"
                                icon={<EditOutlined />}
                            />
                        </Link>
                    </Tooltip>
                    <Tooltip title="Delete">
                        <Button
                            type="default"
                            size="small"
                            icon={<DeleteOutlined />}
                            onClick={() => handleDelete(record)}
                            danger
                        />
                    </Tooltip>
                </Space>
            ),
        },
    ];

    return (
        <MainBlock
            title="Users"
            loading={loading}
            button={
                <Space>
                    <Link to="/dashboard/users/add">
                        <Button type="primary" size="middle" icon={<PlusSquareOutlined />}>
                            Add
                        </Button>
                    </Link>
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
