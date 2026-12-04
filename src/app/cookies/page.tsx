export default function CookiesPage() {
return (
<main className="max-w-4xl mx-auto px-4 py-12 text-white space-y-6" dir="rtl">
  <h1 className="text-2xl font-black text-orange-400">ملفات تعريف الارتباط — FTVision</h1>
  <p className="text-sm text-slate-300 leading-7">
    تعتمد المنصة على ملفات تعريف الارتباط والتخزين المحلي في المتصفح لتحسين سرعة الاستجابة وحفظ تفضيلات العرض.
  </p>
  <ul className="list-disc pr-5 space-y-2.5 text-xs text-slate-300 leading-6">
    <li>تُستخدم هذه الآليات لتذكر آخر ما شاهدته، والمفضلة، وإعدادات الواجهة أثناء تنقلك بين الصفحات.</li>
    <li>يمكنك مسح أو تعطيل بيانات التخزين المحلي وملفات تعريف الارتباط في أي وقت من إعدادات متصفحك.</li>
    <li>قد يترتب على مسح التخزين المحلي فقدان سجل المشاهدة المحفوظ محلياً على جهازك.</li>
  </ul>
</main>
);
}
