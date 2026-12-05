import React, { useRef } from "react";
import { Link } from "react-router-dom";
import { Tooltip } from "antd";
import { PlayCircleFilled, InfoCircleOutlined, CloseOutlined } from "@ant-design/icons";
import { env } from "../../env";

export interface VideoCardProps {
    uuid: string;
    title: string;
    description?: string;
    bg_image?: string;
    release_year?: number;
    type?: string;
    linkTo?: string;
    subtitle?: string;
    progressPercent?: number;
}

interface ListVideoCardProps {
    videos: VideoCardProps[];
    title?: string;
    onRemove?: (video: VideoCardProps) => void;
}

const getImageBg = (img: string): string => {
    return img ? `${env.VITE_STREAMAPI_URL}${env.VITE_STREAMAPI_PREFIX}/videos/image/${img}` : "";
};

const SingleCard: React.FC<{
    video: VideoCardProps;
    onRemove?: (video: VideoCardProps) => void;
}> = ({ video, onRemove }) => {
    const targetUrl = video.linkTo || `/web/play/${video.uuid}`;
    const hasProgress = typeof video.progressPercent === "number" && video.progressPercent > 0;

    const handleRemoveClick = (e: React.MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        e.stopPropagation();
        onRemove?.(video);
    };

    return (
        <Link to={targetUrl} className="stream-card-link">
            <div className="stream-card">
                <div className="stream-card-image">
                    <img
                        alt={video.title}
                        src={`${getImageBg(video.bg_image || "")}` || "https://placehold.co/300x170/1a1a1a/666?text=No+Image"}
                        loading="lazy"
                    />
                    <div className="stream-card-overlay">
                        <PlayCircleFilled className="stream-card-play-icon" />
                    </div>
                    {onRemove && (
                        <Tooltip title="Remove from Continue Watching">
                            <button
                                type="button"
                                className="stream-card-remove"
                                aria-label={`Remove ${video.title} from Continue Watching`}
                                onClick={handleRemoveClick}
                            >
                                <CloseOutlined />
                            </button>
                        </Tooltip>
                    )}
                    {hasProgress && (
                        <div className="stream-progress-track">
                            <div
                                className="stream-progress-fill"
                                style={{ width: `${Math.min(100, Math.max(2, video.progressPercent!))}%` }}
                            />
                        </div>
                    )}
                </div>
                <div className={`stream-card-info ${video.subtitle ? "stream-card-info-visible" : ""}`}>
                    <div className="stream-card-title">{video.title}</div>
                    <div className="stream-card-meta">
                        {video.subtitle && <span>{video.subtitle}</span>}
                        {!video.subtitle && video.release_year && <span>{video.release_year}</span>}
                        {video.type && (
                            <span className="stream-card-badge">
                                {video.type === "tvshow" ? "Series" : "Movie"}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </Link>
    );
};

export const HeroCard: React.FC<{ video: VideoCardProps }> = ({ video }) => {
    return (
        <div
            className="stream-hero"
            style={{
                backgroundImage: `url(${getImageBg(video.bg_image || "") || "https://placehold.co/1920x800/1a1a1a/666"})`,
            }}
        >
            <div className="stream-hero-gradient" />
            <div className="stream-hero-content">
                <h1 className="stream-hero-title">{video.title}</h1>
                {video.description && (
                    <p className="stream-hero-description">{video.description}</p>
                )}
                <div className="stream-hero-actions">
                    <Link to={video.linkTo || `/web/play/${video.uuid}`} className="stream-hero-btn stream-hero-btn-play">
                        <PlayCircleFilled /> Play
                    </Link>
                    <Link to={`/web/play/${video.uuid}`} className="stream-hero-btn stream-hero-btn-info">
                        <InfoCircleOutlined /> More Info
                    </Link>
                </div>
            </div>
        </div>
    );
};

export const ContentRow: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
    const scrollRef = useRef<HTMLDivElement>(null);

    const scroll = (direction: "left" | "right") => {
        if (scrollRef.current) {
            const scrollAmount = 800;
            scrollRef.current.scrollBy({
                left: direction === "left" ? -scrollAmount : scrollAmount,
                behavior: "smooth",
            });
        }
    };

    return (
        <div className="stream-row">
            <h2 className="stream-row-title">{title}</h2>
            <div className="stream-row-container">
                <button className="stream-row-arrow stream-row-arrow-left" onClick={() => scroll("left")}>
                    ‹
                </button>
                <div className="stream-row-scroll" ref={scrollRef}>
                    {children}
                </div>
                <button className="stream-row-arrow stream-row-arrow-right" onClick={() => scroll("right")}>
                    ›
                </button>
            </div>
        </div>
    );
};

export const VideoCard: React.FC<ListVideoCardProps> = ({ videos, title, onRemove }) => {
    return (
        <ContentRow title={title || "Content"}>
            {videos.map((video, index) => (
                <SingleCard key={`${video.uuid}-${video.subtitle || index}`} video={video} onRemove={onRemove} />
            ))}
        </ContentRow>
    );
};
