import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  Dices,
  ExternalLink,
  Eye,
  Flame,
  Globe,
  Heart,
  Link2,
  Pencil,
  Quote,
  Send,
  Share2,
  Sparkles,
  Swords,
  Trash2,
} from 'lucide-react';
import { api } from '../lib/api/endpoints';
import { queryKeys } from '../lib/api/queryKeys';
import { getRankFromXp, pickRandomAvatarUrl } from '../lib/avatars';
import { formatNumber } from '../lib/format';
import { useAuthStore } from '../stores/useAuthStore';
import { useUiStore } from '../stores/useUiStore';
import type { ProfilePostItem, SocialLinks } from '../types/entities';
import { ActivityHeatmap } from '../components/shared/ActivityHeatmap';
import {
  Avatar,
  AvatarPickerModal,
  EmptyState,
  ErrorState,
  RankProgressCard,
} from '../components/shared/SharedComponents';
import { Badge, Button, Card, Input, Skeleton } from '../components/ui/primitives';
import { Dialog } from '../components/ui/overlay';
import { cn } from '../lib/cn';

const SOCIAL_PLATFORMS: Array<{
  key: keyof SocialLinks;
  label: string;
  placeholder: string;
  className: string;
  icon: (props: { className?: string }) => React.ReactNode;
}> = [
  {
    key: 'facebook',
    label: 'Facebook',
    placeholder: 'https://facebook.com/username',
    className: 'bg-[#1877F2]/10 text-[#1877F2] border-[#1877F2]/30 hover:bg-[#1877F2] hover:text-white',
    icon: ({ className }) => (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.84c0-2.52 1.49-3.91 3.77-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.89h2.78l-.45 2.91h-2.33V22c4.78-.76 8.44-4.92 8.44-9.94Z" />
      </svg>
    ),
  },
  {
    key: 'instagram',
    label: 'Instagram',
    placeholder: 'https://instagram.com/username',
    className: 'bg-[#E1306C]/10 text-[#E1306C] border-[#E1306C]/30 hover:bg-gradient-to-tr hover:from-[#F58529] hover:via-[#DD2A7B] hover:to-[#8134AF] hover:text-white hover:border-transparent',
    icon: ({ className }) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    ),
  },
  {
    key: 'threads',
    label: 'Threads',
    placeholder: 'https://threads.net/@username',
    className: 'bg-slate-900/10 text-text border-border-strong hover:bg-slate-900 hover:text-white dark:bg-white/10 dark:hover:bg-white dark:hover:text-slate-900',
    icon: ({ className }) => (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.84c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221Z" />
      </svg>
    ),
  },
  {
    key: 'x',
    label: 'X (Twitter)',
    placeholder: 'https://x.com/username',
    className: 'bg-slate-900/10 text-text border-border-strong hover:bg-slate-900 hover:text-white dark:bg-white/10 dark:hover:bg-white dark:hover:text-slate-900',
    icon: ({ className }) => (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    key: 'linkedin',
    label: 'LinkedIn',
    placeholder: 'https://linkedin.com/in/username',
    className: 'bg-[#0A66C2]/10 text-[#0A66C2] border-[#0A66C2]/30 hover:bg-[#0A66C2] hover:text-white',
    icon: ({ className }) => (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286ZM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065Zm1.782 13.019H3.555V9h3.564v11.452ZM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003Z" />
      </svg>
    ),
  },
  {
    key: 'youtube',
    label: 'YouTube',
    placeholder: 'https://youtube.com/@channel',
    className: 'bg-[#FF0000]/10 text-[#FF0000] border-[#FF0000]/30 hover:bg-[#FF0000] hover:text-white',
    icon: ({ className }) => (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
      </svg>
    ),
  },
  {
    key: 'github',
    label: 'GitHub',
    placeholder: 'https://github.com/username',
    className: 'bg-slate-800/10 text-text border-border-strong hover:bg-slate-900 hover:text-white dark:bg-white/10 dark:hover:bg-white dark:hover:text-slate-900',
    icon: ({ className }) => (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
      </svg>
    ),
  },
  {
    key: 'website',
    label: 'Website',
    placeholder: 'https://your-site.com',
    className: 'bg-accent-soft text-accent-fg border-accent/30 hover:bg-accent-strong hover:text-on-accent',
    icon: ({ className }) => <Globe className={className} />,
  },
];

const POST_MOODS = [
  '📚 Đang học',
  '🔥 Giữ streak',
  '🎯 Đạt mục tiêu',
  '💡 Mẹo hay',
  '⚔️ Thách đấu',
];

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  const m = Math.floor(diffSec / 60);
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} ngày trước`;
  return new Date(iso).toLocaleDateString('vi-VN');
}

export function ProfilePage() {
  const { userId } = useParams();
  const targetId = userId || 'me';
  const currentYear = new Date().getFullYear();

  const queryClient = useQueryClient();
  const authUser = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const pushToast = useUiStore((s) => s.pushToast);

  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [socialModalOpen, setSocialModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Composer state
  const [postContent, setPostContent] = useState('');
  const [postMood, setPostMood] = useState<string>('');
  const [posting, setPosting] = useState(false);

  // Edit profile form
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editQuote, setEditQuote] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Edit social links form
  const [socialDraft, setSocialDraft] = useState<SocialLinks>({});
  const [savingSocials, setSavingSocials] = useState(false);

  const viewedRef = useRef<string | null>(null);

  const profileQ = useQuery({
    queryKey: queryKeys.profile(targetId, currentYear),
    queryFn: () => api.profiles.get(targetId, currentYear),
  });

  // Record a profile view when visiting someone else's profile (once per targetId mount)
  useEffect(() => {
    const data = profileQ.data;
    if (!data || data.isOwner) return;
    if (viewedRef.current === data.id) return;
    viewedRef.current = data.id;
    api.profiles
      .recordView(data.id)
      .then((res) => {
        if (res.incremented) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.profile(targetId, currentYear) });
        }
      })
      .catch(() => {});
  }, [profileQ.data, queryClient, targetId, currentYear]);

  if (profileQ.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-64 w-full rounded-3xl" />
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-80 lg:col-span-4 rounded-2xl" />
          <Skeleton className="h-80 lg:col-span-8 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (profileQ.isError || !profileQ.data) {
    return <ErrorState message="Không thể tải hồ sơ người dùng." onRetry={() => profileQ.refetch()} />;
  }

  const p = profileQ.data;
  const rank = getRankFromXp(p.profile.xp);
  const socialLinks = p.profile.socialLinks ?? {};
  const activeSocials = SOCIAL_PLATFORMS.filter((sp) => Boolean(socialLinks[sp.key]));

  const openEditProfile = () => {
    setEditName(p.displayName);
    setEditBio(p.profile.bio ?? '');
    setEditQuote(p.profile.quote ?? '');
    setEditModalOpen(true);
  };

  const openEditSocials = () => {
    setSocialDraft({ ...socialLinks });
    setSocialModalOpen(true);
  };

  const handleRandomAvatar = async () => {
    const next = pickRandomAvatarUrl(p.avatarUrl);
    try {
      const updated = await api.users.updateProfile({ avatarUrl: next });
      setUser(updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile(targetId, currentYear) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
      pushToast({ title: 'Đã đổi avatar ngẫu nhiên!', variant: 'success' });
    } catch {
      pushToast({ title: 'Không thể đổi avatar.', variant: 'error' });
    }
  };

  const handleCopyProfileUrl = () => {
    const shareUrl = `${window.location.origin}/app/profile/${p.id}`;
    navigator.clipboard?.writeText(shareUrl).then(
      () => {
        setCopiedLink(true);
        pushToast({ title: 'Đã sao chép liên kết trang cá nhân!', variant: 'success' });
        setTimeout(() => setCopiedLink(false), 1800);
      },
      () => pushToast({ title: shareUrl }),
    );
  };

  const handleCreatePost = async () => {
    const clean = postContent.trim();
    if (!clean) return;
    setPosting(true);
    try {
      await api.profiles.createPost({
        content: clean,
        mood: postMood || undefined,
      });
      setPostContent('');
      setPostMood('');
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile(targetId, currentYear) });
      pushToast({ title: 'Đã đăng bài viết lên trang cá nhân!', variant: 'success' });
    } catch {
      pushToast({ title: 'Đăng bài thất bại.', variant: 'error' });
    } finally {
      setPosting(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await api.profiles.deletePost(postId);
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile(targetId, currentYear) });
      pushToast({ title: 'Đã xóa bài viết.', variant: 'default' });
    } catch {
      pushToast({ title: 'Không thể xóa bài viết.', variant: 'error' });
    }
  };

  const handleToggleLike = async (post: ProfilePostItem) => {
    try {
      await api.profiles.toggleLike(post.id);
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile(targetId, currentYear) });
    } catch {
      // ignore
    }
  };

  const handleSaveProfile = async () => {
    setSavingEdit(true);
    try {
      const updated = await api.users.updateProfile({
        displayName: editName.trim() || p.displayName,
        bio: editBio.trim(),
        quote: editQuote.trim(),
      });
      setUser(updated);
      setEditModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile(targetId, currentYear) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
      pushToast({ title: 'Đã cập nhật hồ sơ!', variant: 'success' });
    } catch {
      pushToast({ title: 'Cập nhật thất bại.', variant: 'error' });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSaveSocials = async () => {
    setSavingSocials(true);
    try {
      const res = await api.profiles.updateSocialLinks(socialDraft);
      if (authUser && p.isOwner && authUser.profile) {
        setUser({ ...authUser, profile: { ...authUser.profile, socialLinks: res.socialLinks } });
      }
      setSocialModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile(targetId, currentYear) });
      pushToast({ title: 'Đã cập nhật liên kết mạng xã hội!', variant: 'success' });
    } catch {
      pushToast({ title: 'Không thể lưu liên kết.', variant: 'error' });
    } finally {
      setSavingSocials(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Social Cover + Profile Identity Card */}
      <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-sm">
        {/* Cover Banner */}
        <div className="relative h-40 sm:h-48 w-full bg-gradient-brand">
          <div className="pointer-events-none absolute inset-0 bg-dots opacity-25 [mask-image:linear-gradient(to_left,black,transparent_75%)]" />
          <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-accent-2/40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 left-1/4 h-48 w-48 rounded-full bg-lime-bright/20 blur-3xl" />

          {/* Top Right Actions on Cover */}
          <div className="relative z-10 flex items-center justify-end gap-2 p-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-950/45 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md ring-1 ring-white/15 tabular-nums">
              <Eye className="h-3.5 w-3.5 text-teal-200" />
              {formatNumber(p.profile.viewCount)} lượt xem hồ sơ
            </span>
            <button
              type="button"
              onClick={handleCopyProfileUrl}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md ring-1 ring-white/25 transition hover:bg-white/28 cursor-pointer"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5 text-lime-bright" /> : <Share2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{copiedLink ? 'Đã copy link' : 'Chia sẻ'}</span>
            </button>
          </div>
        </div>

        {/* Identity Body */}
        <div className="px-5 pb-6 sm:px-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between -mt-14 sm:-mt-16">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="relative w-fit rounded-full bg-surface p-1 shadow-md">
                <Avatar
                  name={p.displayName}
                  avatarUrl={p.avatarUrl}
                  xp={p.profile.xp}
                  showRankBadge
                  editable={p.isOwner}
                  size="2xl"
                  onClick={p.isOwner ? () => setAvatarModalOpen(true) : undefined}
                />
              </div>

              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-heading text-2xl font-extrabold text-text sm:text-[28px]">
                    {p.displayName}
                  </h1>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold',
                      rank.badgeClass,
                    )}
                  >
                    <span>{rank.icon}</span>
                    <span>{rank.name}</span>
                  </span>
                  <Badge tone="accent">{p.profile.targetExam}</Badge>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Tham gia {new Date(p.createdAt).toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Flame className="h-3.5 w-3.5 fill-flame text-flame" />
                    {p.streak.current} ngày streak (Best {p.streak.best})
                  </span>
                </div>
              </div>
            </div>

            {p.isOwner && (
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm" onClick={handleRandomAvatar}>
                  <Dices className="h-4 w-4" /> Random Avatar
                </Button>
                <Button variant="outline" size="sm" onClick={openEditSocials}>
                  <Link2 className="h-4 w-4" /> Mạng xã hội
                </Button>
                <Button variant="navy" size="sm" onClick={openEditProfile}>
                  <Pencil className="h-4 w-4" /> Chỉnh sửa Profile
                </Button>
              </div>
            )}
          </div>

          {/* Bio + Quote */}
          <div className="mt-4 space-y-2.5 max-w-3xl">
            {p.profile.bio ? (
              <p className="text-sm leading-relaxed text-text">{p.profile.bio}</p>
            ) : p.isOwner ? (
              <button
                type="button"
                onClick={openEditProfile}
                className="text-xs italic text-text-subtle hover:text-accent cursor-pointer"
              >
                + Thêm giới thiệu ngắn (Bio) để mọi người hiểu thêm về bạn...
              </button>
            ) : null}

            {p.profile.quote && (
              <p className="inline-flex items-center gap-2 rounded-xl bg-bg-subtle px-3.5 py-2 text-xs italic text-text-muted">
                <Quote className="h-3.5 w-3.5 shrink-0 text-accent" />
                “{p.profile.quote}”
              </p>
            )}
          </div>

          {/* Social Links Row */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {activeSocials.map((sp) => {
              const href = socialLinks[sp.key]!;
              return (
                <a
                  key={sp.key}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`Mở ${sp.label} của ${p.displayName}`}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-150',
                    sp.className,
                  )}
                >
                  {sp.icon({ className: 'h-3.5 w-3.5' })}
                  <span>{sp.label}</span>
                  <ExternalLink className="h-3 w-3 opacity-70" />
                </a>
              );
            })}

            {activeSocials.length === 0 && p.isOwner && (
              <button
                type="button"
                onClick={openEditSocials}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border-strong px-3 py-1.5 text-xs font-medium text-text-muted hover:border-accent hover:text-accent transition cursor-pointer"
              >
                <Link2 className="h-3.5 w-3.5" />
                Thêm liên kết Facebook, Instagram, Threads, X...
              </button>
            )}
          </div>

          {/* Social Stats Bar */}
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 sm:grid-cols-5">
            {[
              { label: 'Lượt xem hồ sơ', value: formatNumber(p.profile.viewCount), icon: Eye, color: 'text-info' },
              { label: 'Bài viết', value: formatNumber(p.stats.postCount), icon: Sparkles, color: 'text-accent' },
              { label: 'Từ đã học', value: formatNumber(p.stats.totalWordsLearned), icon: BookOpen, color: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Phiên học xong', value: formatNumber(p.stats.totalSessions), icon: Flame, color: 'text-flame' },
              { label: 'Thắng thách đấu', value: formatNumber(p.stats.challengeWins), icon: Swords, color: 'text-xp-fg' },
            ].map((st) => {
              const Icon = st.icon;
              return (
                <div key={st.label} className="rounded-xl bg-bg-subtle/65 px-3 py-2.5 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <Icon className={cn('h-3.5 w-3.5', st.color)} />
                    <span className="font-heading text-lg font-extrabold text-text tabular-nums">
                      {st.value}
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-text-subtle">{st.label}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Sidebar Info Column */}
        <div className="space-y-5 lg:col-span-4">
          {/* XP Rank Progress */}
          <Card>
            <h2 className="mb-3 font-heading text-sm font-bold text-text">Hạng kinh nghiệm & Cấp độ</h2>
            <RankProgressCard
              xp={p.profile.xp}
              level={p.profile.level}
              levelTitle={p.profile.levelTitle}
              className="border-0 bg-bg-subtle/60"
            />
          </Card>

          {/* Badges Showcase */}
          <Card>
            <h2 className="mb-3 font-heading text-sm font-bold text-text">
              Huy hiệu thành tích ({p.badges.length})
            </h2>
            {p.badges.length === 0 ? (
              <p className="text-xs text-text-subtle">Chưa mở khóa huy hiệu nào.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {p.badges.map((b) => (
                  <Badge key={b.key} tone="xp" title={b.description} className="py-1">
                    <Award className="h-3.5 w-3.5" /> {b.name}
                  </Badge>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Feed Column (Heatmap + Post Composer + Timeline) */}
        <div className="space-y-5 lg:col-span-8">
          {/* Activity Heatmap (moved from Dashboard) */}
          <Card>
            <ActivityHeatmap
              data={p.heatmap}
              title={`Biểu đồ hoạt động học tập ${p.heatmap.year}`}
            />
          </Card>

          {/* Post Composer (Owner only) */}
          {p.isOwner && (
            <Card className="space-y-3">
              <div className="flex items-start gap-3">
                <Avatar name={p.displayName} avatarUrl={p.avatarUrl} xp={p.profile.xp} size="md" />
                <div className="flex-1 min-w-0">
                  <textarea
                    rows={3}
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    maxLength={1000}
                    placeholder="Hôm nay bạn học được từ vựng gì hay? Chia sẻ cột mốc, mẹo nhớ hoặc cảm nghĩ nhé..."
                    className="w-full resize-none rounded-2xl border border-border-strong bg-bg-subtle/50 p-3 text-sm text-text placeholder:text-text-subtle focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap gap-1.5">
                  {POST_MOODS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPostMood((prev) => (prev === m ? '' : m))}
                      className={cn(
                        'rounded-full border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer',
                        postMood === m
                          ? 'border-accent bg-accent-soft text-accent-fg'
                          : 'border-border bg-bg-subtle text-text-muted hover:border-accent/50',
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  loading={posting}
                  disabled={!postContent.trim()}
                  onClick={handleCreatePost}
                >
                  <Send className="h-3.5 w-3.5" /> Đăng bài
                </Button>
              </div>
            </Card>
          )}

          {/* Posts Timeline */}
          <div className="space-y-4">
            <h2 className="font-heading text-base font-bold text-text">
              Bài viết ({p.posts.length})
            </h2>

            {p.posts.length === 0 ? (
              <EmptyState
                icon={<Sparkles className="h-6 w-6" />}
                title={p.isOwner ? 'Chưa có bài viết nào' : `${p.displayName} chưa đăng bài viết nào`}
                description={
                  p.isOwner
                    ? 'Hãy đăng bài đầu tiên để chia sẻ hành trình chinh phục tiếng Anh của bạn!'
                    : 'Hãy quay lại sau để xem những cập nhật học tập mới nhé.'
                }
              />
            ) : (
              p.posts.map((post) => (
                <Card key={post.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        name={post.author.displayName}
                        avatarUrl={post.author.avatarUrl}
                        xp={post.author.xp}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-heading text-sm font-extrabold text-text">
                            {post.author.displayName}
                          </span>
                          <span className="text-[11px] font-semibold text-text-subtle">
                            • Lv.{post.author.level}
                          </span>
                          {post.mood && (
                            <Badge tone="accent" className="text-[10px]">
                              {post.mood}
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-text-subtle">
                          {formatRelativeTime(post.createdAt)}
                        </p>
                      </div>
                    </div>

                    {p.isOwner && (
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        aria-label="Xóa bài viết"
                        title="Xóa bài viết"
                        className="rounded-lg p-1.5 text-text-subtle hover:bg-danger-soft hover:text-danger transition cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <p className="whitespace-pre-line text-sm leading-relaxed text-text">
                    {post.content}
                  </p>

                  <div className="flex items-center gap-4 border-t border-border pt-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(post)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer',
                        post.likedByMe
                          ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                          : 'text-text-muted hover:bg-bg-subtle hover:text-text',
                      )}
                    >
                      <Heart className={cn('h-4 w-4', post.likedByMe && 'fill-current')} />
                      <span className="tabular-nums">{post.likesCount}</span>
                      <span>Thích</span>
                    </button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Avatar Picker Modal */}
      {p.isOwner && (
        <AvatarPickerModal
          open={avatarModalOpen}
          onClose={() => setAvatarModalOpen(false)}
          currentAvatarUrl={p.avatarUrl}
          onSaved={() => {
            void queryClient.invalidateQueries({ queryKey: queryKeys.profile(targetId, currentYear) });
          }}
        />
      )}

      {/* Edit Profile Info Dialog */}
      <Dialog
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Chỉnh sửa thông tin Profile"
        description="Cập nhật tên hiển thị, tiểu sử ngắn và câu quote trên trang cá nhân."
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-text-muted">Tên hiển thị</label>
            <Input value={editName} onChange={(e) => setEditName(e.target.value)} maxLength={80} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-text-muted">Giới thiệu ngắn (Bio)</label>
            <textarea
              rows={3}
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              maxLength={300}
              placeholder="Ví dụ: Đang ôn IELTS 7.5, học đều 15 phút mỗi tối..."
              className="w-full rounded-xl border border-border-strong bg-surface p-3 text-sm text-text focus:border-accent"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-text-muted">Quote cá nhân</label>
            <Input
              value={editQuote}
              onChange={(e) => setEditQuote(e.target.value)}
              maxLength={200}
              placeholder="Small daily progress beats occasional perfection."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditModalOpen(false)}>Hủy</Button>
            <Button variant="navy" loading={savingEdit} onClick={handleSaveProfile}>
              Lưu thay đổi
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Edit Social Links Dialog */}
      <Dialog
        open={socialModalOpen}
        onClose={() => setSocialModalOpen(false)}
        title="Liên kết mạng xã hội"
        description="Dán đường dẫn trang cá nhân của bạn (để trống nếu muốn ẩn). Người xem có thể nhấn vào icon để truy cập."
        maxWidth="max-w-xl"
      >
        <div className="grid max-h-[65vh] gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
          {SOCIAL_PLATFORMS.map((sp) => (
            <div key={sp.key}>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-text-muted">
                {sp.icon({ className: 'h-3.5 w-3.5' })}
                <span>{sp.label}</span>
              </label>
              <Input
                value={socialDraft[sp.key] ?? ''}
                onChange={(e) =>
                  setSocialDraft((prev) => ({ ...prev, [sp.key]: e.target.value }))
                }
                placeholder={sp.placeholder}
              />
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-end gap-2 border-t border-border pt-3">
          <Button variant="ghost" onClick={() => setSocialModalOpen(false)}>Hủy</Button>
          <Button variant="navy" loading={savingSocials} onClick={handleSaveSocials}>
            Lưu liên kết
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
