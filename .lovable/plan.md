

# Admin Panel Enhancement Plan — MSS Newz Studio

## Current State

The admin panel already has 12 tabs: Dashboard, Analytics, Users, News Content, Channels, Comments, Payments, Referrals, Payouts, Broadcast, Support Chat, and Settings.

## Proposed New Features & Enhancements

### 1. Content Moderation Queue (New Tab)
A dedicated moderation view combining pending news AND channel posts in a single priority-sorted feed. Admin can approve/reject with one click, add rejection reasons, and batch-select multiple items for bulk actions.

### 2. Audit Log / Activity Log (New Tab)
Track every admin action (approval, rejection, role change, payout, boost, ban) with timestamps, action type, and target user/post. Stored in a new `audit_logs` table. Gives full transparency of who did what and when.

### 3. Reports & Export
- Add CSV/Excel export buttons to Users, Payments, Referrals, and Payouts tables
- Date range filters on all data tables
- Generate downloadable revenue reports

### 4. User Management Enhancements
- **Ban/Suspend** users with reason and duration (add `is_banned`, `ban_reason`, `banned_until` columns to profiles)
- **Bulk role change** — select multiple users and change role at once
- **Subscription management** — manually extend/revoke subscriptions with date picker
- **User verification status** — mark Aadhar as verified/unverified with badge

### 5. Content Scheduling & Featuring
- **Schedule posts** — set a future publish date for approved content
- **Featured content carousel** — mark posts as "Featured" and control the order they appear on the home page
- **Pin announcements** — pin important news to the top of the feed

### 6. Geo & Category Insights (Analytics Enhancement)
- Heatmap or table showing content distribution by state/district
- Category-wise engagement breakdown (views, likes per category)
- Time-of-day posting patterns chart

### 7. System Health & Alerts Panel (Settings Enhancement)
- Show storage usage across buckets (news-videos, channel-content, avatars)
- Active sessions count (from user_activity)
- Subscription expiry alerts dashboard (users expiring in 7/14/30 days)
- Failed payment tracking

### 8. Automated Rules Engine (New Section in Settings)
- Auto-approve content from trusted reporters (configurable trust level)
- Auto-flag content with specific keywords
- Set daily/weekly content limits per reporter

---

## Technical Implementation

### Database Changes
1. New `audit_logs` table: `id`, `admin_id`, `action_type`, `target_type`, `target_id`, `details (jsonb)`, `created_at`
2. Add to `profiles`: `is_banned (bool)`, `ban_reason (text)`, `banned_until (timestamptz)`
3. Add to `news`: `scheduled_at (timestamptz)`, `pin_order (int)`
4. RLS: audit_logs readable by admins only, insertable by admins

### File Changes
- **`src/pages/AdminPanel.tsx`** — Add new sidebar items (Moderation, Audit Log), implement all new UI sections, add export functions, ban/suspend dialogs, date range filters
- **Migration SQL** — Create `audit_logs` table, add new columns to `profiles` and `news`

### Key Patterns
- All new tabs follow existing YouTube Studio dark theme design
- Use existing `recharts` for new analytics charts
- CSV export via client-side Blob generation
- Audit logging added to every existing admin action (approve, reject, role change, boost, payout)

---

## Summary of New Sidebar Tabs (4 → 16 total)

| Existing (12) | New (4) |
|---|---|
| Dashboard, Analytics, Users, News, Channels, Comments, Payments, Referrals, Payouts, Broadcast, Support Chat, Settings | Moderation Queue, Audit Log, Reports, System Health |

