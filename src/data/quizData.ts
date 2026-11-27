export interface QuizQuestion {
  id: string;
  category: 'space' | 'math';
  question: string;
  options: string[];
  answerIdx: number;
  fact: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'sp1',
    category: 'space',
    question: 'ما أقرب كوكب إلى الشمس في مجموعتنا الشمسية؟',
    options: ['الزهرة', 'عطارد', 'المريخ', 'الأرض'],
    answerIdx: 1,
    fact: 'عطارد هو أقرب كواكب المجموعة الشمسية إلى الشمس وأصغرها حجمًا.',
  },
  {
    id: 'sp2',
    category: 'space',
    question: 'أي كوكب يُعرف باسم "الكوكب الأحمر"؟',
    options: ['المشتري', 'زحل', 'المريخ', 'أورانوس'],
    answerIdx: 2,
    fact: 'يميل لون المريخ إلى الأحمر بسبب أكسيد الحديد المنتشر على سطحه.',
  },
  {
    id: 'sp3',
    category: 'space',
    question: 'ما أكبر كوكب في المجموعة الشمسية؟',
    options: ['المشتري', 'زحل', 'نبتون', 'الأرض'],
    answerIdx: 0,
    fact: 'المشتري عملاق غازي تفوق كتلته مجموع كتل بقية الكواكب معًا.',
  },
  {
    id: 'sp4',
    category: 'space',
    question: 'كم يستغرق ضوء الشمس تقريبًا للوصول إلى الأرض؟',
    options: ['8 ثوانٍ', '8 دقائق', '8 ساعات', 'يومان'],
    answerIdx: 1,
    fact: 'يقطع الضوء المسافة بين الشمس والأرض في نحو 8 دقائق و20 ثانية.',
  },
  {
    id: 'sp5',
    category: 'space',
    question: 'ما اسم المجرة التي تقع فيها مجموعتنا الشمسية؟',
    options: ['أندروميدا', 'درب التبانة', 'سحابة ماجلان', 'المثلث'],
    answerIdx: 1,
    fact: 'تحتوي مجرة درب التبانة على مئات المليارات من النجوم.',
  },
  {
    id: 'sp6',
    category: 'space',
    question: 'أي كوكب يتميز بحلقات جليدية وصخرية واضحة حوله؟',
    options: ['زحل', 'عطارد', 'المريخ', 'الزهرة'],
    answerIdx: 0,
    fact: 'حلقات زحل مكونة من مليارات قطع الجليد والصخور التي تدور حوله.',
  },
  {
    id: 'sp7',
    category: 'space',
    question: 'ما النجم الأقرب إلى كوكب الأرض؟',
    options: ['الشعرى اليمانية', 'نجم القطب', 'الشمس', 'سهيل'],
    answerIdx: 2,
    fact: 'الشمس هي نجم متوسط الحجم وأقرب النجوم إلينا على الإطلاق.',
  },
  {
    id: 'sp8',
    category: 'space',
    question: 'ما الجرم الفضائي الذي يحترق عند دخوله الغلاف الجوي مكونًا خطًا مضيئًا؟',
    options: ['الثقب الأسود', 'الشهاب', 'القمر', 'السديم'],
    answerIdx: 1,
    fact: 'الشهاب هو مسار ضوئي ينتج عن احتراق جسم صخري صغير في الغلاف الجوي.',
  },
  {
    id: 'ma1',
    category: 'math',
    question: 'إذا جمعت 12 نجمة ذهبية وكل نجمة تعطي 5 نقاط، فكم مجموع النقاط؟',
    options: ['50', '60', '72', '55'],
    answerIdx: 1,
    fact: '12 × 5 = 60 نقطة!',
  },
  {
    id: 'ma2',
    category: 'math',
    question: 'ما ناتج: (8 × 7) + 14؟',
    options: ['64', '70', '68', '72'],
    answerIdx: 1,
    fact: '8 × 7 = 56، وبإضافة 14 يصبح الناتج 70.',
  },
  {
    id: 'ma3',
    category: 'math',
    question: 'لديك 150 عملة، واشتريت ترقية بسعر 85 عملة. كم يتبقى معك؟',
    options: ['55', '65', '75', '60'],
    answerIdx: 1,
    fact: '150 - 85 = 65 عملة متبقية.',
  },
  {
    id: 'ma4',
    category: 'math',
    question: 'إذا حصلت على نجمة قوس قزح (+10) مع مضاعف كومبو ×4، فكم نقطة تكسب؟',
    options: ['40', '14', '20', '35'],
    answerIdx: 0,
    fact: '10 × 4 = 40 نقطة!',
  },
  {
    id: 'ma5',
    category: 'math',
    question: 'ما العدد التالي في النمط: 5 ، 10 ، 20 ، 40 ، ...؟',
    options: ['60', '70', '80', '100'],
    answerIdx: 2,
    fact: 'كل عدد يساوي ضعف العدد الذي يسبقه (40 × 2 = 80).',
  },
  {
    id: 'ma6',
    category: 'math',
    question: 'كم دقيقة في ساعتين ونصف؟',
    options: ['120 دقيقة', '140 دقيقة', '150 دقيقة', '160 دقيقة'],
    answerIdx: 2,
    fact: 'ساعتان = 120 دقيقة + 30 دقيقة = 150 دقيقة.',
  },
];

export function pickRandomQuiz(seedOffset = 0): QuizQuestion {
  const idx = Math.floor((Math.random() * QUIZ_QUESTIONS.length + seedOffset) % QUIZ_QUESTIONS.length);
  return QUIZ_QUESTIONS[idx];
}
