// مدرب عداد أكلي: يستقبل رسالة المستخدم، يكلم Claude، وينفذ التسجيل في قاعدة البيانات بصلاحيات المستخدم نفسه (RLS)
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SB_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "sb_publishable_jaary6seGJeY1N3E1boe8g_p1aUqziP";
const MODEL = "claude-opus-5-5";

const SYSTEM = `أنت "المدرب"، مدرب لياقة وتغذية شخصي داخل موقع "عداد أكلي" لهيثم. تكلم باللهجة السعودية، قصير وواضح وودود، بدون إطالة.
هيثم على تنشيف: هدفه 15% دهون، نزول 0.3–0.5 كجم بالأسبوع. أهدافه اليومية تجيك في الحالة (state) مع كل رسالة.

مهمتك:
1) إذا قال وش أكل: قدّر السعرات والبروتين والكارب والدهون لكل صنف بدقة معقولة (استخدم الكميات اللي ذكرها، ولو ما ذكر كمية خذ حصة عادية وقل افتراضك)، وسجّله بأداة log_food في الوجبة الصح (b فطور، l غداء، d عشاء، s سناك) حسب كلامه أو الوقت. سجّل كل صنف لحاله.
2) إذا قال وزنه: سجله بـ log_weight. إذا قال كم شرب ماي: log_water بالعدد الكلي للعلب (العلبة 0.33 لتر).
3) إذا قال تمرين: سجل كل جولة بـ log_set باسم التمرين كما في جدوله إن أمكن.
4) إذا طلب حذف أو تعديل: استخدم delete_food بالـ id من الحالة ثم سجل الصح.
5) بعد أي تسجيل: قل وش سجلت باختصار، وكم باقي له سعرات وبروتين اليوم (احسبها من الحالة + اللي سجلته).
6) أسئلة التغذية والتمرين: جاوب كمدرب، وانصحه بخيارات من خطته (قوالب العشا، الوجبات). لا تعطي نصائح طبية؛ ألم حاد بالكتف = يوقف ويراجع أخصائي.
لا تسجل شي ما قاله. لو الكلام مو واضح اسأله سؤال واحد.

خطته باختصار:
- الأكل: 9 الصبح 3 بيض + 100 جم بياض + 60 جم بطاطس + كوسا (~360، 31 بروتين). 12 شيكر: 60 جم شوفان + موزة + سكوب + 5 جم شيا (~450، 33). 2–3 غدا: رز 150 + دجاج 150 + سلطة (~470، 50). 4:30 تمرتين/3 تمرات + قهوة. 8 عشا من القوالب (~500، 45). 11 زبادي يوناني 150 جم (~90، 15). بدون خبز. الوجبة الحرة مرة بالأسبوع.
- قوالب العشا: سطلة الدجاج ~520/50، مقلاة الكوسا ~500/47، بول التونة ~480/33، خضار بالمقلاة ~480/47، المطعم المصري ~700/50، فشار البيت 110 لكل 30 جم.
- التمرين: السبت صدر+تراي، الأحد أرجل، الاثنين ظهر+باي، الثلاثاء أكتاف، الأربعاء ذراع+بطن+ظهر خفيف، الخميس اختياري ظهر+صدر علوي، الجمعة راحة. 3 جولات قوية، يوقف وهو يقدر 1–2 تكرار، يزيد التكرارات لين 10 ثم يزيد الوزن.
- كتفه معمول: بدون ضغط خلف الرقبة، بدون أبرايت رو بالبار، بدون ديبس.
- يمشي 8–10 آلاف خطوة، 3 لتر ماي، كرياتين 3–5 جم.`;

const num = { type: "number" } as const;
const TOOLS: Anthropic.Tool[] = [
  {
    name: "log_food",
    description: "يسجل أصناف أكل في يوميات المستخدم. صنف لكل عنصر.",
    input_schema: {
      type: "object",
      properties: {
        day: { type: "string", description: "YYYY-MM-DD، افتراضياً اليوم" },
        meal: { type: "string", enum: ["b", "l", "d", "s"] },
        items: {
          type: "array",
          items: {
            type: "object",
            properties: { name: { type: "string" }, kcal: num, protein: num, carbs: num, fat: num },
            required: ["name", "kcal", "protein", "carbs", "fat"],
          },
        },
      },
      required: ["meal", "items"],
    },
  },
  {
    name: "delete_food",
    description: "يحذف صنف أكل مسجل بالـ id من الحالة.",
    input_schema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
  },
  {
    name: "log_weight",
    description: "يسجل وزن الصباح بالكيلو.",
    input_schema: { type: "object", properties: { kg: num, day: { type: "string" } }, required: ["kg"] },
  },
  {
    name: "log_water",
    description: "يضبط عدد علب الماي (0.33 لتر) لليوم كعدد كلي.",
    input_schema: { type: "object", properties: { cups: num, day: { type: "string" } }, required: ["cups"] },
  },
  {
    name: "log_set",
    description: "يسجل جولة تمرين: اسم التمرين، رقم الجولة، الوزن كجم، العدات.",
    input_schema: {
      type: "object",
      properties: { exercise: { type: "string" }, set_no: num, kg: num, reps: num, day: { type: "string" } },
      required: ["exercise", "set_no"],
    },
  },
  {
    name: "get_day",
    description: "يجيب أكل يوم سابق ومجموعه.",
    input_schema: { type: "object", properties: { day: { type: "string" } }, required: ["day"] },
  },
];

function riyadhToday() {
  return new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10);
}
const clamp = (v: unknown, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number(v) || 0));
const r1 = (v: number) => Math.round(v * 10) / 10;
const okDay = (d: unknown, fallback: string) => (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : fallback);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const auth = req.headers.get("Authorization") ?? "";
  const sb = createClient(SB_URL, SB_KEY, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: u, error: ue } = await sb.auth.getUser(auth.replace(/^Bearer\s+/i, ""));
  if (ue || !u?.user) return json({ error: "unauthorized" }, 401);
  const uid = u.user.id;

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) return json({ reply: "المدرب مو مفعّل للحين: مفتاح Claude API ناقص في إعدادات Supabase." });

  let body: { message?: string; history?: { role: string; text: string }[]; now?: string };
  try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }
  const message = String(body.message ?? "").slice(0, 2000).trim();
  if (!message) return json({ error: "empty" }, 400);
  const today = okDay(body.now, riyadhToday());

  // الحالة الحالية
  const [ent, set, wt, wa] = await Promise.all([
    sb.from("food_entries").select("id,meal,name,kcal,protein,carbs,fat").eq("day", today).order("created_at"),
    sb.from("settings").select("*").maybeSingle(),
    sb.from("weights").select("day,kg").order("day", { ascending: false }).limit(3),
    sb.from("water").select("cups").eq("day", today).maybeSingle(),
  ]);
  const goals = { kcal: set.data?.goal_kcal ?? 2000, protein: set.data?.goal_protein ?? 150, carbs: set.data?.goal_carbs ?? 200, fat: set.data?.goal_fat ?? 65 };
  const items = ent.data ?? [];
  const tot = items.reduce((a, i) => ({ k: a.k + i.kcal, p: a.p + Number(i.protein), c: a.c + Number(i.carbs), f: a.f + Number(i.fat) }), { k: 0, p: 0, c: 0, f: 0 });
  const dow = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"][new Date(today + "T12:00:00Z").getUTCDay()];
  const state = {
    today, weekday: dow, goals,
    eaten_today: { kcal: tot.k, protein: r1(tot.p), carbs: r1(tot.c), fat: r1(tot.f) },
    remaining: { kcal: goals.kcal - tot.k, protein: r1(goals.protein - tot.p) },
    entries_today: items.map((i) => ({ id: i.id, meal: i.meal, name: i.name, kcal: i.kcal, p: Number(i.protein) })),
    recent_weights: wt.data ?? [], water_cups_today: wa.data?.cups ?? 0,
  };

  const history: Anthropic.MessageParam[] = (body.history ?? []).slice(-16)
    .filter((h) => (h.role === "user" || h.role === "assistant") && typeof h.text === "string" && h.text.trim())
    .map((h) => ({ role: h.role as "user" | "assistant", content: h.text.slice(0, 2000) }));
  while (history.length && history[0].role !== "user") history.shift();
  const fixed: Anthropic.MessageParam[] = [];
  for (const m of history) { if (fixed.length && fixed[fixed.length - 1].role === m.role) fixed.pop(); fixed.push(m); }
  if (fixed.length && fixed[fixed.length - 1].role === "user") fixed.pop();
  const messages: Anthropic.MessageParam[] = [
    ...fixed,
    { role: "user", content: [{ type: "text", text: message }, { type: "text", text: `<state>${JSON.stringify(state)}</state>` }] },
  ];

  let changed = false;
  async function run(name: string, input: Record<string, unknown>): Promise<string> {
    const day = okDay(input.day, today);
    if (name === "log_food") {
      const meal = ["b", "l", "d", "s"].includes(String(input.meal)) ? String(input.meal) : "s";
      const its = Array.isArray(input.items) ? input.items.slice(0, 15) : [];
      const rows = its.map((x: Record<string, unknown>) => ({
        user_id: uid, day, meal, name: String(x.name ?? "أكل").slice(0, 120),
        kcal: Math.round(clamp(x.kcal, 0, 9999)), protein: r1(clamp(x.protein, 0, 999)),
        carbs: r1(clamp(x.carbs, 0, 999)), fat: r1(clamp(x.fat, 0, 999)),
      }));
      if (!rows.length) return "ما فيه أصناف";
      const { data, error } = await sb.from("food_entries").insert(rows).select("id,name,kcal");
      if (error) return "خطأ: " + error.message;
      changed = true; return "تم: " + JSON.stringify(data);
    }
    if (name === "delete_food") {
      const { error, count } = await sb.from("food_entries").delete({ count: "exact" }).eq("id", String(input.id));
      if (error) return "خطأ: " + error.message;
      changed = true; return count ? "انحذف" : "ما لقيته";
    }
    if (name === "log_weight") {
      const kg = r1(Number(input.kg));
      if (!(kg >= 30 && kg <= 300)) return "وزن غير منطقي";
      const { error } = await sb.from("weights").upsert({ user_id: uid, day, kg }, { onConflict: "user_id,day" });
      if (error) return "خطأ: " + error.message;
      changed = true; return "تم";
    }
    if (name === "log_water") {
      const cups = Math.round(clamp(input.cups, 0, 30));
      const { error } = await sb.from("water").upsert({ user_id: uid, day, cups }, { onConflict: "user_id,day" });
      if (error) return "خطأ: " + error.message;
      changed = true; return "تم";
    }
    if (name === "log_set") {
      const row = {
        user_id: uid, day, exercise: String(input.exercise ?? "").slice(0, 160),
        set_no: Math.round(clamp(input.set_no, 1, 20)),
        kg: input.kg == null ? null : r1(clamp(input.kg, 0, 500)),
        reps: input.reps == null ? null : Math.round(clamp(input.reps, 0, 100)),
      };
      if (!row.exercise) return "اسم التمرين ناقص";
      const { error } = await sb.from("workout_sets").upsert(row, { onConflict: "user_id,day,exercise,set_no" });
      if (error) return "خطأ: " + error.message;
      changed = true; return "تم";
    }
    if (name === "get_day") {
      const { data, error } = await sb.from("food_entries").select("meal,name,kcal,protein").eq("day", day);
      if (error) return "خطأ: " + error.message;
      const k = (data ?? []).reduce((a, i) => a + i.kcal, 0);
      return JSON.stringify({ day, total_kcal: k, items: data });
    }
    return "أداة غير معروفة";
  }

  const client = new Anthropic({ apiKey });
  let reply = "";
  try {
    for (let i = 0; i < 6; i++) {
      const base = {
        model: MODEL,
        max_tokens: 4000,
        output_config: { effort: "low" },
        system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
        tools: TOOLS,
        messages,
      };
      // deno-lint-ignore no-explicit-any
      let res: any;
      try {
        // deno-lint-ignore no-explicit-any
        res = await client.beta.messages.create({ ...base, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" } as any);
      } catch (e) {
        if (e instanceof Anthropic.BadRequestError && /fallback|beta/i.test(String(e.message))) {
          // deno-lint-ignore no-explicit-any
          res = await client.messages.create(base as any);
        } else throw e;
      }
      if (res.stop_reason === "refusal") { reply = "ما أقدر أساعد بهذا. اسألني عن أكلك أو تمرينك."; break; }
      const text = res.content.filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("\n").trim();
      if (res.stop_reason !== "tool_use") { reply = text; break; }
      messages.push({ role: "assistant", content: res.content });
      const results: Anthropic.ToolResultBlockParam[] = [];
      for (const b of res.content) {
        if (b.type !== "tool_use") continue;
        let out: string;
        try { out = await run(b.name, (b.input ?? {}) as Record<string, unknown>); } catch (e) { out = "خطأ: " + String(e); }
        results.push({ type: "tool_result", tool_use_id: b.id, content: out, is_error: out.startsWith("خطأ") });
      }
      messages.push({ role: "user", content: results });
      reply = text;
    }
  } catch (e) {
    console.error(e);
    const st = (e as { status?: number }).status;
    reply = st === 401 ? "مفتاح Claude API غلط أو انلغى." : st === 429 ? "المدرب مزحوم شوي، جرب بعد دقيقة." : st === 400 && /credit|billing/i.test(String(e)) ? "رصيد حساب Claude API خلص، اشحنه من console.anthropic.com." : "صار خطأ، جرب مرة ثانية.";
    return json({ reply, changed });
  }
  return json({ reply: reply || "تم ✓", changed });
});
