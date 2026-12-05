import React, { useEffect, useState } from "react";
import { MainBlock } from "../../../components";
import { Alert, Button, Form, FormInstance, Input, Select, Space, DatePicker, Row, Col, Card, notification } from "antd";
import { UserOutlined, LockOutlined, MailOutlined, PictureOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import dayjs, { Dayjs } from "dayjs";
import {
    CreateUserRequest,
    UpdateUserRequest,
    UserAddress,
    UserProfile,
    UsersController,
} from "../../../controllers";
import { useAuth } from "../../../components/authentication/authProvider";
import {
    DEFAULT_USER_PRIVILEGES,
    normalizePrivileges,
    RolePreset,
} from "../../../utils/privileges";
import { PrivilegesSelector } from "./PrivilegesSelector";

interface UserFormValues {
    username: string;
    password?: string;
    email: string;
    avatar?: string;
    role?: string;
    privileges?: string[];
    first_name?: string;
    last_name?: string;
    date_of_birth?: Dayjs | null;
    street?: string;
    city?: string;
    country?: string;
}

interface SubmitButtonProps {
    form: FormInstance<UserFormValues>;
    loading?: boolean;
}

const SubmitButton: React.FC<React.PropsWithChildren<SubmitButtonProps>> = ({ form, loading, children }) => {
    const [submittable, setSubmittable] = useState<boolean>(false);
    const values = Form.useWatch([], form);

    useEffect(() => {
        form
            .validateFields({ validateOnly: true })
            .then(() => setSubmittable(true))
            .catch(() => setSubmittable(false));
    }, [form, values]);

    return (
        <Button type="primary" htmlType="submit" disabled={!submittable} loading={loading}>
            {children}
        </Button>
    );
};

const buildProfile = (values: UserFormValues): UserProfile | undefined => {
    const address: UserAddress = {};
    if (values.street?.trim()) address.street = values.street.trim();
    if (values.city?.trim()) address.city = values.city.trim();
    if (values.country?.trim()) address.country = values.country.trim();

    const profile: UserProfile = {};
    if (values.first_name?.trim()) profile.first_name = values.first_name.trim();
    if (values.last_name?.trim()) profile.last_name = values.last_name.trim();
    if (values.date_of_birth) profile.date_of_birth = values.date_of_birth.format("YYYY-MM-DD");
    if (Object.keys(address).length > 0) profile.address = address;

    return Object.keys(profile).length > 0 ? profile : undefined;
};

const usersController = new UsersController();

interface UserFormProps {
    userId?: string;
}

export const UserForm: React.FC<UserFormProps> = ({ userId }) => {
    const isEdit = Boolean(userId);
    const navigate = useNavigate();
    const auth = useAuth();
    const canManageRoles = auth.hasPrivilege("users:manage");
    const [form] = Form.useForm<UserFormValues>();
    const [loadingUser, setLoadingUser] = useState<boolean>(isEdit);
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [hadProfile, setHadProfile] = useState<boolean>(false);

    useEffect(() => {
        if (!userId) return;

        let active = true;
        const loadUser = async () => {
            setLoadingUser(true);
            try {
                const response = await usersController.getUser(userId);
                if (!active) return;

                const user = response.data.user;
                setHadProfile(Boolean(user.profile));
                form.setFieldsValue({
                    username: user.username,
                    email: user.email,
                    avatar: user.avatar || "",
                    role: user.role || "viewer",
                    privileges: normalizePrivileges(user.privileges),
                    first_name: user.profile?.first_name || "",
                    last_name: user.profile?.last_name || "",
                    date_of_birth: user.profile?.date_of_birth ? dayjs(user.profile.date_of_birth) : null,
                    street: user.profile?.address?.street || "",
                    city: user.profile?.address?.city || "",
                    country: user.profile?.address?.country || "",
                });
            } catch (error) {
                if (!active) return;
                const errorMsg = axios.isAxiosError(error)
                    ? error.response?.data?.message
                    : undefined;
                notification.error({
                    message: "Failed to load user.",
                    description: errorMsg || "Could not retrieve user details.",
                });
                navigate("/dashboard/users");
            } finally {
                if (active) setLoadingUser(false);
            }
        };

        loadUser();
        return () => {
            active = false;
        };
    }, [userId, form, navigate]);

    const handleApplyPreset = (preset: RolePreset) => {
        form.setFieldValue("role", preset.role);
    };

    const onFinish = async (values: UserFormValues) => {
        setSubmitting(true);
        try {
            const avatar = values.avatar?.trim();
            const profile = buildProfile(values);
            const normalizedPrivileges = normalizePrivileges(values.privileges);

            if (isEdit && userId) {
                const payload: UpdateUserRequest = {
                    username: values.username.trim(),
                    email: values.email.trim(),
                    avatar: avatar ?? "",
                };

                if (canManageRoles) {
                    payload.role = values.role || "viewer";
                    payload.privileges = normalizedPrivileges;
                }

                if (values.password && values.password.length > 0) {
                    payload.password = values.password;
                }

                if (profile) {
                    payload.profile = profile;
                } else if (hadProfile) {
                    payload.profile = {};
                }

                const response = await usersController.updateUser(userId, payload);
                if (response.status === 200) {
                    if (auth.userId && auth.userId === userId) {
                        await auth.refreshAuth();
                    }
                    notification.success({
                        message: "User updated successfully.",
                        description: `User ${payload.username} has been updated.`,
                    });
                    navigate("/dashboard/users");
                }
                return;
            }

            const createPayload: CreateUserRequest = {
                username: values.username.trim(),
                password: values.password || "",
                email: values.email.trim(),
                role: canManageRoles ? (values.role || "viewer") : "viewer",
                privileges: canManageRoles && normalizedPrivileges.length > 0
                    ? normalizedPrivileges
                    : [...DEFAULT_USER_PRIVILEGES],
            };

            const response = await usersController.createUser(createPayload);
            if (response.status === 201) {
                const createdId = response.data.id;
                if (createdId && (avatar || profile)) {
                    const extraPayload: UpdateUserRequest = {};
                    if (avatar) extraPayload.avatar = avatar;
                    if (profile) extraPayload.profile = profile;
                    try {
                        await usersController.updateUser(createdId, extraPayload);
                    } catch (updateError) {
                        const updateMsg = axios.isAxiosError(updateError)
                            ? updateError.response?.data?.message
                            : undefined;
                        notification.warning({
                            message: "User created with partial details.",
                            description: updateMsg || "User was created, but avatar/profile details could not be saved.",
                        });
                        navigate("/dashboard/users");
                        return;
                    }
                }

                notification.success({
                    message: "User created successfully.",
                    description: `User ${createPayload.username} has been created.`,
                });
                navigate("/dashboard/users");
            }
        } catch (error) {
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            notification.error({
                message: isEdit ? "User update failed." : "User creation failed.",
                description: errorMsg || "Please review the information and try again.",
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <MainBlock title={isEdit ? "Edit User" : "Add User"} showBreadcrumb={true} loading={loadingUser}>
            <Form<UserFormValues>
                form={form}
                name={isEdit ? "user_edit" : "user_create"}
                layout="vertical"
                autoComplete="off"
                initialValues={isEdit ? undefined : { role: "viewer", privileges: [...DEFAULT_USER_PRIVILEGES] }}
                onFinish={onFinish}
            >
                <Space direction="vertical" size="middle" style={{ display: "flex" }}>
                    <Row gutter={24}>
                        <Col xs={24} md={12}>
                            <Card title="Basic Information" className="mb-4">
                                <Form.Item
                                    name="username"
                                    label="Username"
                                    rules={[
                                        { required: true, message: "Please input username!" },
                                        { min: 3, message: "Username must be at least 3 characters!" },
                                        { max: 20, message: "Username cannot exceed 20 characters." },
                                        {
                                            pattern: /^[a-zA-Z0-9_]+$/,
                                            message: "Username can only contain letters, numbers, and underscores.",
                                        },
                                    ]}
                                >
                                    <Input prefix={<UserOutlined />} placeholder="Enter username" />
                                </Form.Item>
                                <Form.Item
                                    name="password"
                                    label={isEdit ? "New Password" : "Password"}
                                    rules={
                                        isEdit
                                            ? [
                                                {
                                                    validator: (_, value?: string) => {
                                                        if (!value || value.length >= 8) {
                                                            return Promise.resolve();
                                                        }
                                                        return Promise.reject(
                                                            new Error("Password must be at least 8 characters!")
                                                        );
                                                    },
                                                },
                                            ]
                                            : [
                                                { required: true, message: "Please input password!" },
                                                { min: 8, message: "Password must be at least 8 characters!" },
                                            ]
                                    }
                                >
                                    <Input.Password
                                        prefix={<LockOutlined />}
                                        placeholder={isEdit ? "Leave blank to keep current password" : "Enter password"}
                                    />
                                </Form.Item>
                                <Form.Item
                                    name="email"
                                    label="Email"
                                    rules={[
                                        { required: true, message: "Please input email!" },
                                        { type: "email", message: "Please enter a valid email!" },
                                    ]}
                                >
                                    <Input prefix={<MailOutlined />} placeholder="Enter email" />
                                </Form.Item>

                                <Form.Item
                                    name="avatar"
                                    label="Avatar URL"
                                    rules={[
                                        { type: "url", message: "Please enter a valid URL!" },
                                    ]}
                                >
                                    <Input prefix={<PictureOutlined />} placeholder="Enter avatar URL (optional)" />
                                </Form.Item>
                            </Card>
                        </Col>
                        <Col xs={24} md={12}>
                            <Card title="Role & Privileges" className="mb-4">
                                {!canManageRoles && (
                                    <Alert
                                        type="info"
                                        showIcon
                                        style={{ marginBottom: 16 }}
                                        message="Editing role and privileges requires the users:manage privilege."
                                    />
                                )}
                                <Form.Item
                                    name="role"
                                    label="Role"
                                    rules={[{ required: true, message: "Please select a role!" }]}
                                >
                                    <Select placeholder="Select role" disabled={!canManageRoles}>
                                        <Select.Option value="admin">Admin</Select.Option>
                                        <Select.Option value="user">User</Select.Option>
                                        <Select.Option value="viewer">Viewer</Select.Option>
                                    </Select>
                                </Form.Item>

                                <Form.Item
                                    name="privileges"
                                    label="Privileges"
                                    rules={[
                                        {
                                            validator: (_, value?: string[]) => {
                                                if (!canManageRoles || (Array.isArray(value) && value.length > 0)) {
                                                    return Promise.resolve();
                                                }
                                                return Promise.reject(
                                                    new Error("Please select at least one privilege!")
                                                );
                                            },
                                        },
                                    ]}
                                >
                                    <PrivilegesSelector
                                        disabled={!canManageRoles}
                                        onApplyPreset={handleApplyPreset}
                                    />
                                </Form.Item>
                            </Card>
                        </Col>
                    </Row>
                    <Card title="Profile Information (Optional)" className="mb-4">
                        <Row gutter={24}>
                            <Col xs={24} md={12}>
                                <Form.Item name="first_name" label="First Name">
                                    <Input placeholder="Enter first name" />
                                </Form.Item>
                            </Col>
                            <Col xs={24} md={12}>
                                <Form.Item name="last_name" label="Last Name">
                                    <Input placeholder="Enter last name" />
                                </Form.Item>
                            </Col>
                        </Row>
                        <Form.Item name="date_of_birth" label="Date of Birth">
                            <DatePicker
                                style={{ width: "100%" }}
                                disabledDate={(current) => Boolean(current && current > dayjs().endOf("day"))}
                            />
                        </Form.Item>
                        <Row gutter={24}>
                            <Col span={24}>
                                <Form.Item name="street" label="Street Address">
                                    <Input placeholder="Enter street address" />
                                </Form.Item>
                            </Col>
                        </Row>
                        <Row gutter={24}>
                            <Col xs={24} md={12}>
                                <Form.Item name="city" label="City">
                                    <Input placeholder="Enter city" />
                                </Form.Item>
                            </Col>
                            <Col xs={24} md={12}>
                                <Form.Item name="country" label="Country">
                                    <Input placeholder="Enter country" />
                                </Form.Item>
                            </Col>
                        </Row>
                    </Card>

                    <Form.Item>
                        <Space>
                            <SubmitButton form={form} loading={submitting}>
                                {isEdit ? "Save Changes" : "Create User"}
                            </SubmitButton>
                            {!isEdit && <Button htmlType="reset" disabled={submitting}>Reset</Button>}
                            <Button onClick={() => navigate("/dashboard/users")} disabled={submitting}>
                                Cancel
                            </Button>
                        </Space>
                    </Form.Item>
                </Space>
            </Form>
        </MainBlock>
    );
};
