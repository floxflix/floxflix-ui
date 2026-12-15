import { Checkbox, Form, Input, InputRef, Modal, notification } from "antd";
import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Genre, GenreRequest, GenresController } from "../../../controllers";

interface ModalFormProps {
    title: string;
    open: boolean;
    okText: string;
    cancelText: string;
    genre?: Genre | null;
    setOpen: (open: boolean) => void;
    onCreated?: () => void;
    onSaved?: () => void;
}

const genreCtrl = new GenresController();

export const GenreForm: React.FC<ModalFormProps> = ({
    title,
    open,
    setOpen,
    okText,
    cancelText,
    genre,
    onCreated,
    onSaved,
}) => {
    const isEdit = Boolean(genre);
    const [form] = Form.useForm<GenreRequest>();
    const inputRef = useRef<InputRef>(null);
    const [submitting, setSubmitting] = useState(false);
    const genreValue = Form.useWatch("genre", form);
    const disable = !genreValue?.trim();

    useEffect(() => {
        if (!open) return;

        if (genre) {
            form.setFieldsValue({
                genre: genre.genre,
                is_main: Boolean(genre.is_main),
            });
        } else {
            form.resetFields();
            form.setFieldsValue({ is_main: false });
        }
    }, [open, genre, form]);

    const handleClose = () => {
        form.resetFields();
        setOpen(false);
    };

    const handleSubmit = async (values: GenreRequest) => {
        const trimmed = values.genre.trim();
        if (!trimmed) return;

        const isMain = Boolean(values.is_main);

        setSubmitting(true);
        try {
            if (isEdit && genre) {
                const response = await genreCtrl.updateGenreById(genre.id || genre.uuid, {
                    genre: trimmed,
                    is_main: isMain,
                });
                if (response.status === 200) {
                    notification.success({ message: "Genre updated successfully" });
                    form.resetFields();
                    setOpen(false);
                    onSaved?.();
                    onCreated?.();
                }
                return;
            }

            const response = await genreCtrl.createGenre({ genre: trimmed, is_main: isMain });
            if (response.status === 201) {
                notification.success({ message: "Genre created successfully" });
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
                message: isEdit ? "Failed to update genre" : "Failed to create genre",
                description: errorMsg || "Please try again.",
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal
            title={title}
            open={open}
            onCancel={handleClose}
            afterOpenChange={(opened) => opened && inputRef.current?.focus({ cursor: "end" })}
            width={520}
            okText={okText}
            cancelText={cancelText}
            okButtonProps={{ htmlType: "submit", loading: submitting, disabled: disable }}
            modalRender={(dom) => (
                <Form<GenreRequest>
                    form={form}
                    layout="horizontal"
                    name="genreForm"
                    labelCol={{ flex: "90px" }}
                    labelAlign="left"
                    wrapperCol={{ flex: 1 }}
                    onFinish={handleSubmit}
                >
                    {dom}
                </Form>
            )}
        >
            <Form.Item
                label="Genre"
                name="genre"
                rules={[
                    { required: true, whitespace: true, message: "Please input the genre!" },
                ]}
            >
                <Input placeholder="Enter genre name" ref={inputRef} />
            </Form.Item>
            <Form.Item label="Main" name="is_main" valuePropName="checked">
                <Checkbox>Show in Web UI carousel</Checkbox>
            </Form.Item>
        </Modal>
    );
};
