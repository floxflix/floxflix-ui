import videojs from 'video.js';
import 'video.js/dist/video-js.css';
import 'videojs-playlist';
import React, { useEffect, useRef, useState } from "react";
import { env } from "../../env";
import { useNavigate, useParams } from 'react-router-dom';
import { WatchProgress, WatchProgressController } from "../../controllers";
import { refreshSession, SESSION_EXPIRED_EVENT } from "../../controllers/apiClient";
import {
    getActiveViewerId,
    getResumePosition,
    progressKey,
} from "../../utils/viewer";

export interface PlayerSourceItem {
    id: number | string;
    src?: string;
    file_path?: string;
    uuid?: string;
    type?: string;
    poster?: string;
    skip_intro_display_message?: string;
    intro_start_time?: string;
    intro_end_time?: string;
    next_episode_time?: string;
}

interface VideoPlayerProps {
    id: string;
    video: PlayerSourceItem | PlayerSourceItem[];
    title: string;
    catalogId?: string;
    seasonNumber?: number;
    progressMap?: Record<string, WatchProgress>;
    startFromBeginning?: boolean;
    onProgressSaved?: (progress: WatchProgress) => void;
}

const SAVE_INTERVAL_MS = 15_000;
const AUTH_REFRESH_COOLDOWN_MS = 10_000;
const watchProgressCtrl = new WatchProgressController();

// Seconds before the end of an episode to show the Next Episode prompt when
// the episode carries no explicit next_episode_time (issue #6). Invalid or
// unset values disable the fallback, preserving the previous behaviour.
const DEFAULT_NEXT_EPISODE_OFFSET = (() => {
    const parsed = Number(env.VITE_DEFAULT_NEXT_EPISODE_OFFSET);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
})();

const timeToSeconds = (timeString?: string) => {
    if (timeString) {
        const [hours, minutes, seconds] = timeString.split(':').map(Number);
        return hours * 3600 + minutes * 60 + seconds;
    }
    return 0;
};

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
    id = "0",
    video,
    title,
    catalogId,
    seasonNumber,
    progressMap,
    startFromBeginning = false,
    onProgressSaved,
}) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const playerRef = useRef<any>(null);
    const skipButtonRef = useRef<HTMLButtonElement | null>(null);
    const nextButtonRef = useRef<HTMLButtonElement | null>(null);
    const isLastItemRef = useRef(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [resumeNotice, setResumeNotice] = useState<string | null>(null);
    const resumeTimerRef = useRef<number | null>(null);

    const navigate = useNavigate();
    const { id: showId, season } = useParams();

    const contentUuid = String(
        catalogId || showId || (!Array.isArray(video) ? video?.uuid || video?.id : "") || ""
    );
    const activeSeasonNumber = seasonNumber ?? (season ? Number(season) : 0);

    const episodeParamRef = useRef<string>(String(id));
    episodeParamRef.current = String(id);

    const progressMapRef = useRef<Record<string, WatchProgress>>(progressMap || {});
    progressMapRef.current = progressMap || {};

    const startFromBeginningRef = useRef<boolean>(startFromBeginning);
    startFromBeginningRef.current = startFromBeginning;

    const onProgressSavedRef = useRef(onProgressSaved);
    onProgressSavedRef.current = onProgressSaved;

    const activeItemRef = useRef<{ season: number; episode: number }>({
        season: activeSeasonNumber,
        episode: activeSeasonNumber > 0 ? Number(id) || 0 : 0,
    });

    const lastSavedAtRef = useRef<number>(0);
    const lastSavedPosRef = useRef<number>(-1);
    const resumedKeyRef = useRef<string | null>(null);
    const lastAuthRefreshAtRef = useRef<number>(0);
    const isRefreshingAuthRef = useRef<boolean>(false);

    const clearResumeNotice = () => {
        if (resumeTimerRef.current !== null) {
            window.clearTimeout(resumeTimerRef.current);
            resumeTimerRef.current = null;
        }
        setResumeNotice(null);
    };

    const reportProgress = (
        force: boolean,
        useBeacon: boolean = false,
        overridePosition?: number
    ) => {
        const viewerId = getActiveViewerId();
        const player = playerRef.current;
        if (!viewerId || !contentUuid || !player || player.isDisposed?.()) {
            return;
        }

        const rawPos = overridePosition !== undefined ? Math.floor(overridePosition) : Math.floor(player.currentTime());
        if (typeof rawPos !== "number" || !Number.isFinite(rawPos) || rawPos < 0) {
            return;
        }

        // Avoid clobbering saved progress with 0s if closing before playback starts.
        if (overridePosition === undefined && rawPos < 1) {
            return;
        }

        const now = Date.now();
        if (!force) {
            if (now - lastSavedAtRef.current < SAVE_INTERVAL_MS) {
                return;
            }
            if (Math.abs(rawPos - lastSavedPosRef.current) < 2) {
                return;
            }
        }

        lastSavedAtRef.current = now;
        lastSavedPosRef.current = rawPos;

        const payload = {
            content_uuid: contentUuid,
            season: activeItemRef.current.season,
            episode: activeItemRef.current.episode,
            position_seconds: Number(rawPos),
        };

        if (useBeacon) {
            watchProgressCtrl.sendBeaconProgress(viewerId, payload);
            return;
        }

        watchProgressCtrl
            .upsertProgress(viewerId, payload)
            .then((res) => {
                if (res?.data) {
                    onProgressSavedRef.current?.(res.data);
                }
            })
            .catch(() => {
                // Keep playback uninterrupted if progress API is unavailable.
            });
    };

    const handleStartOver = () => {
        clearResumeNotice();
        if (playerRef.current && !playerRef.current.isDisposed?.()) {
            playerRef.current.currentTime(0);
            reportProgress(true, false, 0);
        }
    };

    const syncEpisodeUrl = (episodeId: string | number) => {
        if (!season || episodeId === undefined || episodeId === null) {
            return;
        }

        const target = String(episodeId);

        if (target === episodeParamRef.current) {
            return;
        }

        episodeParamRef.current = target;
        navigate(`/web/play/${showId}/season/${season}/episode/${target}`, { replace: true });
    };

    useEffect(() => {
        if (playerRef.current && !playerRef.current.isDisposed?.()) {
            const currentItem = playerRef.current.playlist().findIndex((x: { id: number | string }) => Number(x.id) === Number(id));
            if (currentItem >= 0) {
                playerRef.current.playlist.currentItem(currentItem);
            }
        }
    }, [id]);

    useEffect(() => {
        let lastTap = 0;
        if (videoRef.current) {
            playerRef.current = videojs(videoRef.current, {
                controls: true,
                responsive: true,
                fluid: true,
                html5: {
                    vhs: {
                        withCredentials: true,
                    },
                },
            });

            // Refresh the cookie session if an HLS playlist/segment request returns 401.
            playerRef.current.on('xhr-hooks-ready', function () {
                const vhs = playerRef.current?.tech?.({ IWillNotUseThisInPlugins: true })?.vhs;
                vhs?.xhr?.onResponse((_request: unknown, _error: unknown, response?: { statusCode?: number }) => {
                    if (response?.statusCode !== 401 || isRefreshingAuthRef.current) {
                        return;
                    }

                    const now = Date.now();
                    if (now - lastAuthRefreshAtRef.current < AUTH_REFRESH_COOLDOWN_MS) {
                        window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
                        return;
                    }

                    isRefreshingAuthRef.current = true;
                    lastAuthRefreshAtRef.current = now;

                    refreshSession()
                        .then(() => {
                            const player = playerRef.current;
                            if (!player || player.isDisposed?.()) {
                                return;
                            }
                            if (player.error()) {
                                const resumeTime = player.currentTime();
                                const currentIndex = player.playlist?.currentIndex?.();
                                player.error(null);
                                if (typeof currentIndex === "number" && currentIndex >= 0) {
                                    player.playlist.currentItem(currentIndex);
                                    if (typeof resumeTime === "number" && Number.isFinite(resumeTime) && resumeTime > 0) {
                                        player.one('loadedmetadata', () => {
                                            player.currentTime(resumeTime);
                                        });
                                    }
                                    player.play?.()?.catch?.(() => { });
                                }
                            }
                        })
                        .catch(() => {
                            window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
                        })
                        .finally(() => {
                            isRefreshingAuthRef.current = false;
                        });
                });
            });

            playerRef.current.on('touchend', function (event: Event) {
                const targetElement = event.target as HTMLElement;
                if (targetElement.closest('.vjs-control-bar')) {
                    return;
                }

                const currentTime = new Date().getTime();
                const tapLength = currentTime - lastTap;

                if (tapLength < 300 && tapLength > 0) {
                    event.preventDefault();

                    if (!playerRef.current.isFullscreen()) {
                        playerRef.current.requestFullscreen();
                    } else {
                        playerRef.current.exitFullscreen();
                    }
                }

                lastTap = currentTime;
            });

            playerRef.current.on('fullscreenchange', function () {
                setIsFullscreen(playerRef.current.isFullscreen());
                reportProgress(true);
            });

            const sources: PlayerSourceItem[] = Array.isArray(video) ? video : [{
                ...video,
                id: 0,
                src: `${env.VITE_STREAMAPI_URL}${env.VITE_STREAMAPI_PREFIX}/videos/stream/${video.file_path}`,
            }];

            const playlist = sources.map(source => ({
                id: source.id,
                name: title,
                sources: [{
                    src: source.src,
                    type: 'application/x-mpegURL',
                    withCredentials: true,
                }],
                skip_intro_display_message: source.skip_intro_display_message,
                intro_start_time: source.intro_start_time,
                intro_end_time: source.intro_end_time,
                next_episode_time: source.next_episode_time,
                poster: source.poster || "https://peach.blender.org/wp-content/uploads/title_anouncement.jpg",
            }));

            const currentVideo = !Array.isArray(video) && video.type === "movie"
                ? 0
                : Math.max(0, sources.findIndex(x => Number(x.id) === Number(id)));

            let introStartTimeSeconds = timeToSeconds(sources[currentVideo]?.intro_start_time);
            let introEndTimeSeconds = timeToSeconds(sources[currentVideo]?.intro_end_time);
            let nextEpisodeOffset = timeToSeconds(sources[currentVideo]?.next_episode_time);
            let skipIntroDisplayMessage = sources[currentVideo]?.skip_intro_display_message;

            activeItemRef.current = {
                season: activeSeasonNumber,
                episode: activeSeasonNumber > 0 ? Number(sources[currentVideo]?.id) || 0 : 0,
            };
            resumedKeyRef.current = null;
            lastSavedAtRef.current = 0;
            lastSavedPosRef.current = -1;

            playerRef.current.playlist(playlist);
            playerRef.current.playlist.currentItem(currentVideo);

            playerRef.current.on('playlistitem', function (_event: Event, playlistItem: PlayerSourceItem) {
                isLastItemRef.current = playerRef.current.playlist.currentIndex() === playerRef.current.playlist.lastIndex();

                skipIntroDisplayMessage = playlistItem.skip_intro_display_message;
                introStartTimeSeconds = timeToSeconds(playlistItem.intro_start_time);
                introEndTimeSeconds = timeToSeconds(playlistItem.intro_end_time);
                nextEpisodeOffset = timeToSeconds(playlistItem.next_episode_time);

                activeItemRef.current = {
                    season: activeSeasonNumber,
                    episode: activeSeasonNumber > 0 ? Number(playlistItem.id) || 0 : 0,
                };
                resumedKeyRef.current = null;
                lastSavedAtRef.current = 0;
                lastSavedPosRef.current = -1;
                clearResumeNotice();

                syncEpisodeUrl(playlistItem.id);
            });

            playerRef.current.on('play', function () {
                const key = progressKey(activeItemRef.current.season, activeItemRef.current.episode);
                if (resumedKeyRef.current === key || startFromBeginningRef.current) {
                    return;
                }
                resumedKeyRef.current = key;

                const saved = progressMapRef.current[key];
                const resumeAt = getResumePosition(saved);
                if (resumeAt === null) {
                    return;
                }

                const duration = playerRef.current.duration();
                const clampedTarget =
                    typeof duration === "number" && Number.isFinite(duration) && duration > 1
                        ? Math.min(resumeAt, Math.max(0, duration - 1))
                        : resumeAt;

                if (clampedTarget > 0) {
                    playerRef.current.currentTime(clampedTarget);
                    //     lastSavedPosRef.current = clampedTarget;
                    //     setResumeNotice(formatTimestamp(saved.position_seconds));
                    //     if (resumeTimerRef.current !== null) {
                    //         window.clearTimeout(resumeTimerRef.current);
                    //     }
                    //     resumeTimerRef.current = window.setTimeout(() => {
                    //         setResumeNotice(null);
                    //         resumeTimerRef.current = null;
                    //     }, 8000);
                }
            });

            const createButton = (text: string, onClick: () => void) => {
                const button = document.createElement('button');
                button.textContent = text;
                button.className = 'vjs-skip-intro';
                button.addEventListener('click', onClick);
                return button;
            };

            playerRef.current.on('timeupdate', function () {
                const currentTime = playerRef.current.currentTime();

                // Throttled watch progress save (every 15s)
                reportProgress(false);

                // Handle Skip Intro button
                if (currentTime >= introStartTimeSeconds && currentTime <= introEndTimeSeconds) {
                    if (!skipButtonRef.current) {
                        const skipButton = createButton(skipIntroDisplayMessage || "Skip Intro", () => {
                            playerRef.current.currentTime(introEndTimeSeconds);
                        });
                        setTimeout(() => {
                            skipButton.style.display = 'none';
                        }, 10000);
                        playerRef.current.el().appendChild(skipButton);
                        skipButtonRef.current = skipButton;
                    }
                }

                // Explicit per-episode time wins; otherwise fall back to the
                // configured default offset counted back from the duration.
                const duration = playerRef.current.duration();
                const effectiveNextEpisodeOffset = nextEpisodeOffset > 0
                    ? nextEpisodeOffset
                    : (DEFAULT_NEXT_EPISODE_OFFSET > 0 && Number.isFinite(duration)
                        ? Math.max(0, Math.floor(duration) - DEFAULT_NEXT_EPISODE_OFFSET)
                        : 0);

                // Handle Next Episode button. Use >= rather than equality:
                // timeupdate can skip the exact second (seek, buffering, or
                // a long frame), which would otherwise miss the prompt.
                if (!isLastItemRef.current && effectiveNextEpisodeOffset > 0 && currentTime >= effectiveNextEpisodeOffset && currentTime < duration) {
                    if (!nextButtonRef.current) {
                        const nextButton = createButton('Next Episode', () => {
                            reportProgress(true);
                            playerRef.current.playlist.next();
                        });
                        setTimeout(() => {
                            nextButton.style.display = 'none';
                        }, 10000);
                        playerRef.current.el().appendChild(nextButton);
                        nextButtonRef.current = nextButton;
                    }
                }

                // Remove button when intro is skipped or video ends
                if (skipButtonRef.current && (currentTime >= introEndTimeSeconds || currentTime >= playerRef.current.duration())) {
                    playerRef.current.el().removeChild(skipButtonRef.current);
                    skipButtonRef.current = null;
                }

                if (nextButtonRef.current && (currentTime < effectiveNextEpisodeOffset || currentTime >= duration)) {
                    playerRef.current.el().removeChild(nextButtonRef.current);
                    nextButtonRef.current = null;
                }
            });

            playerRef.current.on('pause', function () {
                reportProgress(true);
            });

            playerRef.current.on('seeked', function () {
                reportProgress(true);
            });

            playerRef.current.on('useractive', function () {
                if (nextButtonRef?.current &&
                    introStartTimeSeconds <= playerRef.current.currentTime() &&
                    introEndTimeSeconds >= playerRef.current.currentTime() &&
                    nextButtonRef.current.style.display === 'none'
                ) {
                    nextButtonRef.current.style.display = 'block';
                }
            });

            playerRef.current.on('userinactive', function () {
                if (nextButtonRef?.current &&
                    introStartTimeSeconds <= playerRef.current.currentTime() &&
                    introEndTimeSeconds >= playerRef.current.currentTime() &&
                    nextButtonRef.current.style.display === 'block'
                ) {
                    nextButtonRef.current.style.display = 'none';
                }
            });

            playerRef.current.on('ended', function () {
                const duration = playerRef.current.duration();
                const finalPos =
                    typeof duration === "number" && Number.isFinite(duration) && duration > 0
                        ? duration
                        : playerRef.current.currentTime();
                reportProgress(true, false, finalPos);

                if (!isLastItemRef.current) {
                    playerRef.current.playlist.next();
                }
            });
        }

        // const handleVisibilityChange = () => {
        //     console.log("handleVisibilityChange")
        //     if (document.visibilityState === "hidden") {
        //         reportProgress(true, true);
        //     }
        // };

        // const handlePageHide = () => {
        //     reportProgress(true, true);
        // };

        // document.addEventListener("visibilitychange", handleVisibilityChange);
        // window.addEventListener("pagehide", handlePageHide);

        return () => {
            // document.removeEventListener("visibilitychange", handleVisibilityChange);
            // window.removeEventListener("pagehide", handlePageHide);
            clearResumeNotice();

            if (playerRef.current && !playerRef.current.isDisposed?.()) {
                const currentPos = playerRef.current.currentTime();
                if (
                    typeof currentPos === "number" &&
                    Number.isFinite(currentPos) &&
                    currentPos >= 1 &&
                    Math.abs(currentPos - lastSavedPosRef.current) >= 2
                ) {
                    reportProgress(true, true, currentPos);
                }
                playerRef.current.dispose();
            }
        };
    }, [video]);

    return (
        <div style={{
            position: 'relative',
            maxWidth: isFullscreen ? '100%' : '1200px',
            margin: isFullscreen ? '0' : '0 auto',
        }}>
            {resumeNotice && (
                <div className="vjs-resume-banner">
                    <span>Resumed from {resumeNotice}</span>
                    <button type="button" onClick={handleStartOver}>
                        Start over
                    </button>
                </div>
            )}
            <video
                ref={videoRef}
                crossOrigin="use-credentials"
                className="video-js vjs-default-skin"
                style={{ width: "100%", height: "100%" }}
            />
        </div>
    );
};
