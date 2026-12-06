// بانک سؤال‌های بازی فعل مضارع (سؤال ۲۱ تا ۵۰)
// answer = شماره گزینه درست در آرایه options (از ۰ شروع می‌شود)
// points: مصدر = ۱۰ ، بن ماضی = ۱۵ ، بن مضارع = ۲۰
// type: masdar | past | present

const QUESTIONS = [
  { id: 21, type: "masdar",  q: "مصدر فعل «دوید» چیست؟",           options: ["دویدن", "دوان", "دوید"],       answer: 0, points: 10 },
  { id: 22, type: "past",    q: "بن ماضی فعل «ماندن» کدام است؟",    options: ["مان", "ماند", "ماندن"],       answer: 1, points: 15 },
  { id: 23, type: "present", q: "بن مضارع فعل «بستن» کدام است؟",    options: ["بست", "بستن", "بند"],         answer: 2, points: 20 },
  { id: 24, type: "masdar",  q: "مصدر فعل «پوشیدم» چیست؟",          options: ["پوشیدن", "پوش", "پوشید"],     answer: 0, points: 10 },
  { id: 25, type: "past",    q: "بن ماضی فعل «بردن» کدام است؟",     options: ["بر", "بردن", "برد"],          answer: 2, points: 15 },
  { id: 26, type: "present", q: "بن مضارع فعل «پختن» کدام است؟",    options: ["پخت", "پز", "پختن"],          answer: 1, points: 20 },
  { id: 27, type: "masdar",  q: "مصدر فعل «ترسید» چیست؟",           options: ["ترس", "ترسیدن", "ترسید"],     answer: 1, points: 10 },
  { id: 28, type: "past",    q: "بن ماضی فعل «کشیدن» کدام است؟",    options: ["کشید", "کش", "کشیدن"],        answer: 0, points: 15 },
  { id: 29, type: "present", q: "بن مضارع فعل «فروختن» کدام است؟",  options: ["فروخت", "فروختن", "فروش"],    answer: 2, points: 20 },
  { id: 30, type: "masdar",  q: "مصدر فعل «رسیدم» چیست؟",           options: ["رسیدن", "رسید", "رس"],        answer: 0, points: 10 },
  { id: 31, type: "past",    q: "بن ماضی فعل «چرخیدن» کدام است؟",   options: ["چرخ", "چرخیدن", "چرخید"],     answer: 2, points: 15 },
  { id: 32, type: "present", q: "بن مضارع فعل «کشتن» کدام است؟",    options: ["کشت", "کش", "کشتن"],          answer: 1, points: 20 },
  { id: 33, type: "masdar",  q: "مصدر فعل «جنگید» چیست؟",           options: ["جنگ", "جنگیدن", "جنگید"],     answer: 1, points: 10 },
  { id: 34, type: "past",    q: "بن ماضی فعل «گریستن» کدام است؟",   options: ["گری", "گریست", "گریستن"],     answer: 1, points: 15 },
  { id: 35, type: "present", q: "بن مضارع فعل «پاشیدن» کدام است؟",  options: ["پاش", "پاشید", "پاشیدن"],     answer: 0, points: 20 },
  { id: 36, type: "masdar",  q: "مصدر فعل «آموخت» چیست؟",           options: ["آموز", "آموخت", "آموختن"],    answer: 2, points: 10 },
  { id: 37, type: "past",    q: "بن ماضی فعل «سوختن» کدام است؟",    options: ["سوز", "سوخت", "سوختن"],       answer: 1, points: 15 },
  { id: 38, type: "present", q: "بن مضارع فعل «بریدن» کدام است؟",   options: ["برید", "بر", "بریدن"],        answer: 1, points: 20 },
  { id: 39, type: "masdar",  q: "مصدر فعل «لرزید» چیست؟",           options: ["لرزیدن", "لرز", "لرزید"],     answer: 0, points: 10 },
  { id: 40, type: "past",    q: "بن ماضی فعل «چیدن» کدام است؟",     options: ["چین", "چید", "چیدن"],         answer: 1, points: 15 },
  { id: 41, type: "present", q: "بن مضارع فعل «شستن» کدام است؟",    options: ["شست", "شستن", "شوی"],         answer: 2, points: 20 },
  { id: 42, type: "masdar",  q: "مصدر فعل «تابید» چیست؟",           options: ["تابیدن", "تاب", "تابید"],     answer: 0, points: 10 },
  { id: 43, type: "past",    q: "بن ماضی فعل «پریدن» کدام است؟",    options: ["پر", "پریدن", "پرید"],        answer: 2, points: 15 },
  { id: 44, type: "present", q: "بن مضارع فعل «دوختن» کدام است؟",   options: ["دوخت", "دوز", "دوختن"],       answer: 1, points: 20 },
  { id: 45, type: "masdar",  q: "مصدر فعل «لغزید» چیست؟",           options: ["لغزیدن", "لغز", "لغزید"],     answer: 0, points: 10 },
  { id: 46, type: "past",    q: "بن ماضی فعل «کوبیدن» کدام است؟",   options: ["کوب", "کوبید", "کوبیدن"],     answer: 1, points: 15 },
  { id: 47, type: "present", q: "بن مضارع فعل «افزودن» کدام است؟",  options: ["افزود", "افزودن", "افزا"],    answer: 2, points: 20 },
  { id: 48, type: "masdar",  q: "مصدر فعل «خزید» چیست؟",            options: ["خزیدن", "خز", "خزید"],        answer: 0, points: 10 },
  { id: 49, type: "past",    q: "بن ماضی فعل «پذیرفتن» کدام است؟",  options: ["پذیر", "پذیرفتن", "پذیرفت"],  answer: 2, points: 15 },
  { id: 50, type: "present", q: "بن مضارع فعل «افروختن» کدام است؟", options: ["افروخت", "افروز", "افروختن"], answer: 1, points: 20 },
];

// ---- نمونه استفاده در بازی ----
// <script src="questions.js"></script>
//
// function checkAnswer(question, chosenIndex, state) {
//   if (chosenIndex === question.answer) state.score += question.points;
//   else state.lives -= 1;
// }
//
// برای اینکه جای گزینه درست همیشه ثابت نباشد، قبل از نمایش گزینه‌ها را بُر بزنید
// و جای جواب درست را دوباره پیدا کنید:
//
// function shuffled(question) {
//   const correct = question.options[question.answer];
//   const opts = [...question.options].sort(() => Math.random() - 0.5);
//   return { ...question, options: opts, answer: opts.indexOf(correct) };
// }
