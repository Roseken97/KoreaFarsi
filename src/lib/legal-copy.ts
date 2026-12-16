export type LegalSection = { title: string; body: string };
export type LegalDocument = { title: string; intro: string; sections: LegalSection[] };
export type LegalKind = "terms" | "refunds" | "privacy" | "ai-credit-policy";

const fa: Record<LegalKind, LegalDocument> = {
  terms: {
    title: "قوانین و شرایط خرید",
    intro: "این شرایط برای خرید از وب‌سایت و اپلیکیشن کوریافارسی است. حقوق قانونی مصرف‌کننده به قوت خود باقی است.",
    sections: [
      { title: "فروشنده و راه ارتباط", body: "کوریافارسی، ارائه‌دهندهٔ دوره‌ها و محتوای آموزش زبان کره‌ای به فارسی است. برای پیگیری خرید یا ثبت شکایت، از راه‌های درج‌شده در صفحهٔ تماس با ما استفاده کنید." },
      { title: "پیش از خرید", body: "شرح محصول، مدت و شیوهٔ دسترسی، محتوای همراه و نوع پشتیبانی را در صفحهٔ همان محصول بررسی کنید. فقط مواردی که در پیشنهاد خرید ذکر شده‌اند در سفارش لحاظ می‌شوند. پیش از پرداخت، قیمت نهایی به تومان و هزینه‌های قابل اعمال مانند ارسال باید مشخص باشند." },
      { title: "سفارش و پرداخت", body: "ثبت درخواست خرید، وضعیت در انتظار پرداخت و پرداخت تأییدشده یکسان نیستند. وضعیت سفارش را از حساب کاربری یا پشتیبانی پیگیری کنید. اگر برای خرید به درگاه هدایت شدید، اطلاعات بانکی را فقط در صفحهٔ درگاه وارد کنید." },
      { title: "تحویل و استفاده", body: "زمان و شیوهٔ تحویل کتاب چاپی بر اساس اطلاعات همان سفارش تعیین می‌شود. دسترسی به دوره یا فایل دیجیتال بر اساس شرایط همان محصول و از طریق حساب خریدار است. محتوا برای استفادهٔ شخصی است؛ بازنشر، فروش مجدد یا در اختیار گذاشتن فایل یا حساب به دیگران بدون اجازه مجاز نیست." },
      { title: "بسته‌های دستیار هوشمند", body: "در صورت عرضهٔ بسته، حجم اعتبار، قیمت و زمان انقضا در صفحهٔ همان بسته مشخص می‌شود. تعداد پاسخ‌ها تقریبی است؛ سؤال، پاسخ و متن مرجع می‌توانند در مصرف اعتبار اثر داشته باشند. خرید دوره شامل اعتبار چت نیست مگر اینکه در پیشنهاد خرید ذکر شده باشد." },
    ],
  },
  refunds: {
    title: "انصراف و بازگشت وجه",
    intro: "روش پیگیری انصراف از خرید، پرداخت ناموفق یا تکراری، عدم تحویل و مشکل دسترسی در کوریافارسی.",
    sections: [
      { title: "حق انصراف", body: "در خریدهای از راه دور که مشمول حق انصراف هستند، مصرف‌کننده دست‌کم هفت روز کاری فرصت دارد بدون ارائهٔ دلیل و جریمه انصراف دهد. مهلت برای کالا از تحویل و برای خدمات از انعقاد قرارداد آغاز می‌شود و در هر حال پیش از ارائهٔ اطلاعات الزامی شروع نمی‌شود. صرف فعال‌شدن دسترسی دیجیتال، به‌خودیِ خود حق انصراف را از بین نمی‌برد. استثنا فقط در حدود قانون و در صورت احراز شرایط آن اعمال می‌شود." },
      { title: "کتاب چاپی", body: "در انصراف عادی، هزینهٔ ارسالِ برگشت کالا بر عهدهٔ خریدار است. اگر کتاب آسیب‌دیده یا مغایر سفارش به دستتان رسیده، قبل از ارسال مجدد به پشتیبانی اطلاع دهید. مغایرت یا آسیب‌دیدگی جدا از انصراف عادی بررسی می‌شود." },
      { title: "دوره، کتاب دیجیتال و اعتبار چت", body: "اگر دوره، فایل یا بستهٔ خریداری‌شده در دسترس نیست یا مصرف اعتبارِ شما اشتباه ثبت شده، شناسهٔ سفارش و شرح مشکل را بفرستید تا بررسی شود. اگر نتوانیم کالا یا خدمت خریداری‌شده را ارائه کنیم، وجه طبق قانون بازگردانده می‌شود." },
      { title: "پرداخت ناموفق یا تکراری", body: "اگر مبلغ از حساب کم شده ولی سفارش تأیید نشده، قبل از پرداخت دوباره وضعیت سفارش را پیگیری کنید. مبلغِ اضافهٔ تأییدشده برای همان سفارش بازگردانده می‌شود. در انصراف قانونی، مبلغ دریافتی بدون جریمه در اسرع وقت مسترد می‌شود. اعتبار جایگزین وجه نمی‌شود، مگر با موافقت شما." },
      { title: "ثبت و پیگیری درخواست", body: "از صفحهٔ تماس با ما تیکت بزنید. اگر نمی‌توانید تیکت ثبت کنید، از ایمیل یا تلگرام پشتیبانی استفاده کنید. شناسهٔ سفارش، زمان تقریبی پرداخت و شمارهٔ پیگیری را در صورت دسترسی وارد کنید. شمارهٔ کامل کارت، رمز یا CVV2 ارسال نکنید." },
    ],
  },
  privacy: {
    title: "سیاست حریم خصوصی",
    intro: "چطور اطلاعات حساب، خرید، پشتیبانی و سؤال‌های دستیار هوشمند در کوریافارسی استفاده می‌شود.",
    sections: [
      { title: "اطلاعاتی که برای ارائهٔ خدمت استفاده می‌کنیم", body: "اطلاعات لازم برای حساب، سفارش، دسترسی به محتوای خریداری‌شده و پشتیبانی پردازش می‌شود. برای پیگیری پرداخت از شناسه و نتیجهٔ تراکنش استفاده می‌کنیم. برای ارسال کتاب چاپی، فقط اطلاعات لازم برای تحویل با شرکت ارسال به اشتراک گذاشته می‌شود." },
      { title: "شماره تماس و ایمیل", body: "شماره تماس و ایمیل شما فقط برای ارتباط ضروری دربارهٔ حساب، خرید، پشتیبانی یا دوره‌ای که در آن ثبت‌نام کرده‌اید استفاده می‌شود؛ مثلاً برای پیگیری مشکل دسترسی یا تغییر زمان کلاس. از این اطلاعات برای تبلیغات، بازاریابی یا ارسال پیشنهاد خرید استفاده نمی‌کنیم و آن‌ها را برای چنین اهدافی نمی‌فروشیم یا واگذار نمی‌کنیم." },
      { title: "محرمانگی و حفاظت", body: "اطلاعات شخصی را محرمانه نگه می‌داریم و دسترسی را به افراد و سرویس‌هایی محدود می‌کنیم که برای ارائهٔ خدمت، پشتیبانی یا انجام تکلیف قانونی به آن نیاز دارند. شمارهٔ کامل کارت، رمز یا CVV2 را با پشتیبانی به اشتراک نگذارید." },
      { title: "دستیار هوشمند", body: "برای تولید پاسخ، متن سؤال و بسته به نوع درخواست، بخش مرتبطی از گفت‌وگو ممکن است برای ارائه‌دهندهٔ سرویس هوش مصنوعی ارسال شود. اطلاعات بانکی، شمارهٔ ملی یا مدارک شخصی را در چت وارد نکنید. پاسخ ممکن است ناقص یا قدیمی باشد؛ برای تصمیم‌هایی مثل ویزا و بورسیه به منبع رسمی رجوع کنید." },
      { title: "دسترسی، اصلاح و حذف", body: "برای دسترسی، اصلاح یا درخواست حذف اطلاعات شخصی، از صفحهٔ تماس با ما درخواست ثبت کنید. درخواست‌ها با رعایت الزامات قانونی، از جمله نگهداری سوابقی که حفظشان الزامی است، بررسی می‌شوند." },
    ],
  },
  "ai-credit-policy": {
    title: "شرایط اعتبار دستیار هوشمند",
    intro: "این صفحه نحوهٔ استفاده از بسته‌های توکنی چت کوریافارسی را در صورت عرضه توضیح می‌دهد. این صفحه محل خرید یا اعلام فعال‌بودن بسته‌ها نیست.",
    sections: [
      { title: "بسته‌ها و قیمت", body: "بستهٔ توکنی اعتبار مصرف چت است و تعداد ثابتی سؤال یا پاسخ را تضمین نمی‌کند. اگر بسته‌ای قابل خرید باشد، مبلغ نهایی به تومان، حجم توکن، سرویس مشمول، مدت اعتبار و محدودیت‌های آن را پیش از پرداخت در صفحهٔ همان بسته می‌بینید. خرید دوره یا کتاب شامل اعتبار چت نیست مگر اینکه در پیشنهاد خرید نوشته شده باشد." },
      { title: "توکن چیست و چطور مصرف می‌شود؟", body: "توکن واحد شمارش بخش‌های متن است. مقدار مصرف می‌تواند شامل سؤال و پاسخ، بخش‌های مرتبط از پیام‌های قبلی و محتوای مرجعی باشد که برای پاسخ لازم است. بنابراین دو سؤال هم‌اندازه ممکن است مصرف یکسانی نداشته باشند. اگر تعداد تقریبی پاسخ را برای بسته‌ای نشان دهیم، آن عدد فقط برای مقایسه است." },
      { title: "مدت اعتبار و شارژ دوباره", body: "بسته‌های پولی چت برای ۳۰ روز از زمان فعال‌سازی پس از تأیید پرداخت در نظر گرفته شده‌اند. اگر فروش بسته فعال باشد، زمان انقضای آن باید پیش از خرید مشخص باشد. هر شارژ جداست و خرید جدید مهلت باقی‌ماندهٔ بستهٔ قبلی را تمدید نمی‌کند. پس از انقضا، مانده برای ارسال سؤال جدید قابل استفاده نیست. این بسته‌ها تمدید خودکار ندارند." },
      { title: "اتمام یا اختلاف اعتبار", body: "اگر مانده برای ادامه کافی نباشد، امکان استفاده با همان اعتبار محدود می‌شود. اگر بابت خطای سرویس، پاسخ‌ندادن دستیار یا ثبت دوبارهٔ یک درخواست از اعتبارتان کم شده، از پشتیبانی بخواهید مصرف را بررسی کند. زمان تقریبی درخواست و شناسهٔ خرید، در صورت دسترسی، به پیگیری کمک می‌کند." },
      { title: "انصراف و بازگشت وجه", body: "برای پرداخت تکراری، عدم فعال‌سازی بسته، یا انصراف، درخواستتان را از مسیر تیکت ثبت کنید. رسیدگی طبق صفحهٔ انصراف و بازگشت وجه و حقوق قانونی مصرف‌کننده انجام می‌شود؛ پایان مدت بسته به‌خودیِ خود مانع رسیدگی به خطای پرداخت یا عدم ارائهٔ خدمت نیست." },
      { title: "حریم خصوصی و دقت پاسخ", body: "برای تولید پاسخ، متن سؤال و بخش مرتبطی از گفت‌وگو ممکن است به سرویس‌دهندهٔ هوش مصنوعی ارسال شود. اطلاعات بانکی، رمز یا مدارک شخصی را در چت وارد نکنید. پاسخ هوش مصنوعی ممکن است ناقص یا اشتباه باشد؛ برای تصمیم مهم به منبع رسمی مراجعه کنید. جزئیات پردازش داده‌ها در صفحهٔ حریم خصوصی آمده است." },
    ],
  },
};

const en: Record<LegalKind, LegalDocument> = {
  terms: {
    title: "Terms and purchase conditions",
    intro: "These terms apply to KoreaFarsi website and app purchases. Your statutory consumer rights still apply.",
    sections: [
      { title: "Seller and contact", body: "KoreaFarsi provides Persian-language Korean courses and learning materials. Use the Contact page for order enquiries or complaints." },
      { title: "Before you order", body: "Check the product description, access period, delivery method, included materials, and support on its listing. Only what the offer lists is included. The total price in tomans and applicable charges, such as shipping, should be stated before payment." },
      { title: "Order and payment", body: "A purchase request, a pending payment, and a confirmed payment are different. Check order status through your account or support. If a payment gateway is used, enter bank details only on the gateway page." },
      { title: "Delivery and use", body: "Print delivery follows the order details. Digital content is available to the purchasing account under the product's access terms. It is for personal use; do not redistribute, resell, or share files or accounts without permission." },
      { title: "AI assistant credit", body: "When offered, credit packs show their size, price and expiry date. Response counts are estimates; question, answer and reference-text lengths, and the model used, can affect credit usage. Course purchases do not include chat credit unless the offer says so." },
    ],
  },
  refunds: {
    title: "Cancellation and refunds",
    intro: "How to request cancellation, report a payment issue or track a missing order.",
    sections: [
      { title: "Right of withdrawal", body: "Where the statutory right applies to a distance purchase, you have at least seven working days to cancel without giving a reason or paying a penalty. The period starts on delivery of goods or formation of the service contract, but not before the required disclosures have been provided. Digital activation alone does not waive this right. Exceptions apply only where their legal conditions are met." },
      { title: "Printed books", body: "For an ordinary withdrawal, the buyer pays return postage. If the book arrives damaged or does not match the order, contact support before sending it back. Damage and incorrect delivery are handled separately from ordinary withdrawal." },
      { title: "Courses, e-books and chat credit", body: "If you cannot access a purchase or believe credit was deducted incorrectly, send your order reference and a brief description. If we cannot deliver the purchased product or service, we will refund the payment as required by law." },
      { title: "Failed or duplicate payments", body: "If you were charged but the order is not confirmed, check its status before paying again. Verified duplicate payments for the same order are refunded. A valid statutory withdrawal results in repayment without penalty as soon as possible. We do not substitute credit for a refund without your agreement." },
      { title: "How to submit a request", body: "Open a support ticket through Contact. If you cannot submit a ticket, use email or Telegram. Include the order reference and, if available, the approximate payment time and transaction reference. Do not send your full card number, password or CVV2." },
    ],
  },
  privacy: {
    title: "Privacy policy",
    intro: "How KoreaFarsi handles account, order, support and AI assistant information.",
    sections: [
      { title: "Information used to provide the service", body: "We process the information needed for your account, orders, access and support. We use transaction references and status to track payments. For a printed book, we share only the information needed to deliver it with the carrier." },
      { title: "Phone and email", body: "We use contact details only when necessary for your account, order, support or course, such as to resolve an access issue or communicate a class schedule change. We do not use, sell or share those details for advertising, marketing or purchase offers." },
      { title: "Confidentiality and safeguards", body: "We treat personal information as confidential and limit access to people and services who need it to provide the service, support you or meet a legal obligation. Do not send support your full card number, password or CVV2." },
      { title: "AI assistant", body: "To generate a reply, your question and relevant conversation context may be sent to the AI service provider. Do not enter banking details, national ID numbers or personal documents. Replies may be incomplete or outdated; consult official sources for decisions such as visa and scholarship applications." },
      { title: "Access, correction and deletion", body: "Use our Contact page to request access to, correction of, or deletion of your personal information. Requests are handled subject to applicable legal obligations, including any required retention." },
    ],
  },
  "ai-credit-policy": {
    title: "AI assistant credit terms",
    intro: "This page explains how KoreaFarsi chat token packs work if offered. It is not a purchase page or a confirmation that packs are on sale.",
    sections: [
      { title: "Packs and prices", body: "A token pack provides chat credit, not a guaranteed number of questions or replies. When a pack is on sale, check its total price in tomans, token allowance, covered service, validity and limitations before paying. A course or book does not include chat credit unless its offer says so." },
      { title: "What uses tokens?", body: "Tokens are units of text. Usage can include your question, the answer, relevant earlier messages and reference material used to answer. Even questions of the same length may use different amounts. Any displayed reply count is an estimate for comparison." },
      { title: "Expiry and top-ups", body: "Paid chat packs are intended to be valid for 30 days from activation after payment confirmation. When a pack is offered, its expiry must be clear before purchase. Each top-up is separate and does not extend existing credit. Expired credit cannot be used to send new requests. These packs do not renew automatically." },
      { title: "Running out or reporting a charge", body: "If remaining credit is insufficient, your use with that balance is limited. If you think credit was charged for a service error, a request without a reply or a duplicate request, ask support to review it. Include an approximate request time and order reference if available." },
      { title: "Cancellation and refunds", body: "Use a support ticket for duplicate payments, failed activation or cancellation requests. We handle them under our Cancellation and refunds policy and applicable consumer rights. Expiry itself does not prevent review of a payment error or non-delivery." },
      { title: "Privacy and accuracy", body: "Your question and relevant chat context may be sent to the AI provider to generate a reply. Do not submit banking details, passwords or personal documents. AI answers may be incomplete or incorrect; check official sources before making important decisions. See our Privacy policy for details." },
    ],
  },
};

export function legalCopy(locale: string) { return locale === "en" ? en : fa; }
export const legalLinks = [
  { kind: "terms", href: "/terms" },
  { kind: "refunds", href: "/refunds" },
  { kind: "privacy", href: "/privacy" },
  { kind: "ai-credit-policy", href: "/ai-credit-policy" },
] as const;
