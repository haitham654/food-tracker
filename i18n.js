// English / Arabic switch. Arabic is the source language; English is applied by
// translating text nodes and a few attributes in the page (exact strings + patterns).
import * as P from './plan.js?v=35';

export let lang = localStorage.getItem('ft-lang') === 'en' ? 'en' : 'ar';

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_S = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
const DAYS_S_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MEALS = { 'الفطور': 'Breakfast', 'الغداء': 'Lunch', 'العشاء': 'Dinner', 'سناك': 'Snack' };

const D = {
  // ---- page chrome ----
  'عداد أكلي': 'My Food Tracker', 'الرئيسية': 'Home', 'اليوميات': 'Diary', 'التمرين': 'Workout', 'الوزن': 'Weight', 'التقدم': 'Progress', 'الخطة': 'Plan', 'خطتي': 'My plan', 'حسابي': 'Account',
  'اليوم': 'Today', 'أمس': 'Yesterday', 'اليوم السابق': 'Previous day', 'اليوم التالي': 'Next day',
  'ربط قاعدة البيانات': 'Connect database', 'الصق رابط مشروع Supabase والمفتاح العام.': 'Paste your Supabase project URL and public key.',
  'سجّل دخولك، بياناتك محفوظة في السحابة.': 'Sign in. Your data is saved in the cloud.', 'الإيميل': 'Email', 'كلمة المرور': 'Password', 'دخول': 'Sign in',
  'السعرات': 'Calories', 'الباقي = الهدف − الأكل': 'Remaining = Goal − Food', 'الهدف': 'Goal', 'الأكل': 'Food', 'الباقي': 'Remaining', 'باقي': 'left', 'زيادة': 'over',
  'بروتين': 'Protein', 'كارب': 'Carbs', 'دهون': 'Fat', 'سعرة': 'kcal', 'كجم': 'kg',
  'الفطور': 'Breakfast', 'الغداء': 'Lunch', 'العشاء': 'Dinner', 'سناك': 'Snack',
  '+ إضافة أكل': '+ Add food', 'إضافة أكل': 'Add food', '💧 الماي': '💧 Water', 'الماي': 'Water', 'كل علبة 0.33 لتر، الهدف 9 علب (3 لتر).': 'Each can is 0.33 L. Goal: 9 cans (3 L).',
  'لسا ما انحفظ': 'Not saved yet',
  'طاقتي عالية': 'High energy', 'طاقتي نص نص': 'Low energy', 'مؤقت الراحة يبدأ لما تشيك جولة': 'Rest timer starts when you check a set', 'إيقاف': 'Stop', '💡 ملاحظات': '💡 Tips',
  'ارتاح، لا تستعجل': 'Rest, take your time', 'يلا الجولة الجاية 💪': 'Next set 💪', 'خلصت الجولة': 'Set done',
  'الوزن كجم': 'Weight kg', 'العدات': 'Reps', '🎥 فيديو الطريقة': '🎥 How-to video', '🖼️ صور': '🖼️ Pictures',
  'الجولات اللي تشيكها تنحفظ بتاريخ اليوم.': 'Sets you check are saved under today’s date.', 'استرجاع العضل يصير بالراحة.': 'Muscles recover on rest days.',
  'وزن اليوم (كجم)': 'Today’s weight (kg)', '📐 مقاسات الجسم': '📐 Body measurements', '% دهون (طريقة البحرية)': '% body fat (US Navy)', 'الرقبة': 'Neck', 'الخصر': 'Waist', 'الصدر': 'Chest', 'الأكتاف': 'Shoulders', 'الذراع': 'Arm', 'الفخذ': 'Thigh', 'الورك': 'Hip', 'سم': 'cm', 'الدهون %': 'Body fat %', 'طريقة القياس': 'How to measure',
  'الرقبة:': 'Neck:', 'الخصر:': 'Waist:', 'الصدر:': 'Chest:', 'الأكتاف:': 'Shoulders:', 'الذراع:': 'Arm:', 'الفخذ:': 'Thigh:', 'الورك:': 'Hip:',
  'تحت تفاحة آدم على طول، والشريط مايل شوي لقدام': 'just below the Adam’s apple, tape tilted slightly forward', 'عند السرة، بعد ما تطلع نفَسك عادي، وبدون ما تشفط بطنك': 'at the navel, after a normal exhale, without sucking in', 'على مستوى الحلمة': 'at nipple level', 'أعرض نقطة حولها': 'around the widest point', 'مشدودة، أعرض نقطة': 'flexed, widest point', 'أعرض نقطة': 'widest point',
  'خذ كل قياس مرتين واكتب المتوسط، والشريط ملامس الجلد بدون ما يضغط.': 'Take each measurement twice and enter the average, tape touching the skin without pressing.',
  'نسبة الدهون تنحسب من الرقبة والخصر وطولك 169 سم. تقديرية وممكن تفرق 3 إلى 4%، بس ممتازة لمتابعة النزول. القياس الكامل كل جمعة الصبح.': 'Body fat is calculated from neck, waist and your height (169 cm). It’s an estimate (±3–4%) but great for tracking progress. Full measurements every Friday morning.',
  'ما فيه قياسات للحين، أول قياس كامل الجمعة الصبح.': 'No measurements yet; first full set is Friday morning.', 'اكتب قياس واحد على الأقل': 'Enter at least one measurement',
  '📏 الخصر والدهون': '📏 Waist & body fat', 'سم خصر': 'cm waist', '% دهون': '% body fat', 'الخصر (سم)': 'Waist (cm)', 'الدهون %': 'Body fat %', 'قِس الخصر عند السرة الصبح قبل الأكل، مرة بالأسبوع تكفي.': 'Measure your waist at the navel in the morning before eating; once a week is enough.', 'اكتب الخصر أو الدهون': 'Enter waist or body fat', 'انحفظ ✓': 'Saved ✓', 'حفظ': 'Save', 'وزن اليوم': 'Today’s weight', 'وزّن نفسك كل صباح بعد الحمام وقبل الأكل': 'Weigh yourself every morning after the bathroom, before eating',
  'آخر 30 يوم': 'Last 30 days', 'السجل': 'History', 'ما فيه أوزان مسجلة.': 'No weights logged yet.', 'حذف': 'Delete', 'سجّل وزنك يومين أو أكثر عشان يطلع الرسم': 'Log your weight 2+ days to see the chart',
  'متوسط السعرات (7 أيام)': 'Avg calories (7 days)', 'متوسط البروتين': 'Avg protein', 'أيام متتالية تسجيل': 'Day logging streak', 'السعرات آخر 7 أيام': 'Calories, last 7 days', 'البروتين آخر 7 أيام': 'Protein, last 7 days',
  'أهدافي اليومية': 'My daily goals', 'البروتين (جم)': 'Protein (g)', 'الكارب (جم)': 'Carbs (g)', 'الدهون (جم)': 'Fat (g)', 'بروتين (جم)': 'Protein (g)', 'كارب (جم)': 'Carbs (g)', 'دهون (جم)': 'Fat (g)', 'حفظ الأهداف': 'Save goals',
  'تغيير كلمة المرور': 'Change password', 'كلمة المرور الحالية': 'Current password', 'كلمة المرور الجديدة (8 أحرف أو أكثر)': 'New password (8+ characters)', 'أعد كتابة الجديدة': 'Repeat new password',
  'تنزيل نسخة احتياطية': 'Download backup', 'تسجيل خروج': 'Sign out',
  'دوّر على أكل': 'Search food', 'الأكلات': 'Foods', 'أكل جديد': 'New food', 'اسم الأكل': 'Food name', 'الكمية': 'Amount', 'أضف': 'Add', 'احفظه في قائمة أكلاتي': 'Save to my foods', 'إغلاق': 'Close',
  'أكلاتي': 'My foods', 'آخر شي أكلته': 'Recent', 'وجبات خطتي': 'Plan meals', 'حذف من أكلاتي': 'Remove from my foods', 'بروتين جم': 'Protein g', 'كارب جم': 'Carbs g', 'دهون جم': 'Fat g',
  'المدرب': 'Coach', 'المدرب 🤖': 'Coach 🤖', 'محادثة جديدة': 'New chat', 'إرسال': 'Send', 'قول لي وش أكلت، وزنك، تمرينك، أو اسألني…': 'Tell me what you ate, your weight, your workout, or ask me…',
  'يكتب': 'typing', 'أنا مدربك. قول لي وش أكلت أو وزنك أو تمرينك وأسجله لك وأقولك كم باقي، أو اسألني أي شي عن خطتك.': 'I’m your coach. Tell me what you ate, your weight or your workout and I’ll log it and tell you what’s left, or ask me anything about your plan.',
  // ---- toasts / messages ----
  'انحذف': 'Deleted', 'انحذف من أكلاتي': 'Removed from my foods', 'انحفظ التعديل': 'Change saved', '🔄 فيه تحديث جديد، اضغط': '🔄 New update, tap to load', 'ما فيه نت': 'No internet', 'اكتب وزن صحيح': 'Enter a valid weight', 'انحفظت الأهداف ✓': 'Goals saved ✓',
  'تغيرت كلمة المرور ✓': 'Password changed ✓', 'كلمة المرور الجديدة لازم 8 أحرف أو أكثر': 'New password must be 8+ characters', 'الجديدة وتأكيدها مو نفس الشي': 'The two new passwords don’t match',
  'الجديدة نفس الحالية': 'New password is the same as the current one', 'كلمة المرور الحالية غلط': 'Current password is wrong', 'كلمة المرور ضعيفة، جرب وحدة أقوى': 'Password too weak, try a stronger one', 'تأكد من النت وجرب مرة ثانية': 'Check your connection and try again',
  'يجهز النسخة…': 'Preparing backup…', 'ما قدرت أنزل النسخة، تأكد من النت': 'Couldn’t download the backup, check your connection', 'الإيميل أو كلمة المرور غلط': 'Wrong email or password',
  'أشتغل من النسخة المحلية، بيحفظ لما يرجع النت': 'Working offline, will save when you’re back online', 'كل شي محفوظ': 'Everything saved', 'تم ✓': 'Done ✓', 'ما قدرت أوصل للمدرب، جرب مرة ثانية.': 'Couldn’t reach the coach, try again.',
  'تبدأ محادثة جديدة؟ (اللي سجلته يبقى محفوظ)': 'Start a new chat? (what you logged stays saved)', 'فيه بيانات ما انحفظت للحين. تطلع؟': 'Some data isn’t saved yet. Sign out anyway?', 'تسجيل خروج؟': 'Sign out?',
  // ---- dashboard ----
  'صباح الخير': 'Good morning', 'هلا والله': 'Good afternoon', 'مساء الخير': 'Good evening', 'أيام متتالية سجّلت فيها أكلك': 'Days in a row you logged food', 'يوم': 'days',
  'سعرة باقية': 'kcal left', 'سعرة زيادة': 'kcal over', 'أكلت': 'Eaten', 'تمرين اليوم': 'Today’s workout', 'راحة 😴': 'Rest 😴', 'استرجع وارتاح': 'Recover and relax',
  '+ علبة': '+ 1 can', 'سجّل كل يوم الصبح': 'Log every morning', 'سجّل وزنك الصبح': 'Log your weight in the morning', 'شي خفيف': 'Something light',
  'آخر ٧ أيام': 'Last 7 days', 'اتجاه الوزن': 'Weight trend', '🍳 سجّل أكل': '🍳 Log food', '💪 ابدأ التمرين': '💪 Start workout', '⚖️ سجّل وزن': '⚖️ Log weight',
  'تعديت هدفك اليوم شوي، عادي. بكرة يوم جديد، والمهم الاستمرار 💪': 'A bit over today, no problem. Tomorrow’s a new day; consistency is what counts 💪',
  'قربت توصل هدفك، لو جعت خذ شي خفيف مثل زبادي يوناني.': 'Almost at your goal. If you’re hungry, have something light like Greek yogurt.',
  'ماشي صح 👌 كمّل على نفس الرتم.': 'On track 👌 keep it up.',
  'الخطوات': 'Steps', 'خطوات اليوم': 'Today’s steps', 'ساعات نوم البارحة': 'Hours slept last night', 'اكتب رقم صحيح': 'Enter a valid number', 'انحفظ ✓': 'Saved ✓', 'النوم': 'Sleep', '✅ وصلت هدف 8,000': '✅ Hit your 8,000 goal', 'الهدف 8,000 خطوة': 'Goal: 8,000 steps', '✅ نوم كافي': '✅ Enough sleep', 'الهدف 7 ساعات': 'Goal: 7 hours', 'س': 'h', 'د': 'm',
  // ---- quick foods (plan) ----
  'فطور البيض (3 بيض + بياض + بطاطس + كوسا)': 'Egg breakfast (3 eggs + whites + potato + zucchini)', 'شيكر الشوفان (شوفان + موزة + سكوب + شيا)': 'Oat shake (oats + banana + scoop + chia)',
  'غدا رز 150 + دجاج 150 + سلطة': 'Lunch: rice 150 + chicken 150 + salad', 'غدا المطعم المصري': 'Egyptian restaurant lunch', '3 تمرات + قهوة': '3 dates + coffee', 'سطلة الدجاج': 'Chicken salad bowl',
  'مقلاة الكوسا': 'Zucchini skillet', 'بول التونة': 'Tuna bowl', 'خضار + دجاج': 'Veg + chicken', 'زبادي يوناني 150 جم': 'Greek yogurt 150 g', 'سكوب بروتين': 'Protein scoop', 'فشار البيت 30 جم': 'Homemade popcorn 30 g',
  'بيضة كاملة': 'Whole egg', 'صدر دجاج 100 جم مطبوخ': 'Chicken breast 100 g cooked', 'رز مطبوخ 100 جم': 'Cooked rice 100 g', 'بطاطس 100 جم': 'Potato 100 g', 'موزة': 'Banana', 'ملعقة زيت': 'Tbsp oil', 'بيبسي دايت': 'Diet Pepsi', 'الوجبة الحرة': 'Free meal',
  // ---- plan page ----
  '🏋️ جدول التمرين': '🏋️ Workout schedule', 'تسجّل أوزانك وعداتك من صفحة التمرين تحت.': 'Log your weights and reps from the Workout tab below.', '🍽 يوم أكل من أكلك': '🍽 A day of your food', '🥗 قوالب العشا': '🥗 Dinner templates',
  '🦾 كتف مرتاح بعد العملية': '🦾 Shoulder-friendly after surgery', 'بدل هذا': 'Instead of', 'سوّ هذا': 'Do this', '📈 التدرج وكسر الثبات': '📈 Progression & plateaus', 'الحين': 'Now', 'الجديد': 'New',
  '⚡ الطاقة والنوم': '⚡ Energy & sleep', '💊 المكملات': '💊 Supplements', 'ديلود مخطط': 'Planned deload', '📋 المتابعة كل جمعة': '📋 Friday check-in', 'اللي يصير': 'If this happens', 'وش تسوي': 'Do this',
  'متوسط الوزن الأسبوعي': 'Weekly average weight', 'مقاس الخصر عند السرة (صباحاً)': 'Waist at the navel (morning)', 'صور أمامية وجانبية وخلفية كل أسبوعين': 'Front, side and back photos every 2 weeks', 'كم يوم تمرنت، ومتوسط الخطوات والنوم': 'Days trained, average steps and sleep',
  'تنزل 0.3–0.6 كجم بالأسبوع': 'Losing 0.3–0.6 kg a week', 'كمّل': 'Keep going', 'الوزن والخصر ثابتين أسبوعين': 'Weight and waist flat for 2 weeks', 'زد 2,000 خطوة، ولو بعد أسبوعين ثابت انقص 150 سعرة': 'Add 2,000 steps; if still flat after 2 weeks, cut 150 kcal',
  'تنزل أكثر من 0.8 كجم أو أوزانك تنزل': 'Losing more than 0.8 kg or your lifts drop', 'زد 150–200 سعرة': 'Add 150–200 kcal', 'الوزن ثابت والخصر ينزل': 'Weight flat, waist dropping', 'ممتاز، تبني عضل وتحرق دهون': 'Great: building muscle and burning fat',
  'تعب متراكم وأوزان تنزل أسبوعين': 'Built-up fatigue and lifts dropping for 2 weeks', 'ديلود بدري': 'Deload early',
  'كل 6–8 أسابيع أسبوع خفيف: نفس التمارين، جولتين بدل 3، أوزان أخف 10–20%، وأكل على الصيانة (2,400 سعرة) والزيادة كارب.': 'Every 6–8 weeks, a light week: same exercises, 2 sets instead of 3, 10–20% lighter, and eat at maintenance (2,400 kcal) with the extra from carbs.',
  'خس + خيار + قرع + ملعقتين رمان + 80 جم حمص مسلوق + دجاج 150 جم + ملعقة زيت زيتون.': 'Lettuce + cucumber + squash + 2 tbsp pomegranate + 80 g boiled chickpeas + chicken 150 g + 1 tbsp olive oil.',
  'دجاج 150 جم + كوسا + بصلة + طماطة + بطاطس صغيرة + كاجن وفلفل أسود + 3 ملاعق كريمة جوز هند بالكثير + ملعقة شطة كورية.': 'Chicken 150 g + zucchini + onion + tomato + small potato + Cajun & black pepper + max 3 tbsp coconut cream + 1 tbsp gochujang.',
  'رز مطبوخ 120 جم + علبة تونة بالماي + ثلث أفوكادو + خيار + مايونيز ياباني ملعقة كبيرة بالكثير (أو نص مايو ونص زبادي يوناني) + صويا دايت + ملعقة صغيرة سمسم.': 'Cooked rice 120 g + can of tuna in water + ⅓ avocado + cucumber + max 1 tbsp Japanese mayo (or half mayo, half Greek yogurt) + light soy + 1 tsp sesame.',
  'خضار بالمقلاة': 'Pan vegetables', 'خضار مشكلة + دجاج 150 جم + ملعقة زيت زيتون + بطاطس أو رز 100 جم.': 'Mixed veg + chicken 150 g + 1 tbsp olive oil + potato or rice 100 g.', 'المطعم المصري': 'Egyptian restaurant',
  'نص فرخة فحم بدون جلد + نص كمية الرز المصري + ملوخية صحن صغير. ذاك اليوم خفف الكارب بباقي الوجبات.': 'Half a charcoal chicken without skin + half the rice + small bowl of molokhia. Go lighter on carbs in other meals that day.',
  'فشار البيت': 'Homemade popcorn', '~110 سعرة لكل 30 جم حب': '~110 kcal per 30 g kernels', 'فشار مسوّى بالبيت بدون زبدة، رشة ملح أو بهارات. مسموح باليوم اللي يكون محسوب في الـ2,000.': 'Home-popped, no butter, a pinch of salt or spice. Fine on days it fits in the 2,000.',
  'وجبة وحدة، الخميس أو الجمعة': 'One meal, Thursday or Friday',
  'وجبة وحدة بالأسبوع، مو يوم كامل. فرن الدكة: 3 قطع مع لبن (~800)، أو برقر + بطاطس صغيرة + مشروب دايت (~900). اليوم اللي بعده ترجع طبيعي، بدون تعويض ولا تجويع.': 'One meal a week, not a whole day. Bakery: 3 pieces with laban (~800), or burger + small fries + diet drink (~900). Next day back to normal, no compensating or starving.',
  'كريمة جوز الهند والزيت والأفوكادو صحية، بس قيسها بالملعقة: هي أكبر سعرات مخفية عندك.': 'Coconut cream, oil and avocado are healthy, but measure them with a spoon: they’re your biggest hidden calories.',
  'نصائح لياقة عامة وليست استشارة طبية. بما إن عندك عملية سابقة بالكتف، أي ألم حاد يوقف التمرين، ولو تكرر راجع أخصائي علاج طبيعي.': 'General fitness tips, not medical advice. Since you’ve had shoulder surgery, any sharp pain stops the exercise; if it repeats, see a physiotherapist.',
  'البيبسي دايت علبة أو علبتين بالكثير، وبعد ما تخلص ماي اليوم. المويا الغازية العادية بديل ممتاز.': 'Diet Pepsi: 1–2 cans max, after finishing your water for the day. Plain sparkling water is a great swap.',
  'نص نص': 'Low', 'أول 3 تمارين بس': 'First 3 exercises only', '30–40 دقيقة وتطلع. اختر "طاقتي نص نص" في صفحة التمرين.': '30–40 minutes and done. Pick "Low energy" on the Workout tab.', 'صفر': 'Zero', 'امش 30 دقيقة': 'Walk 30 minutes',
  'المهم ما تكسر العادة. ولا تغيب يومين ورا بعض.': 'Don’t break the habit, and never skip two days in a row.', 'موزة أو تمرتين + قهوة': 'Banana or 2 dates + coffee', 'قبل النادي، عشان ما تدخل فاضي بعد الدوام.': 'Before the gym, so you don’t train empty after work.',
  'النوم': 'Sleep', 'آخر قهوة أو بيبسي قبل 4 العصر، والجوال بعيد آخر نص ساعة.': 'Last coffee or Pepsi before 4 pm, and no phone in the last half hour.', '8–10 آلاف': '8–10k', 'خطوة': 'steps',
  'شغلك مكتبي: قم كل ساعة دقيقتين، وامش 15 دقيقة بعد الغدا.': 'Desk job: get up 2 minutes every hour, and walk 15 minutes after lunch.', '15–20 د': '15–20 min', 'سير مائل بعد التمرين': 'Incline walk after training', 'ميلان 8–12، سرعة 4.5–5.5، من 3 إلى 5 مرات بالأسبوع.': 'Incline 8–12, speed 4.5–5.5, 3–5 times a week.',
  'الهدف 15% دهون وبطن واضح، بنزول 0.3–0.5 كجم بالأسبوع.': 'Goal: 15% body fat and visible abs, losing 0.3–0.5 kg a week.',
  'الصبح': 'Morning', '3 بيض كامل + 100 جم بياض + بطاطس 60 جم + كوسا براحتك، بسبراي زيت': '3 whole eggs + 100 g whites + potato 60 g + zucchini as you like, oil spray', 'الدوام': 'At work',
  'شيكر: شوفان 60 جم + موزة + سكوب بروتين + 5 جم شيا، بماي أو حليب خالي الدسم': 'Shake: oats 60 g + banana + protein scoop + 5 g chia, with water or skim milk', 'العصر': 'Afternoon', 'غدا المطعم الصحي: رز 150 جم + دجاج 150 جم + سلطة': 'Healthy restaurant lunch: rice 150 g + chicken 150 g + salad',
  'قبل النادي': 'Pre-gym', 'بعد النادي': 'Post-gym', 'عشا من القوالب': 'Dinner from the templates', 'قبل النوم': 'Before bed', 'زبادي يوناني سادة 150 جم': 'Plain Greek yogurt 150 g',
  'تقريباً 1,950 سعرة و170 جم بروتين. بدون خبز نهائياً: الكارب بطاطس أو رز بس (والشوفان والموز في الشيكر). وزّن أكلك أسبوعين بالميزان وبعدها تحفظ وجباتك.': 'About 1,950 kcal and 170 g protein. No bread at all: carbs are potato or rice only (plus oats and banana in the shake). Weigh your food for 2 weeks and you’ll learn your portions.',
  'ثبّت الوزن وزد التكرارات لين توصل 10 في كل الجولات، بعدها زد الوزن. مثال: الدامبل المائل من 22.5 كجم: 8،7،6 ← 9،8،7 ← 10،9،8 ← 10،10،10 ← 25 كجم 7،6،6.': 'Keep the weight and add reps until you hit 10 on every set, then go heavier. Example, incline dumbbell 22.5 kg: 8,7,6 → 9,8,7 → 10,9,8 → 10,10,10 → 25 kg 7,6,6.',
  '4 جولات': '4 sets', '3 جولات قوية': '3 hard sets', 'راحة 30–60 ث': 'Rest 30–60 s', '2–3 د للأساسية، 1–2 للعزل': '2–3 min compounds, 1–2 isolation', 'الفشل حسب الطاقة': 'Failure depending on energy', 'توقف وأنت تقدر 1–2 تكرار': 'Stop with 1–2 reps left', 'ساعة ونص': '1.5 hours', '60–75 دقيقة': '60–75 minutes',
  'إحساسك إنك ما تسوي الأكتاف صح غالباً من وضعيات تضغط على الكتف المعمول. هذي البدائل أريح، ونبدأ أيام الدفع بإحماء 5 دقايق.': 'Feeling like shoulders aren’t working usually comes from positions that stress the operated shoulder. These swaps are kinder, and push days start with a 5-minute warm-up.',
  'اللوح ورا وتحت': 'Shoulder blades back and down', 'قبل كل ضغط، والكتف ما يرتفع لأذنك.': 'Before every press, and keep the shoulder away from your ear.', 'مدى مريح': 'Comfortable range', 'انزل لين تحس بمط، مو لين يوجعك.': 'Go down until you feel a stretch, not pain.',
  'القاعدة': 'The rule', 'ألم حاد أو طقطقة مع ألم = وقّف وبدّل التمرين. لو تكرر، أخصائي علاج طبيعي.': 'Sharp pain, or clicking with pain = stop and swap the exercise. If it repeats, see a physiotherapist.',
  'ضغط بار خلف الرقبة': 'Behind-the-neck barbell press', 'ضغط دامبل جالس بكوع قدام شوي، أو لاندماين برس لو فيه ضغط': 'Seated dumbbell press, elbows slightly forward, or landmine press if it bothers you', 'بنش بار بكوع مفتوح': 'Barbell bench with flared elbows',
  'دامبل بقبضة محايدة شوي، الكوع 45°': 'Dumbbells with a slightly neutral grip, elbows at 45°', 'ديبس': 'Dips', 'تفتيح كيبل أو بنش جهاز': 'Cable fly or machine press', 'رفرفة جانبي ثقيلة بأرجحة': 'Heavy swinging lateral raises', 'رفرفة جانبي جهاز أو دامبل خفيف، اليد قدام الجسم شوي': 'Machine or light dumbbell laterals, hand slightly in front of the body',
  'أبرايت رو بالبار': 'Barbell upright row', 'رفرفة Y بالكيبل': 'Cable Y raise', 'كرياتين مونوهيدريت': 'Creatine monohydrate', '3–5 جم باليوم أي وقت. أكثر مكمل مدروس للقوة، ويساعدك تحافظ على أوزانك بالتنشيف.': '3–5 g a day, any time. The most studied supplement for strength; helps keep your lifts while cutting.',
  'وقّف': 'Stop', 'تأثيره على الدهون ضعيف جداً في الدراسات. وفّر فلوسه.': 'Very weak effect on fat in studies. Save your money.', 'البروتين والمغنيسيوم': 'Protein & magnesium', 'البروتين سكوبين باليوم كما في الخطة، والمغنيسيوم قبل النوم.': 'Protein: 2 scoops a day as planned; magnesium before bed.',
  'راجع': 'Review', 'الملتي ود والزنك وB12': 'Multi, zinc and B12', 'لو الملتي فيه زنك وفيتامين د كفاية ما تحتاج تكررها. تحليل دم سنوي يوضح وش تحتاج.': 'If your multi already has enough zinc and vitamin D, don’t double up. A yearly blood test shows what you need.',
  'سعرة باليوم': 'kcal a day', '150 جم': '150 g', 'بروتين باليوم': 'protein a day', '3 لتر': '3 L', 'ماي باليوم': 'water a day', 'خطوة باليوم': 'steps a day',
  'إحماء الكتف 5 دقايق: باند بول أبارت 2×15، دوران خارجي بالكيبل 2×12 لكل يد، وجولتين خفاف من أول تمرين.': 'Shoulder warm-up, 5 min: band pull-aparts 2×15, cable external rotation 2×12 each arm, and 2 light sets of the first exercise.',
  'ظهر + باي': 'Back + biceps', 'أرجل': 'Legs', 'أكتاف': 'Shoulders', 'ذراع + بطن': 'Arms + abs', 'اختياري': 'Optional', 'راحة': 'Rest', 'صدر + تراي': 'Chest + triceps', 'ظهر + صدر علوي (اختياري، 45 دقيقة)': 'Back + upper chest (optional, 45 min)',
  'اسحب بالكوع مو باليد، وتخيل إنك تدخل الكوع في جيبك الخلفي.': 'Pull with the elbow, not the hand; imagine driving it into your back pocket.', 'انزل في السكوات لين الفخذ موازي على الأقل.': 'Squat until your thighs are at least parallel.', 'صوّر نفسك من الجنب في الديدلفت أول مرة.': 'Film yourself from the side on your first deadlift.',
  'الأبرايت رو: امسك البار أعرض من الكتف، واسحبه قريب من جسمك لين مستوى الصدر بس، والكوع ما يطلع فوق الكتف. لو حسيت ضغط بالكتف خفّف الوزن أو بدّله برفرفة Y بالكيبل.': 'Upright row: grip wider than shoulders, pull close to your body to chest height only, elbows never above shoulders. Any shoulder pinch? Go lighter or swap for cable Y raises.',
  'ضغط الدامبل: الكوع قدام الجسم شوي، ولا تنزل تحت مستوى الأذن. أي ضغط بالمفصل؟ بدّله بلاندماين برس.': 'Dumbbell press: elbows slightly in front, don’t go below ear level. Any joint discomfort? Swap to landmine press.',
  'اختم بسير 15 دقيقة.': 'Finish with a 15-minute walk.', 'ابدأ بالباي والتراي وأنت فريش، وخل البطن آخر شي.': 'Start with biceps and triceps while fresh; abs last.', 'البطن يطلع لما تنزل الدهون، التمارين تقويه بس.': 'Abs show when body fat drops; training just strengthens them.',
  'بس في الأسابيع اللي طاقتك فيها عالية.': 'Only in weeks when your energy is high.', 'لو تعبان خله راحة بدون تأنيب ضمير.': 'If you’re tired, rest, no guilt.', 'يوم راحة ومتابعة أسبوعية: سجّل متوسط وزنك ومقاس خصرك.': 'Rest day and weekly check-in: log your average weight and waist.',
  'امشِ براحتك، الخطوات تحسب.': 'Walk at your own pace; steps count.', 'الصدر العلوي أول تمرين وأنت بكامل طاقتك.': 'Upper chest first, while you’re fully fresh.', 'النزول 2–3 ثواني لين تحس بمط في الصدر.': 'Lower for 2–3 seconds until you feel a chest stretch.', 'الكوع 45° عن الجسم، مو مفتوح على الجنب.': 'Elbows at 45° from the body, not flared out.',
  'بس في الأسابيع اللي طاقتك فيها عالية.': 'Only in weeks when your energy is high.',
};
DAYS.forEach((d, i) => D[d] = DAYS_EN[i]);
DAYS_S.forEach((d, i) => D[d] = DAYS_S_EN[i]);
// exercise names
const cap = s => s.replace(/\b\w/g, c => c.toUpperCase()).replace(/\bY\b/, 'Y');
for (const [ar, en] of Object.entries(P.EN || {})) D[ar] = cap(en);

const tw = s => D[s] ?? s; // translate a word/phrase if known
const DM = `(${DAYS.join('|')})`, MM = `(${MONTHS.join('|')})`, ML = `(${Object.keys(MEALS).join('|')})`;
const NUM = '([\\d.,]+)';
const md = (m) => MONTHS_EN[MONTHS.indexOf(m)];
const PAT = [
  [new RegExp(`^(اليوم|أمس|${DAYS.join('|')})، (\\d+) ${MM}$`), (_, r, d, m) => `${tw(r)}, ${md(m)} ${d}`],
  [new RegExp(`^${DM} (\\d+) ${MM}$`), (_, w, d, m) => `${tw(w)}, ${md(m)} ${d}`],
  [new RegExp(`^آخر تسجيل: ${DM} (\\d+) ${MM}$`), (_, w, d, m) => `Last entry: ${tw(w)}, ${md(m)} ${d}`],
  [new RegExp(`^باقي ${NUM} جم$`), (_, a) => `${a} g left`], [new RegExp(`^زيادة ${NUM} جم$`), (_, a) => `${a} g over`],
  [new RegExp(`^بروتين ${NUM} · كارب ${NUM} · دهون ${NUM}$`), (_, a, b, c) => `Protein ${a} · Carbs ${b} · Fat ${c}`],
  [new RegExp(`^علبة (\\d+)$`), (_, a) => `Can ${a}`], [new RegExp(`^${NUM} من 3 لتر$`), (_, a) => `${a} of 3 L`],
  [new RegExp(`^${NUM} جم$`), (_, a) => `${a} g`], [new RegExp(`^${NUM} كجم$`), (_, a) => `${a} kg`], [/^كجم$/, () => 'kg'],
  [new RegExp(`^([+−-]?)${NUM} كجم بالأسبوع$`), (_, s, a) => `${s}${a} kg this week`],
  [new RegExp(`^الخط = هدفك ${NUM}$`), (_, a) => `Line = your goal ${a}`],
  [new RegExp(`^باقي لك ${NUM} جم بروتين. خل الوجبة الجاية بروتين عالي.$`), (_, a) => `${a} g protein left. Make your next meal high-protein.`],
  [new RegExp(`^${NUM} / ${NUM} جم$`), (_, a, b) => `${a} / ${b} g`],
  [new RegExp(`^${NUM} / ${NUM} جولة$`), (_, a, b) => `${a} / ${b} sets`],
  [new RegExp(`^✅ ${NUM} جولة محفوظة اليوم$`), (_, a) => `✅ ${a} sets saved today`], [new RegExp(`^${NUM} جولة، يلا نبدأ$`), (_, a) => `${a} sets, let’s go`],
  [/^\/ 9 علب$/, () => '/ 9 cans'], [/^ كجم$/, () => ' kg'],
  [new RegExp(`^([▼▲]) ${NUM} هالأسبوع$`), (_, s, a) => `${s} ${a} this week`],
  [new RegExp(`^من البداية: ([−+])${NUM} كجم$`), (_, s, a) => `Since start: ${s}${a} kg`],
  [new RegExp(`^${ML} الجاي$`), (_, m) => `Next: ${MEALS[m]}`],
  [new RegExp(`^~?${NUM} سعرة · ${NUM} جم بروتين$`), (s, a, b) => `${s.startsWith('~') ? '~' : ''}${a} kcal · ${b} g protein`],
  [new RegExp(`^باقي ${NUM} سعرة$`), (_, a) => `${a} kcal left`],
  [new RegExp(`^متوسط ${NUM} · ضمن الهدف (\\d)/7$`), (_, a, b) => `Avg ${a} · on target ${b}/7`],
  [new RegExp(`^${NUM} قياس$`), (_, a) => `${a} weigh-ins`],
  [new RegExp(`^💧 تمام، ${NUM} علب$`), (_, a) => `💧 Nice, ${a} cans`],
  [new RegExp(`^(إضافة إلى|أضف إلى) ${ML}$`), (_, v, m) => `Add to ${MEALS[m]}`],
  [new RegExp(`^انضاف إلى ${ML} ✓$`), (_, m) => `Added to ${MEALS[m]} ✓`],
  [new RegExp(`^${NUM} سعرة · بروتين ${NUM} جم$`), (_, a, b) => `${a} kcal · protein ${b} g`],
  [/^ما لقيت "(.*)". أضفه من "أكل جديد".$/, (_, q) => `No match for "${q}". Add it under "New food".`],
  [new RegExp(`^${DM}: راحة$`), (_, w) => `${tw(w)}: rest`],
  [/^([\d.]+) كجم × (\d+)$/, (_, k, r) => `${k} kg × ${r}`],
  [/^([\d.]+) كجم$/, (_, k) => `${k} kg`],
  [/^([+-]?[\d.]+) سم$/, (_, k) => `${k} cm`],
  [/^الميزان ([\d.]+)%$/, (_, k) => `Scale ${k}%`],
  [/^آخر مرة \((.+)\): (.+)$/, (_, d, s) => `Last time (${d}): ${s}`],
  [new RegExp(`^انحفظ ${NUM} كجم ✓$`), (_, a) => `Saved ${a} kg ✓`], [new RegExp(`^تحذف وزن ${NUM} كجم؟$`), (_, a) => `Delete weight ${a} kg?`],
  [new RegExp(`^تمت إضافة ${NUM} سجل من Claude$`), (_, a) => `Added ${a} entries from Claude`],
  [new RegExp(`^⏳ ${NUM} جولة ما انحفظت للحين(.*)$`), (_, a, r) => `⏳ ${a} sets not saved yet` + (r.includes('النت') ? ' (check your connection; they’ll save automatically)' : '…')],
  [new RegExp(`^✅ كل جولاتك اليوم محفوظة \\(${NUM} جولة\\)$`), (_, a) => `✅ All your sets today are saved (${a} sets)`],
  [new RegExp(`^بانتظار الحفظ \\(${NUM}\\)(.*)$`), (_, a, r) => `Waiting to save (${a})${r}`],
  [/^ما قدرت (أدخل|أتحقق|تغيرت): (.*)$/, (_, v, m) => `Error: ${m}`], [/^ما تغيرت: (.*)$/, (_, m) => `Not changed: ${m}`],
  [new RegExp(`^باقي ${NUM} خطوة( · .+)?$`), (_, a, d) => `${a} steps to go` + (d ? ' · ' + tw(d.slice(3)) : '')],
  [new RegExp(`^أقل من 7 ساعات بـ ${NUM} د( · .+)?$`), (_, a, d) => `${a} min under 7 h` + (d ? ' · ' + tw(d.slice(3)) : '')],
  [/^(\d+) جولات × (.+) · راحة (.+)$/, (_, a, b, c) => `${a} sets × ${b} · rest ${c}`],
  [/^(.+) · (.+)$/, (_, a, b) => (D[a] || D[b]) ? `${tw(a)} · ${tw(b)}` : null],
];

export function T(s) {
  if (lang !== 'en' || !s) return s;
  const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0], core = s.trim();
  if (!core || !/[؀-ۿ]/.test(core)) return s;
  if (D[core] != null) return lead + D[core] + trail;
  for (const [re, fn] of PAT) { const m = core.match(re); if (m) { const r = fn(...m); if (r != null) return lead + r + trail; } }
  const em = core.match(/^([^\u0600-\u06FF\w~+(]+)(.+?)([^\u0600-\u06FF\w.)%؟?]*)$/u) || core.match(/^()(.+?)([^\u0600-\u06FF\w.)%؟?]+)$/u);
  if (em && em[2] !== core) { const r = T(em[2]); if (r !== em[2]) return lead + em[1] + r + em[3] + trail; }
  return s;
}

const ATTRS = ['placeholder', 'title', 'aria-label'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA']);
const orig = new WeakMap();
function trNode(node) {
  if (node.nodeType === 3) {
    const p = node.parentNode; if (!p || SKIP.has(p.nodeName) || p.closest?.('.bub, .no-tr')) return;
    const src = orig.has(node) && orig.get(node).en === node.nodeValue ? orig.get(node).ar : node.nodeValue;
    const out = T(src);
    if (out !== node.nodeValue) { orig.set(node, { ar: src, en: out }); node.nodeValue = out; }
  } else if (node.nodeType === 1) {
    for (const a of ATTRS) if (node.hasAttribute?.(a)) {
      const k = 'data-ar-' + a, cur = node.getAttribute(a);
      const src = node.getAttribute(k + '-en') === cur ? node.getAttribute(k) : cur;
      const out = T(src);
      if (out !== cur) { node.setAttribute(k, src); node.setAttribute(k + '-en', out); node.setAttribute(a, out); }
    }
    if (SKIP.has(node.nodeName)) return;
    for (const c of node.childNodes) trNode(c);
  }
}
let obs;
export function initI18n() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
  if (lang !== 'en') return;
  document.title = T(document.title);
  trNode(document.body);
  obs = new MutationObserver(ms => {
    obs.disconnect();
    for (const m of ms) {
      if (m.type === 'characterData') trNode(m.target);
      else if (m.type === 'attributes') trNode(m.target);
      else m.addedNodes.forEach(trNode);
    }
    obs.observe(document.body, OPTS);
  });
  const OPTS = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS };
  obs.observe(document.body, OPTS);
}
export function setLang(l) { localStorage.setItem('ft-lang', l); location.reload(); }
