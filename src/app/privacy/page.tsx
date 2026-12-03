export default function PrivacyPage() {
return (
<main className="max-w-4xl mx-auto px-4 py-12 text-white space-y-6" dir="rtl">
  <h1 className="text-2xl font-black text-orange-400">سياسة الخصوصية — FTVision</h1>
  <p className="text-sm text-slate-300 leading-7">
    تحترم منصة FTVision خصوصية الزوار وتعمل بالحد الأدنى من البيانات اللازمة لتشغيل الواجهة وتجربة التصفح.
  </p>
  <ul className="list-disc pr-5 space-y-2.5 text-xs text-slate-300 leading-6">
    <li>يتم حفظ سجل المشاهدة والمفضلة وبعض الإعدادات محلياً داخل متصفحك عبر التخزين المحلي دون إجبارك على إنشاء حساب.</li>
    <li>عند إرسال رسالة عبر نموذج التواصل، تُحفظ الرسالة محلياً ضمن بيانات التطبيق لإدارتها من طرف المشرف.</li>
    <li>قد تؤدي الروابط أو الخدمات الخارجية المضمّنة إلى تطبيق سياسات الخصوصية الخاصة بكل جهة خارجية.</li>
  </ul>
</main>
);
}
