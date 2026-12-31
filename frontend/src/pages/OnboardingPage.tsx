import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { api } from '../lib/api/endpoints';
import { useAuthStore } from '../stores/useAuthStore';
import { useUiStore } from '../stores/useUiStore';
import type { ExamType, LevelType } from '../types/entities';
import { BrandLogo } from '../components/shared/SharedComponents';
import { Button, Card, Input, Progress } from '../components/ui/primitives';
import { cn } from '../lib/cn';

const EXAMS: Array<{ value: ExamType; title: string; desc: string }> = [
  { value: 'IELTS', title: 'IELTS Academic / General', desc: 'Từ học thuật, collocations, Reading & Writing Task 1–2.' },
  { value: 'TOEIC', title: 'TOEIC Listening & Reading', desc: 'Tiếng Anh công sở, email, hội họp, kinh doanh & thương mại.' },
  { value: 'GENERAL', title: 'General English', desc: 'Từ vựng đời sống, du lịch và giao tiếp tự nhiên hằng ngày.' },
];

const LEVELS: Array<{ value: LevelType; title: string; desc: string }> = [
  { value: 'BEGINNER', title: 'Beginner', desc: 'Mới bắt đầu hoặc muốn xây lại từ gốc.' },
  { value: 'FOUNDATION', title: 'Foundation', desc: 'Đã biết câu cơ bản, cần mở rộng chủ đề cốt lõi.' },
  { value: 'INTERMEDIATE', title: 'Intermediate', desc: 'Đọc hiểu văn bản vừa phải, muốn tăng tốc phản xạ.' },
  { value: 'UPPER_INTERMEDIATE', title: 'Upper-Intermediate', desc: 'Hướng tới mục tiêu thi điểm khá – giỏi.' },
  { value: 'ADVANCED', title: 'Advanced', desc: 'Tập trung collocations học thuật nâng cao & sắc thái từ.' },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const pushToast = useUiStore((s) => s.pushToast);

  const [step, setStep] = useState(1);
  const [targetExam, setTargetExam] = useState<ExamType>('IELTS');
  const [targetScore, setTargetScore] = useState('7.0');
  const [currentLevel, setCurrentLevel] = useState<LevelType>('FOUNDATION');
  const [wordsPerDay, setWordsPerDay] = useState(20);
  const [minutesPerDay, setMinutesPerDay] = useState(15);
  const [targetDate, setTargetDate] = useState('');
  const [saving, setSaving] = useState(false);

  if (user?.onboarded) {
    return <Navigate to="/app/dashboard" replace />;
  }

  const finish = async () => {
    setSaving(true);
    try {
      const updated = await api.users.onboarding({
        targetExam,
        targetScore: targetScore.trim() || undefined,
        currentLevel,
        wordsPerDay,
        minutesPerDay,
        targetDate: targetDate || null,
      });
      setUser(updated);
      pushToast({ title: 'Thiết lập lộ trình hoàn tất!', variant: 'success' });
      navigate('/app/dashboard', { replace: true });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-10">
      <div className="w-full max-w-xl">
        <div className="mb-6 flex items-center justify-between">
          <BrandLogo />
          <span className="text-xs font-semibold text-text-muted">Bước {step} / 4</span>
        </div>
        <Progress value={(step / 4) * 100} className="mb-6 h-2" />

        <Card className="p-6 sm:p-8">
          {step === 1 && (
            <div>
              <h1 className="font-heading text-xl font-extrabold">Mục tiêu chính của bạn là gì?</h1>
              <p className="mt-1 text-sm text-text-muted">Chúng tôi sẽ ưu tiên bộ từ vựng phù hợp nhất.</p>
              <div className="mt-5 space-y-2.5">
                {EXAMS.map((e) => (
                  <button
                    key={e.value}
                    type="button"
                    onClick={() => setTargetExam(e.value)}
                    className={cn(
                      'w-full rounded-2xl border p-4 text-left transition cursor-pointer',
                      targetExam === e.value
                        ? 'border-accent bg-accent-soft/40'
                        : 'border-border hover:bg-bg-subtle',
                    )}
                  >
                    <p className="font-heading text-sm font-bold text-text">{e.title}</p>
                    <p className="mt-0.5 text-xs text-text-muted">{e.desc}</p>
                  </button>
                ))}
              </div>
              {targetExam !== 'GENERAL' && (
                <div className="mt-4">
                  <label className="mb-1 block text-xs font-semibold text-text-muted">
                    Điểm mục tiêu tham khảo (tùy chọn)
                  </label>
                  <Input
                    value={targetScore}
                    onChange={(e) => setTargetScore(e.target.value)}
                    placeholder={targetExam === 'IELTS' ? 'Ví dụ: 7.0' : 'Ví dụ: 800'}
                  />
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div>
              <h1 className="font-heading text-xl font-extrabold">Trình độ hiện tại của bạn</h1>
              <p className="mt-1 text-sm text-text-muted">Bạn có thể thay đổi bất cứ lúc nào trong Cài đặt.</p>
              <div className="mt-5 space-y-2">
                {LEVELS.map((lv) => (
                  <button
                    key={lv.value}
                    type="button"
                    onClick={() => setCurrentLevel(lv.value)}
                    className={cn(
                      'w-full rounded-xl border p-3.5 text-left transition cursor-pointer',
                      currentLevel === lv.value
                        ? 'border-accent bg-accent-soft/40'
                        : 'border-border hover:bg-bg-subtle',
                    )}
                  >
                    <p className="font-heading text-sm font-bold">{lv.title}</p>
                    <p className="text-xs text-text-muted">{lv.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h1 className="font-heading text-xl font-extrabold">Cam kết nhỏ mỗi ngày</h1>
              <p className="mt-1 text-sm text-text-muted">Đều đặn 10–15 phút hiệu quả hơn học dồn cuối tuần.</p>

              <div className="mt-5">
                <p className="mb-2 text-xs font-semibold text-text-muted">Số từ mục tiêu mỗi ngày</p>
                <div className="grid grid-cols-3 gap-2.5">
                  {[10, 20, 30].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setWordsPerDay(w)}
                      className={cn(
                        'rounded-xl border py-3 font-heading text-base font-bold cursor-pointer',
                        wordsPerDay === w ? 'border-accent bg-accent-soft text-accent-fg' : 'border-border',
                      )}
                    >
                      {w} từ
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <p className="mb-2 text-xs font-semibold text-text-muted">Thời lượng mỗi ngày</p>
                <div className="grid grid-cols-4 gap-2">
                  {[5, 10, 15, 30].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMinutesPerDay(m)}
                      className={cn(
                        'rounded-xl border py-2.5 text-sm font-bold cursor-pointer',
                        minutesPerDay === m ? 'border-accent bg-accent-soft text-accent-fg' : 'border-border',
                      )}
                    >
                      {m} phút
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h1 className="font-heading text-xl font-extrabold">Ngày thi dự kiến (không bắt buộc)</h1>
              <p className="mt-1 text-sm text-text-muted">
                Để trống nếu bạn học tự do chưa chốt lịch thi.
              </p>
              <div className="mt-5">
                <Input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                />
              </div>
              <div className="mt-5 rounded-2xl bg-bg-subtle p-4 text-xs text-text-muted space-y-1">
                <p>• Mục tiêu: <strong className="text-text">{targetExam}</strong></p>
                <p>• Cấp độ: <strong className="text-text">{currentLevel}</strong></p>
                <p>• Nhịp học: <strong className="text-text">{wordsPerDay} từ • {minutesPerDay} phút/ngày</strong></p>
              </div>
            </div>
          )}

          <div className="mt-8 flex items-center justify-between">
            {step > 1 ? (
              <Button variant="ghost" onClick={() => setStep((s) => s - 1)}>
                <ArrowLeft className="h-4 w-4" /> Quay lại
              </Button>
            ) : (
              <span />
            )}

            {step < 4 ? (
              <Button variant="navy" onClick={() => setStep((s) => s + 1)}>
                Tiếp tục <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button variant="primary" loading={saving} onClick={finish}>
                <Check className="h-4 w-4" /> Bắt đầu học
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
