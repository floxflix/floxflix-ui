import { Col, Divider, Form, Input, InputNumber, Modal, notification, Row, TimePicker } from "antd";
import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import dayjs, { Dayjs } from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { CatalogController, UpdateEpisodeRequest } from "../../../../controllers";

dayjs.extend(customParseFormat);

export interface EditableEpisodeData {
    uuid: string;
    season: number;
    episode: number;
    title?: string;
    skip_intro_display_message?: string;
    intro_start_time?: string;
    intro_end_time?: string;
    next_episode_time?: string;
}

interface EpisodeFormValues {
    title: string;
    season: number;
    episode: number;
    skip_intro_display_message?: string;
    intro_start_time?: Dayjs | null;
    intro_end_time?: Dayjs | null;
    next_episode_time?: Dayjs | null;
}

interface ModalFormProps {
    title: string;
    open: boolean;
    data: EditableEpisodeData | null;
    okText: string;
    cancelText: string;
    setOpen: (open: boolean) => void;
    onSaved: () => void;
}

const catalogCtrl = new CatalogController();

const toDayjs = (time?: string): Dayjs | null => {
    if (!time) return null;
    const parsed = dayjs(time, "HH:mm:ss");
    return parsed.isValid() ? parsed : null;
};

const toTimeString = (time?: Dayjs | null): string | undefined =>
    time ? time.format("HH:mm:ss") : undefined;

export const EpisodeForm: React.FC<ModalFormProps> = ({
    title,
    data,
    open,
    setOpen,
    okText,
    cancelText,
    onSaved,
}) => {
    const [form] = Form.useForm<EpisodeFormValues>();
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!open || !data) return;
        form.resetFields();
        form.setFieldsValue({
            title: data.title || "",
            season: data.season,
            episode: data.episode,
            skip_intro_display_message: data.skip_intro_display_message || "",
            intro_start_time: toDayjs(data.intro_start_time),
            intro_end_time: toDayjs(data.intro_end_time),
            next_episode_time: toDayjs(data.next_episode_time),
        });
    }, [data, open, form]);

    const onSave = useCallback(async (values: EpisodeFormValues) => {
        if (!data) return;

        const payload: UpdateEpisodeRequest = {};
        if (values.title?.trim()) {
            payload.title = values.title.trim();
        }
        if (values.skip_intro_display_message?.trim()) {
            payload.skip_intro_display_message = values.skip_intro_display_message.trim();
        }
        const introStart = toTimeString(values.intro_start_time);
        const introEnd = toTimeString(values.intro_end_time);
        const nextEp = toTimeString(values.next_episode_time);
        if (introStart) payload.intro_start_time = introStart;
        if (introEnd) payload.intro_end_time = introEnd;
        if (nextEp) payload.next_episode_time = nextEp;

        try {
            setSubmitting(true);
            await catalogCtrl.updateEpisode(data.uuid, data.season, data.episode, payload);
            notification.success({ message: "Episode updated successfully" });
            setOpen(false);
            onSaved();
        } catch (error) {
            const errorMsg = axios.isAxiosError(error)
                ? error.response?.data?.message
                : error instanceof Error
                    ? error.message
                    : undefined;
            notification.error({
                message: "Failed to update episode",
                description: errorMsg || "Please try again.",
            });
        } finally {
            setSubmitting(false);
        }
    }, [data, setOpen, onSaved]);

    return (
        <Modal
            title={data?.season && data?.episode ? `${title} — S${data.season}E${data.episode}` : title}
            open={open}
            onCancel={() => setOpen(false)}
            width={680}
            okText={okText}
            cancelText={cancelText}
            maskClosable={false}
            okButtonProps={{ autoFocus: true, htmlType: "submit", loading: submitting }}
            cancelButtonProps={{ disabled: submitting }}
            modalRender={(dom) => (
                <Form<EpisodeFormValues>
                    form={form}
                    layout="vertical"
                    name="episodeForm"
                    requiredMark="optional"
                    onFinish={onSave}
                >
                    {dom}
                </Form>
            )}
        >
            <Row gutter={16}>
                <Col span={12}>
                    <Form.Item
                        name="title"
                        label="Title"
                        rules={[{ required: true, whitespace: true, message: "Please input the title!" }]}
                    >
                        <Input placeholder="Episode title" />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="season" label="Season">
                        <InputNumber min={1} precision={0} style={{ width: "100%" }} disabled />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="episode" label="Episode">
                        <InputNumber min={1} precision={0} style={{ width: "100%" }} disabled />
                    </Form.Item>
                </Col>
            </Row>
            <Divider orientation="left" orientationMargin={0} plain>
                Playback
            </Divider>
            <Row gutter={16}>
                <Col span={8}>
                    <Form.Item
                        name="intro_start_time"
                        label="Intro Start"
                        tooltip="Time when the intro starts"
                    >
                        <TimePicker
                            showNow={false}
                            format="HH:mm:ss"
                            style={{ width: "100%" }}
                        />
                    </Form.Item>
                </Col>
                <Col span={8}>
                    <Form.Item
                        name="intro_end_time"
                        label="Intro End"
                        tooltip="Time when the intro ends"
                        dependencies={["intro_start_time"]}
                        rules={[
                            ({ getFieldValue }) => ({
                                validator(_, value?: Dayjs | null) {
                                    const start: Dayjs | null | undefined = getFieldValue("intro_start_time");
                                    if (!value || !start) {
                                        return Promise.resolve();
                                    }
                                    if (value.isBefore(start)) {
                                        return Promise.reject(
                                            new Error("End time must be after start time!")
                                        );
                                    }
                                    return Promise.resolve();
                                },
                            }),
                        ]}
                    >
                        <TimePicker
                            showNow={false}
                            format="HH:mm:ss"
                            style={{ width: "100%" }}
                        />
                    </Form.Item>
                </Col>
                <Col span={8}>
                    <Form.Item
                        name="next_episode_time"
                        label="Next Episode"
                        tooltip="Time when the next episode prompt appears"
                    >
                        <TimePicker
                            showNow={false}
                            format="HH:mm:ss"
                            style={{ width: "100%" }}
                        />
                    </Form.Item>
                </Col>
            </Row>
            <Form.Item
                name="skip_intro_display_message"
                label="Skip Intro Message"
                tooltip="Text shown on the skip intro button"
            >
                <Input placeholder="Skip Intro" autoComplete="off" />
            </Form.Item>
        </Modal>
    );
};
