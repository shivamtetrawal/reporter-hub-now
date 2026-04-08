

# Plan: Enhance Profile & Video Player to YouTube-Level Quality

## Current State
- **Profile**: Has banner, avatar, tabs (Home/Videos/Reels/About), and a "More" slide-out menu. Decent but missing several YouTube polish details.
- **Video Player**: Has basic play/pause, mute, fullscreen, action pills (like/share/save), comments, and "Up next" sidebar. Missing progress bar, timestamp, speed controls, and mini-player.

---

## Changes

### 1. Video Player Enhancements (NewsDetail.tsx)

**Progress bar & seek**: Add a custom progress bar below the video with buffered/played indicators, time display (current / duration), and click-to-seek. YouTube's signature red progress bar.

**Playback speed**: Add a speed selector (0.5x, 1x, 1.25x, 1.5x, 2x) in the controls overlay.

**Double-tap seek**: Forward/backward 10 seconds on double-tap left/right side of the video (mobile UX).

**Mini-player on scroll**: When scrolling past the video, show a sticky mini-player at the bottom-right corner that keeps playing.

**Autoplay next**: After video ends, auto-navigate to the first "Up next" video with a 5-second countdown overlay.

**Like/Dislike split button**: Replace the flipped heart with a proper ThumbsUp/ThumbsDown icon pair in the action pills.

**Subscriber count in channel row**: Show follower count next to reporter name, like "1.2K subscribers".

**Collapsible description box**: YouTube-style rounded card for description that expands on click, showing full caption + tags + metadata.

### 2. Profile Page Enhancements (Profile.tsx)

**Larger banner with parallax**: Increase banner height, add subtle parallax on scroll.

**Channel handle display**: Show "@username" more prominently with a verified badge and subscriber count in YouTube's exact layout.

**Horizontal scrolling shelf**: On "Home" tab, show "Recent uploads" and "Popular uploads" as horizontal scrollable shelves with video thumbnails (like YouTube channel home).

**Playlists section**: Add a "Playlists" tab stub (even if empty) to match YouTube's channel layout.

**Customization dialog**: Allow editing channel description/bio directly from the About tab with an inline edit button.

**Video grid improvements**: Show duration badge on thumbnails, consistent 16:9 aspect ratio, hover overlay with timestamp.

### 3. Shared Component: VideoThumbnail

Create a reusable `VideoThumbnail` component used across Profile, Home feed, and Up Next sidebar:
- 16:9 aspect ratio
- Duration badge (bottom-right)
- Hover play icon overlay
- Progress bar if partially watched (from watch_history)

---

## Files to Create/Edit

| File | Action |
|---|---|
| `src/components/video/VideoPlayer.tsx` | **Create** — Extracted YouTube-style player with progress bar, speed, seek, mini-player |
| `src/components/video/VideoThumbnail.tsx` | **Create** — Reusable thumbnail with duration badge |
| `src/pages/NewsDetail.tsx` | **Edit** — Use new VideoPlayer, add autoplay, ThumbsUp/Down, description card, subscriber count |
| `src/pages/Profile.tsx` | **Edit** — Horizontal shelves, larger banner, playlists tab, inline bio edit |
| `src/index.css` | **Edit** — Add progress bar styles, mini-player animation |

## No database changes required — all UI/UX enhancements.

