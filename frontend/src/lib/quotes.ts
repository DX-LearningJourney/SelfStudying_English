export interface InspiredQuote {
  id: number;
  en: string;
  vi: string;
  author: string;
  tag: 'Thói quen' | 'Ngôn ngữ' | 'Bền bỉ' | 'Tư duy';
}

/** 28 curated quotes for daily English micro-learning & motivation */
export const INSPIRED_QUOTES: InspiredQuote[] = [
  {
    id: 1,
    en: 'Small daily improvements over time lead to stunning results.',
    vi: 'Những tiến bộ nhỏ mỗi ngày theo thời gian sẽ tạo nên kết quả đáng kinh ngạc.',
    author: 'Robin Sharma',
    tag: 'Thói quen',
  },
  {
    id: 2,
    en: 'One language sets you in a corridor for life. Two languages open every door along the way.',
    vi: 'Một ngôn ngữ đặt bạn vào hành lang cuộc đời; hai ngôn ngữ mở ra mọi cánh cửa trên hành trình đó.',
    author: 'Frank Smith',
    tag: 'Ngôn ngữ',
  },
  {
    id: 3,
    en: 'Success is the sum of small efforts, repeated day in and day out.',
    vi: 'Thành công là tổng hòa của những nỗ lực nhỏ được lặp lại ngày qua ngày.',
    author: 'Robert Collier',
    tag: 'Bền bỉ',
  },
  {
    id: 4,
    en: 'To have another language is to possess a second soul.',
    vi: 'Biết thêm một ngôn ngữ mới là sở hữu thêm một tâm hồn thứ hai.',
    author: 'Charlemagne',
    tag: 'Ngôn ngữ',
  },
  {
    id: 5,
    en: 'Do not fear mistakes. There are none—only feedback for your next recall.',
    vi: 'Đừng sợ mắc lỗi; mỗi lần quên chỉ là tín hiệu giúp trí nhớ lần sau bền chặt hơn.',
    author: 'Miles Davis (Adapted)',
    tag: 'Tư duy',
  },
  {
    id: 6,
    en: 'The limits of my language mean the limits of my world.',
    vi: 'Giới hạn ngôn ngữ của tôi cũng chính là giới hạn thế giới của tôi.',
    author: 'Ludwig Wittgenstein',
    tag: 'Ngôn ngữ',
  },
  {
    id: 7,
    en: 'We are what we repeatedly do. Fluency, then, is not an act, but a habit.',
    vi: 'Sự lưu loát không đến từ một khoảnh khắc bứt phá, mà từ thói quen lặp lại mỗi ngày.',
    author: 'Will Durant (Adapted)',
    tag: 'Thói quen',
  },
  {
    id: 8,
    en: 'It does not matter how slowly you go as long as you do not stop.',
    vi: 'Bạn đi chậm thế nào không quan trọng, miễn là bạn không dừng lại.',
    author: 'Confucius',
    tag: 'Bền bỉ',
  },
  {
    id: 9,
    en: 'Ten focused minutes today beats two exhausted hours next Sunday.',
    vi: 'Mười phút tập trung hôm nay giá trị hơn hai tiếng mệt mỏi vào cuối tuần sau.',
    author: 'Self-Studying Philosophy',
    tag: 'Thói quen',
  },
  {
    id: 10,
    en: 'A different language is a different vision of life.',
    vi: 'Mỗi ngôn ngữ mới mở ra một góc nhìn mới về cuộc sống.',
    author: 'Federico Fellini',
    tag: 'Ngôn ngữ',
  },
  {
    id: 11,
    en: 'The secret of getting ahead is getting started.',
    vi: 'Bí quyết để tiến lên phía trước đơn giản là bắt đầu ngay lúc này.',
    author: 'Mark Twain',
    tag: 'Tư duy',
  },
  {
    id: 12,
    en: 'Words are free. It is how you connect them in context that builds your voice.',
    vi: 'Từ vựng là miễn phí; cách bạn đặt chúng vào ngữ cảnh mới tạo nên tiếng nói riêng.',
    author: 'Lexi Coach',
    tag: 'Ngôn ngữ',
  },
  {
    id: 13,
    en: 'Little by little, a little becomes a lot.',
    vi: 'Tích tiểu thành đại — từng chút một sẽ hóa thành gia tài từ vựng lớn.',
    author: 'Tanzanian Proverb',
    tag: 'Bền bỉ',
  },
  {
    id: 14,
    en: 'Motivation gets you going, but discipline keeps your streak growing.',
    vi: 'Động lực giúp bạn khởi đầu, nhưng kỷ luật mới giữ chuỗi ngày học luôn rực cháy.',
    author: 'John C. Maxwell (Adapted)',
    tag: 'Thói quen',
  },
  {
    id: 15,
    en: 'Learning another language is not only learning different words, but learning another way to think.',
    vi: 'Học ngoại ngữ không chỉ là học từ mới, mà còn là học một cách tư duy mới.',
    author: 'Flora Lewis',
    tag: 'Ngôn ngữ',
  },
  {
    id: 16,
    en: 'You do not have to be great to start, but you have to start to be great.',
    vi: 'Bạn không cần giỏi rồi mới bắt đầu, nhưng phải bắt đầu thì mới có thể giỏi lên.',
    author: 'Zig Ziglar',
    tag: 'Tư duy',
  },
  {
    id: 17,
    en: 'Active recall feels harder than rereading—and that effort is where memory forms.',
    vi: 'Tự nhớ lại luôn khó hơn đọc lướt, nhưng chính độ khó ấy là nơi trí nhớ dài hạn hình thành.',
    author: 'Cognitive Science Note',
    tag: 'Tư duy',
  },
  {
    id: 18,
    en: 'Drop by drop is the water pot filled.',
    vi: 'Từng giọt từng giọt nhỏ cũng làm đầy cả bình nước lớn.',
    author: 'Dhammapada',
    tag: 'Bền bỉ',
  },
  {
    id: 19,
    en: 'Language is the road map of a culture. It tells you where its people come from and where they are going.',
    vi: 'Ngôn ngữ là tấm bản đồ văn hóa, dẫn lối bạn kết nối với thế giới rộng lớn.',
    author: 'Rita Mae Brown',
    tag: 'Ngôn ngữ',
  },
  {
    id: 20,
    en: 'Action is the foundational key to all confidence.',
    vi: 'Hành động đều đặn là chìa khóa nền tảng của mọi sự tự tin.',
    author: 'Pablo Picasso',
    tag: 'Tư duy',
  },
  {
    id: 21,
    en: 'An investment in knowledge pays the best interest.',
    vi: 'Đầu tư vào tri thức luôn mang lại khoản sinh lời xứng đáng nhất.',
    author: 'Benjamin Franklin',
    tag: 'Tư duy',
  },
  {
    id: 22,
    en: 'Never miss twice. If yesterday slipped away, reclaim your rhythm with five minutes today.',
    vi: 'Đừng bỏ lỡ hai ngày liên tiếp; nếu hôm qua bận rộn, hãy lấy lại nhịp bằng 5 phút hôm nay.',
    author: 'James Clear (Adapted)',
    tag: 'Thói quen',
  },
  {
    id: 23,
    en: 'Every expert speaker once paused to look up simple words.',
    vi: 'Mọi người nói tiếng Anh trôi chảy đều từng bắt đầu từ việc tra những từ đơn giản nhất.',
    author: 'Self-Studying Community',
    tag: 'Bền bỉ',
  },
  {
    id: 24,
    en: 'Knowledge of languages is the doorway to wisdom.',
    vi: 'Tri thức về ngôn ngữ chính là cánh cửa dẫn tới sự thông thái.',
    author: 'Roger Bacon',
    tag: 'Ngôn ngữ',
  },
  {
    id: 25,
    en: 'What we learn with pleasure we never forget.',
    vi: 'Những gì ta học với niềm hứng khởi sẽ đọng lại bền lâu nhất.',
    author: 'Alfred Mercier',
    tag: 'Tư duy',
  },
  {
    id: 26,
    en: 'Energy and persistence conquer all things.',
    vi: 'Năng lượng tích cực và sự kiên trì sẽ chinh phục mọi mục tiêu.',
    author: 'Benjamin Franklin',
    tag: 'Bền bỉ',
  },
  {
    id: 27,
    en: 'Your future band score is quietly built in ordinary fifteen-minute sessions.',
    vi: 'Điểm số mục tiêu trong tương lai được xây âm thầm từ những buổi học 15 phút bình dị.',
    author: 'Self-Studying Philosophy',
    tag: 'Thói quen',
  },
  {
    id: 28,
    en: 'Live as if you were to die tomorrow. Learn as if you were to live forever.',
    vi: 'Hãy sống trọn vẹn hôm nay và học tập như thể hành trình khám phá là vô tận.',
    author: 'Mahatma Gandhi',
    tag: 'Bền bỉ',
  },
];

export function pickRandomQuote(excludeId?: number): InspiredQuote {
  const pool = excludeId ? INSPIRED_QUOTES.filter((q) => q.id !== excludeId) : INSPIRED_QUOTES;
  const list = pool.length > 0 ? pool : INSPIRED_QUOTES;
  return list[Math.floor(Math.random() * list.length)];
}
