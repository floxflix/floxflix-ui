import { DatePicker, Form, Input, InputRef, Modal, Select, notification } from "antd";
import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import dayjs, { Dayjs } from "dayjs";
import {
    CastController,
    CastMember,
    CreateCastRequest,
    UpdateCastRequest,
} from "../../../controllers";

interface ModalFormProps {
    title: string;
    open: boolean;
    okText: string;
    cancelText: string;
    member?: CastMember | null;
    setOpen: (open: boolean) => void;
    onCreated?: () => void;
    onSaved?: () => void;
}

interface CastFormValues {
    name: string;
    birth_date?: Dayjs | null;
    nationality?: string;
    gender?: string;
}

const castCtrl = new CastController();

export const CastForm: React.FC<ModalFormProps> = ({
    title,
    open,
    setOpen,
    okText,
    cancelText,
    member,
    onCreated,
    onSaved,
}) => {
    const isEdit = Boolean(member);
    const [form] = Form.useForm<CastFormValues>();
    const inputRef = useRef<InputRef>(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!open) return;

        if (member) {
            const parsedDate = member.birth_date ? dayjs(member.birth_date) : null;
            form.setFieldsValue({
                name: member.name,
                birth_date: parsedDate && parsedDate.isValid() ? parsedDate : null,
                nationality: member.nationality || "",
                gender: member.gender || undefined,
            });
        } else {
            form.resetFields();
        }
    }, [open, member, form]);

    const onClose = () => {
        form.resetFields();
        setOpen(false);
    };

    const handleSubmit = async (values: CastFormValues) => {
        setSubmitting(true);
        try {
            const name = values.name.trim();
            const birthDate = values.birth_date ? values.birth_date.format("YYYY-MM-DD") : "";
            const nationality = values.nationality?.trim() ?? "";
            const gender = values.gender ?? "";

            if (isEdit && member) {
                const payload: UpdateCastRequest = {
                    name,
                    birth_date: birthDate,
                    nationality,
                    gender,
                };

                const response = await castCtrl.updateCastById(member.id || member.uuid, payload);
                if (response.status === 200) {
                    notification.success({ message: "Cast member updated successfully" });
                    form.resetFields();
                    setOpen(false);
                    onSaved?.();
                    onCreated?.();
                }
                return;
            }

            const payload: CreateCastRequest = {
                name,
                birth_date: birthDate,
                nationality,
                gender,
            };

            const response = await castCtrl.createCast(payload);
            if (response.status === 201) {
                notification.success({ message: "Cast member created successfully" });
                form.resetFields();
                setOpen(false);
                onSaved?.();
                onCreated?.();
            }
        } catch (error) {
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : undefined;
            notification.error({
                message: isEdit ? "Failed to update cast member" : "Failed to create cast member",
                description: errorMsg || "Please review the fields and try again.",
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal
            title={title}
            open={open}
            onCancel={onClose}
            afterOpenChange={(opened) => opened && inputRef.current?.focus({ cursor: "end" })}
            width={600}
            okText={okText}
            cancelText={cancelText}
            okButtonProps={{ htmlType: "submit", loading: submitting }}
            modalRender={(dom) => (
                <Form<CastFormValues>
                    form={form}
                    layout="horizontal"
                    name="castForm"
                    labelCol={{ flex: "110px" }}
                    labelAlign="left"
                    wrapperCol={{ flex: 1 }}
                    onFinish={handleSubmit}
                >
                    {dom}
                </Form>
            )}
        >
            <Form.Item
                label="Name"
                name="name"
                rules={[
                    { required: true, whitespace: true, message: "Please input the name!" },
                ]}
            >
                <Input placeholder="Name" ref={inputRef} />
            </Form.Item>
            <Form.Item
                label="Birth Date"
                name="birth_date"
                rules={
                    isEdit
                        ? undefined
                        : [{ required: true, message: "Please select the birth date!" }]
                }
            >
                <DatePicker
                    style={{ width: "100%" }}
                    placeholder="Select birth date"
                    disabledDate={(current) => Boolean(current && current > dayjs().endOf("day"))}
                />
            </Form.Item>
            <Form.Item
                label="Nationality"
                name="nationality"
                rules={
                    isEdit
                        ? undefined
                        : [{ required: true, whitespace: true, message: "Please input the nationality!" }]
                }
            >
                <Input placeholder="Nationality" />
            </Form.Item>
            <Form.Item
                label="Gender"
                name="gender"
                rules={
                    isEdit
                        ? undefined
                        : [{ required: true, message: "Please select the gender!" }]
                }
            >
                <Select placeholder="Select gender" allowClear={isEdit}>
                    <Select.Option value="male">Male</Select.Option>
                    <Select.Option value="female">Female</Select.Option>
                    <Select.Option value="other">Other</Select.Option>
                </Select>
            </Form.Item>
        </Modal>
    );
};
