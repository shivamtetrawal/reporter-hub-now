

# Plan: Mini-Player, 500MB Upload, and Complete UI/UX Enhancement

## Summary
Add a persistent mini-player, increase upload limit to 500MB, and polish the entire app's UI/UX with a consistent, clean color system inspired by YouTube's design language — without cloning it.

---

## Changes

### 1. Mini-Player on Scroll (NewsDetail.tsx + VideoPlayer.tsx)
- Use `IntersectionObserver` on the main video container in `NewsDetail.tsx`
- When the video scrolls out of view and is playing, render a fixed mini-player at the bottom-right (above bottom nav on mobile)
- Mini-player shows: small video (280px wide on desktop, full-width strip on mobile), play/pause, close button, video title
- Clicking the mini-player scrolls back to the main video
- Close button stops playback and dismisses

### 2. Video Upload Size to 500MB (Upload.tsx + ChannelUpload.tsx)
- Update the file size validation check in both upload pages from current limit to 500MB (`500 * 1024 * 1024`)
- Storage bucket already configured for 500MiB in `supabase/config.toml`

### 3. Unified Color & Design System Cleanup (index.css + tailwind.config.ts)
- Reduce the number of accent colors — keep primary red, one neutral grey scale, and one accent blue
- Remove unused legacy tokens (`news-purple`, `news-orange`, `news-gold`) from active use
- Standardize card backgrounds, hover states, and border colors to a single consistent palette
- Clean up glass effects to be subtle and not overwhelming

### 4. Home Feed Polish (Home.tsx + NewsCard.tsx)
- Clean up the breaking news ticker — simpler, less flashy
- Standardize card spacing, font sizes, and thumbnail aspect ratios
- Remove visual clutter from NewsCard (simplify the action row, reduce icon count)
- Make the category chips cleaner with less color variation

### 5. Header & Navigation Cleanup (Header.tsx + BottomNav.tsx)
- Reduce logo size from `w-14 h-14` to `w-10 h-10` for cleaner header
- Tighten header padding and make the search bar more prominent
- Bottom nav: clean icon sizing, consistent active state indicator

### 6. Video Detail Page Polish (NewsDetail.tsx)
- Tighter spacing between video, title, channel row, and action pills
- Cleaner comment section with better input styling
- Consistent font weights and sizes throughout

### 7. Profile Page Polish (Profile.tsx)
- Cleaner tab styling with subtle underline indicators
- Consistent card shadows and spacing
- Better empty states for tabs with no content

### 8. Reels Page Polish (Reels.tsx)
- Cleaner overlay gradients
- Better touch interaction feedback
- Consistent action button styling with the rest of the app

---

## Files to Edit

| File | Changes |
|---|---|
| `src/components/video/VideoPlayer.tsx` | Expose `videoRef` via `forwardRef`, add `isPlaying` state callback |
| `src/pages/NewsDetail.tsx` | Add `IntersectionObserver` + fixed mini-player component |
| `src/pages/Upload.tsx` | Update file size limit to 500MB |
| `src/pages/ChannelUpload.tsx` | Update file size limit to 500MB |
| `src/index.css` | Consolidate color tokens, clean up glass effects, add mini-player styles |
| `src/components/layout/Header.tsx` | Reduce logo size, tighten padding |
| `src/components/layout/BottomNav.tsx` | Clean active states |
| `src/components/news/NewsCard.tsx` | Simplify action row, cleaner layout |
| `src/pages/Home.tsx` | Cleaner ticker, better section spacing |
| `src/pages/Profile.tsx` | Cleaner tabs, consistent spacing |
| `src/pages/Reels.tsx` | Polish overlay and action buttons |

## No database changes required.

