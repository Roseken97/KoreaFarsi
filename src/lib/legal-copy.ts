export type LegalSection = { title: string; body: string };
export type LegalDocument = { title: string; intro: string; sections: LegalSection[] };
export type LegalKind = "terms" | "refunds" | "privacy";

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
};

export function legalCopy(locale: string) { return locale === "en" ? en : fa; }
export const legalLinks = [
  { kind: "terms", href: "/terms" },
  { kind: "refunds", href: "/refunds" },
  { kind: "privacy", href: "/privacy" },
] as const;
