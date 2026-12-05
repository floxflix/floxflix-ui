import React, { useCallback, useEffect, useMemo, useState } from "react";
import { VideoPlayer } from "../../../components/video";
import type { PlayerSourceItem } from "../../../components/video/videoPlayer";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
    CatalogController,
    CatalogItem,
    Episode,
    WatchProgress,
    WatchProgressController,
} from "../../../controllers";
import { Spin, message } from "antd";
import { CheckCircleFilled, PlayCircleFilled, ReloadOutlined } from "@ant-design/icons";
import { env } from "../../../env";
import {
    formatTimestamp,
    getActiveViewerId,
    getProgressPercent,
    getResumePosition,
    progressKey,
} from "../../../utils/viewer";

const catalogCtrl = new CatalogController();
const watchProgressCtrl = new WatchProgressController();

const getImageBg = (img: string): string => {
    return img ? `${env.VITE_STREAMAPI_URL}${env.VITE_STREAMAPI_PREFIX}/videos/image/${img}` : "";
};

interface EpisodeCardProps {
    id: string;
    season: number;
    episode: Episode;
    isActive?: boolean;
    progress?: WatchProgress;
}

const EpisodeCard: React.FC<EpisodeCardProps> = ({ id, season, episode, isActive, progress }) => {
    const percent = progress
        ? getProgressPercent(
            progress.position_seconds,
            progress.duration_seconds || episode.duration_seconds
        )
        : 0;
    const isWatched = Boolean(progress?.completed);
    const hasPartialProgress = !isWatched && percent > 0;

    return (
        <Link to={`/web/play/${id}/season/${season}/episode/${episode.episode_number}`}>
            <div className={`stream-episode-card ${isActive ? "stream-episode-card-active" : ""}`}>
                <div className="stream-episode-thumb">
                    <img
                        alt={episode.title || `Episode ${episode.episode_number}`}
                        src={`${getImageBg(episode.thumbail_path || "")}` || "https://placehold.co/300x170/1a1a1a/666?text=No+Image"}
                    />
                    <div className="stream-episode-play-overlay">
                        <PlayCircleFilled />
                    </div>
                    <span className="stream-episode-number">E{episode.episode_number}</span>
                    {isWatched && (
                        <span className="stream-episode-watched">
                            <CheckCircleFilled /> Watched
                        </span>
                    )}
                    {hasPartialProgress && (
                        <div className="stream-progress-track">
                            <div
                                className="stream-progress-fill"
                                style={{ width: `${Math.min(100, Math.max(2, percent))}%` }}
                            />
                        </div>
                    )}
                </div>
                <div className="stream-episode-info">
                    <div className="stream-episode-title">Episode {episode.episode_number}</div>
                    <div className="stream-episode-subtitle">
                        {episode.title}
                        {hasPartialProgress && progress && (
                            <span style={{ color: "#09c3c2", marginLeft: episode.title ? 8 : 0 }}>
                                {formatTimestamp(progress.position_seconds)}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </Link>
    );
};

export const Player: React.FC = () => {
    const { id, season, episode } = useParams();
    const [searchParams] = useSearchParams();
    const startFromBeginning = searchParams.get("start") === "0";

    const [video, setVideo] = useState<CatalogItem | null>(null);
    const [sources, setSources] = useState<PlayerSourceItem[]>([]);
    const [progressMap, setProgressMap] = useState<Record<string, WatchProgress>>({});
    const [loadingCatalog, setLoadingCatalog] = useState(true);
    const [loadingSeason, setLoadingSeason] = useState(Boolean(season));
    const [error, setError] = useState<string | null>(null);
    const [activeSeason, setActiveSeason] = useState<number>(0);

    // Fetch catalog item and viewer watch progress whenever the title `id` changes
    useEffect(() => {
        if (!id) return;
        let active = true;
        setLoadingCatalog(true);
        setError(null);

        const viewerId = getActiveViewerId();
        const catalogPromise = catalogCtrl.getCatalog(id);
        const progressPromise = viewerId
            ? watchProgressCtrl
                .getCatalogProgress(viewerId, id)
                .then((res) => (Array.isArray(res.data) ? res.data : []))
                .catch(() => [])
            : Promise.resolve<WatchProgress[]>([]);

        Promise.all([catalogPromise, progressPromise])
            .then(([catalogRes, progressItems]) => {
                if (!active) return;
                setVideo(catalogRes.data);
                const nextMap: Record<string, WatchProgress> = {};
                for (const item of progressItems) {
                    nextMap[progressKey(item.season_number, item.episode_number)] = item;
                }
                setProgressMap(nextMap);
            })
            .catch((err) => {
                if (!active) return;
                console.error("Error fetching catalog:", err);
                setError("Failed to load video. Please try again later.");
                message.error("Failed to load video. Please try again later.");
            })
            .finally(() => {
                if (active) {
                    setLoadingCatalog(false);
                }
            });

        return () => {
            active = false;
        };
    }, [id]);

    // Fetch season episode sources whenever `season` param changes
    useEffect(() => {
        if (!id) return;
        if (!season) {
            setSources([]);
            setLoadingSeason(false);
            return;
        }

        let active = true;
        setLoadingSeason(true);

        catalogCtrl
            .getEpisode(id, season)
            .then((res) => {
                if (!active) return;
                setSources(
                    (Array.isArray(res.data) ? res.data : []).map((ep) => ({
                        id: ep.episode_number,
                        src: `${env.VITE_STREAMAPI_URL}${env.VITE_STREAMAPI_PREFIX}/videos/stream/${ep.file_path}`,
                        poster: `${env.VITE_STREAMAPI_URL}${env.VITE_STREAMAPI_PREFIX}/videos/image/${ep.thumbail_path}`,
                        skip_intro_display_message: ep.skip_intro_display_message || "Skip Intro",
                        intro_start_time: ep.intro_start_time || "",
                        intro_end_time: ep.intro_end_time || "",
                        next_episode_time: ep.next_episode_time || "",
                    }))
                );
            })
            .catch((err) => {
                if (!active) return;
                console.error("Error fetching season episodes:", err);
                setError("Failed to load episodes. Please try again later.");
                message.error("Failed to load episodes. Please try again later.");
            })
            .finally(() => {
                if (active) setLoadingSeason(false);
            });

        return () => {
            active = false;
        };
    }, [id, season]);

    const handleProgressSaved = useCallback((saved: WatchProgress) => {
        setProgressMap((prev) => ({
            ...prev,
            [progressKey(saved.season_number, saved.episode_number)]: saved,
        }));
    }, []);

    // Determine best resume target for TV show overview hero
    const resumeEpisodeTarget = useMemo(() => {
        if (!video || video.type !== "tvshow") return null;
        const entries = Object.values(progressMap).filter(
            (p) => p.season_number > 0 && p.episode_number > 0 && getResumePosition(p) !== null
        );
        if (entries.length === 0) return null;
        entries.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
        return entries[0];
    }, [video, progressMap]);

    const firstEpisodeTarget = useMemo(() => {
        if (!video?.seasons?.length) return null;
        const firstSeason = video.seasons[0];
        const firstEp = firstSeason?.episodes?.[0];
        if (!firstEp) return null;
        return { season: firstSeason.season_number, episode: firstEp.episode_number };
    }, [video]);

    if (loadingCatalog || loadingSeason) {
        return (
            <div className="stream-loading">
                <Spin size="large" />
            </div>
        );
    }

    if (error || !video) {
        return (
            <div className="stream-empty">
                <h2>{error || "Video not available"}</h2>
            </div>
        );
    }

    const activeSeasonIndex = season && video.seasons
        ? Math.max(0, video.seasons.findIndex((s) => s.season_number === parseInt(season, 10)))
        : activeSeason;

    return (
        <div className="stream-player-page">
            {video.type === "tvshow" && sources.length === 0 ? (
                <>
                    {/* TV Show Hero */}
                    <div
                        className="stream-show-hero"
                        style={{
                            backgroundImage: `url(${getImageBg(video.bg_image || "") || "https://placehold.co/1920x800/1a1a1a/666"})`,
                        }}
                    >
                        <div className="stream-hero-gradient" />
                        <div className="stream-show-hero-content">
                            <h1>{video.title}</h1>
                            {video.release_year && <span className="stream-show-year">{video.release_year}</span>}
                            {(resumeEpisodeTarget || firstEpisodeTarget) && id && (
                                <div className="stream-hero-actions" style={{ marginTop: 16 }}>
                                    {resumeEpisodeTarget ? (
                                        <>
                                            <Link
                                                to={`/web/play/${id}/season/${resumeEpisodeTarget.season_number}/episode/${resumeEpisodeTarget.episode_number}`}
                                                className="stream-hero-btn stream-hero-btn-play"
                                            >
                                                <PlayCircleFilled />
                                                Resume S{resumeEpisodeTarget.season_number} E{resumeEpisodeTarget.episode_number} ({formatTimestamp(resumeEpisodeTarget.position_seconds)})
                                            </Link>
                                            <Link
                                                to={`/web/play/${id}/season/${resumeEpisodeTarget.season_number}/episode/${resumeEpisodeTarget.episode_number}?start=0`}
                                                className="stream-hero-btn stream-hero-btn-info"
                                            >
                                                <ReloadOutlined /> Start Over
                                            </Link>
                                        </>
                                    ) : firstEpisodeTarget ? (
                                        <Link
                                            to={`/web/play/${id}/season/${firstEpisodeTarget.season}/episode/${firstEpisodeTarget.episode}`}
                                            className="stream-hero-btn stream-hero-btn-play"
                                        >
                                            <PlayCircleFilled /> Play S{firstEpisodeTarget.season} E{firstEpisodeTarget.episode}
                                        </Link>
                                    ) : null}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Season Tabs */}
                    <div className="stream-seasons">
                        <div className="stream-season-tabs">
                            {video.seasons?.map((s, index) => (
                                <button
                                    key={s.season_number}
                                    className={`stream-season-tab ${activeSeason === index ? "active" : ""}`}
                                    onClick={() => setActiveSeason(index)}
                                >
                                    Season {s.season_number}
                                </button>
                            ))}
                        </div>
                        <div className="stream-episodes-grid">
                            {video.seasons?.[activeSeason]?.episodes.map((ep) => {
                                const seasonNum = video.seasons![activeSeason].season_number;
                                return (
                                    <EpisodeCard
                                        key={`${seasonNum}-${ep.episode_number}`}
                                        id={id || video.uuid}
                                        episode={ep}
                                        season={seasonNum}
                                        progress={progressMap[progressKey(seasonNum, ep.episode_number)]}
                                    />
                                );
                            })}
                        </div>
                    </div>
                </>
            ) : (
                <div className="stream-player-container">
                    <VideoPlayer
                        id={episode || "0"}
                        video={sources.length > 0 ? sources : video}
                        title={video.title}
                        catalogId={video.uuid || video.id || id}
                        seasonNumber={season ? parseInt(season, 10) : 0}
                        progressMap={progressMap}
                        startFromBeginning={startFromBeginning}
                        onProgressSaved={handleProgressSaved}
                    />
                    {/* Episode list below player for TV shows */}
                    {video.type === "tvshow" && video.seasons && (
                        <div className="stream-seasons" style={{ marginTop: 24 }}>
                            <div className="stream-season-tabs">
                                {video.seasons.map((s, index) => (
                                    <button
                                        key={s.season_number}
                                        className={`stream-season-tab ${activeSeasonIndex === index ? "active" : ""}`}
                                        onClick={() => setActiveSeason(index)}
                                    >
                                        Season {s.season_number}
                                    </button>
                                ))}
                            </div>
                            <div className="stream-episodes-grid">
                                {video.seasons[activeSeasonIndex]?.episodes.map((ep) => {
                                    const seasonNum = video.seasons![activeSeasonIndex].season_number;
                                    return (
                                        <EpisodeCard
                                            key={`${seasonNum}-${ep.episode_number}`}
                                            id={id || video.uuid}
                                            episode={ep}
                                            season={seasonNum}
                                            isActive={episode ? ep.episode_number === parseInt(episode, 10) : false}
                                            progress={progressMap[progressKey(seasonNum, ep.episode_number)]}
                                        />
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
